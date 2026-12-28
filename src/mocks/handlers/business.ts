import type { Booking, BookingStatus, Customer } from '@/types/domain';
import { sameDay } from '@/lib/format';
import { addBooking, availability, bookings, customers, notifications, services, settings, statusLabel, team } from '../db';
import { HttpError, route } from '../router';
import { requireRole, scopedMemberId } from './auth';

const STAFF = ['owner', 'admin', 'staff'] as const;
const MANAGERS = ['owner', 'admin'] as const;

export const BOOKING_TABS = ['upcoming', 'pending', 'confirmed', 'completed', 'cancelled', 'noshow', 'all'] as const;

const matchTab = (b: Booking, tab: string) => {
  if (tab === 'upcoming') return new Date(b.start) > new Date() && ['confirmed', 'pending'].includes(b.status);
  return tab === 'all' || b.status === tab;
};

const findBooking = (id: string) => {
  const b = bookings.find((x) => x.id === id);
  if (!b) throw new HttpError(404, 'Booking not found');
  return b;
};

// ---------- Bookings ----------
route('GET', '/bookings', (req) => {
  requireRole(req, ...STAFF);
  const { branchId, status, tab = 'all', q = '', from, to, providerIds, customerId, page, perPage } = req.query;
  const member = scopedMemberId(req);
  const providers = providerIds ? providerIds.split(',') : null;
  const scoped = bookings.filter(
    (b) =>
      (!member || b.provider.id === member) &&
      (!branchId || b.branch.id === branchId) &&
      (!status || b.status === status) &&
      (!providers || providers.includes(b.provider.id)) &&
      (!customerId || b.customer.id === customerId) &&
      (!from || b.start >= from) &&
      (!to || b.start < to) &&
      (!q || `${b.customer.name} ${b.service.name} ${b.id} ${b.provider.name}`.toLowerCase().includes(q.toLowerCase())),
  );
  const counts = Object.fromEntries(BOOKING_TABS.map((t) => [t, scoped.filter((b) => matchTab(b, t)).length]));
  const list = scoped.filter((b) => matchTab(b, tab));
  const size = perPage ? Number(perPage) : list.length || 1;
  const p = page ? Number(page) : 0;
  return { data: list.slice(p * size, p * size + size), total: list.length, counts };
});

route('GET', '/bookings/:id', (req) => {
  requireRole(req, ...STAFF);
  const b = findBooking(req.params.id);
  const member = scopedMemberId(req);
  if (member && b.provider.id !== member) throw new HttpError(403, 'This booking is assigned to someone else.');
  return b;
});

route('PATCH', '/bookings/:id/status', (req) => {
  requireRole(req, ...STAFF);
  const b = findBooking(req.params.id);
  const status = req.body.status as BookingStatus;
  if (scopedMemberId(req) && !['completed', 'noshow'].includes(status)) throw new HttpError(403, 'Only managers can change this status.');
  b.status = status;
  if (status === 'cancelled' && b.paid === 'paid') b.paid = 'refunded';
  b.history.push({ label: statusLabel(status), at: new Date().toISOString() });
  return b;
});

route('PATCH', '/bookings/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const b = findBooking(req.params.id);
  if (req.body.providerId) {
    const p = team.find((t) => t.id === req.body.providerId);
    if (!p) throw new HttpError(422, 'Unknown provider');
    b.provider = { id: p.id, name: p.name };
    b.branch = p.branch;
    b.history.push({ label: `Reassigned to ${p.name}`, at: new Date().toISOString() });
  }
  if (typeof req.body.notes === 'string') b.notes = req.body.notes;
  return b;
});

route('POST', '/bookings', (req) => {
  requireRole(req, ...MANAGERS);
  const { customerName, serviceId, providerId, status, start, note } = req.body;
  const s = services.find((x) => x.id === serviceId);
  const p = team.find((x) => x.id === providerId);
  if (!s || !p) throw new HttpError(422, 'Choose a service and a provider.');
  const startD = new Date(start);
  const endD = new Date(startD.getTime() + s.duration * 60e3);
  // The real API runs this overlap check inside a locked transaction
  const clash = bookings.find(
    (b) => b.provider.id === p.id && !['cancelled', 'rejected'].includes(b.status) && new Date(b.start) < endD && new Date(b.end) > startD,
  );
  if (clash) {
    const t = new Date(clash.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    throw new HttpError(409, `${p.name} is already booked at ${t}. Pick another time.`);
  }
  return addBooking({ customerName, service: s, provider: p, start: startD, minutes: s.duration, status, note, source: 'Front desk' });
});

// ---------- Dashboard ----------
route('GET', '/dashboard/summary', (req) => {
  requireRole(req, ...MANAGERS);
  const now = new Date();
  const { branchId } = req.query;
  const mine = bookings.filter((b) => !branchId || b.branch.id === branchId);
  const statusCounts = Object.fromEntries(
    (['confirmed', 'pending', 'completed', 'cancelled', 'noshow', 'rejected'] as BookingStatus[]).map((s) => [s, mine.filter((b) => b.status === s).length]),
  );
  const finished = statusCounts.completed + statusCounts.noshow;
  return {
    totalBookings: mine.length,
    revenue: mine.filter((b) => b.paid === 'paid').reduce((s, b) => s + b.amount, 0),
    newCustomers: 38,
    noShowRate: finished ? (statusCounts.noshow / finished) * 100 : 0,
    pending: statusCounts.pending,
    statusCounts,
    today: mine.filter((b) => sameDay(b.start, now) && b.status !== 'cancelled'),
    upcoming: mine.filter((b) => new Date(b.start) > now && ['confirmed', 'pending'].includes(b.status)).slice(0, 6),
    team: team.filter((t) => t.services.length > 0 && (!branchId || t.branch.id === branchId)).map((t) => ({ id: t.id, name: t.name, utilization: t.utilization })),
  };
});

route('GET', '/analytics/revenue', (req) => {
  requireRole(req, ...MANAGERS);
  const range = req.query.range ?? '12w';
  const series = {
    '12w': { labels: Array.from({ length: 12 }, (_, i) => `W${i + 1}`), revenue: [2.1, 2.6, 2.4, 3.1, 3.4, 3.0, 3.8, 4.2, 3.9, 4.6, 5.1, 5.6], bookings: [38, 44, 41, 52, 57, 49, 61, 68, 63, 72, 80, 86] },
    '6m': { labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], revenue: [11.2, 12.8, 13.1, 15.4, 16.9, 18.2], bookings: [190, 214, 226, 251, 270, 288] },
    '1y': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], revenue: [7.1, 7.4, 8.2, 8.8, 9.6, 10.4, 11.2, 12.8, 13.1, 15.4, 16.9, 18.2], bookings: [120, 128, 139, 148, 160, 171, 190, 214, 226, 251, 270, 288] },
  }[range];
  if (!series) throw new HttpError(422, 'Unknown range');
  return series.labels.map((label, i) => ({ label, revenue: Math.round(series.revenue[i] * 40000), bookings: series.bookings[i] }));
});

// ---------- Customers ----------
route('GET', '/customers', (req) => {
  const role = requireRole(req, ...STAFF);
  const { q = '', tag = '' } = req.query;
  let list: Customer[] = customers;
  if (role === 'staff') {
    const ids = new Set(bookings.filter((b) => b.provider.id === scopedMemberId(req)).map((b) => b.customer.id));
    list = list.filter((c) => ids.has(c.id));
  }
  return list.filter((c) => (!q || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase())) && (!tag || c.tags.includes(tag)));
});

route('GET', '/customers/stats', (req) => {
  requireRole(req, ...MANAGERS);
  return { total: customers.length * 31, returningRate: 64, lifetimeValue: 412, newThisMonth: 38 };
});

route('GET', '/customers/:id', (req) => {
  const role = requireRole(req, ...STAFF);
  const c = customers.find((x) => x.id === req.params.id);
  if (!c) throw new HttpError(404, 'Customer not found');
  const history = bookings.filter((b) => b.customer.id === c.id && (role !== 'staff' || b.provider.id === scopedMemberId(req))).reverse();
  return { customer: c, history, package: { name: 'Family Doctor Pack', left: 6, total: 10, expires: 'Mar 14, 2027' } };
});

// ---------- Team ----------
route('GET', '/team', (req) => {
  requireRole(req, ...STAFF);
  return team;
});

route('PATCH', '/team/:id', (req) => {
  requireRole(req, ...MANAGERS);
  const t = team.find((x) => x.id === req.params.id);
  if (!t) throw new HttpError(404, 'Team member not found');
  if (typeof req.body.accepting === 'boolean') t.accepting = req.body.accepting;
  return t;
});

route('POST', '/team/invitations', (req) => {
  requireRole(req, ...MANAGERS);
  if (team.some((t) => t.email === req.body.email)) throw new HttpError(422, 'That person is already on the team.');
  return { ok: true };
});

route('GET', '/team/assignment-mode', (req) => {
  requireRole(req, ...MANAGERS);
  return { mode: settings.assignmentMode };
});

route('PUT', '/team/assignment-mode', (req) => {
  requireRole(req, ...MANAGERS);
  settings.assignmentMode = req.body.mode;
  return { mode: settings.assignmentMode };
});

// ---------- Availability ----------
route('GET', '/availability/:memberId', (req) => {
  const role = requireRole(req, ...STAFF);
  const id = role === 'staff' ? scopedMemberId(req)! : req.params.memberId;
  const a = availability[id];
  if (!a) throw new HttpError(404, 'Schedule not found');
  return a;
});

route('PUT', '/availability/:memberId', (req) => {
  const role = requireRole(req, ...STAFF);
  const id = role === 'staff' ? scopedMemberId(req)! : req.params.memberId;
  availability[id] = { ...req.body, memberId: id };
  return availability[id];
});

// ---------- Notifications ----------
route('GET', '/notifications', (req) => {
  requireRole(req, ...STAFF);
  return { items: notifications, unread: notifications.length > 0 };
});

route('POST', '/notifications/read', (req) => {
  requireRole(req, ...STAFF);
  notifications.splice(0);
  return { ok: true };
});
