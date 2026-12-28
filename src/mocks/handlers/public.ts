import { toDateKey } from '@/lib/format';
import { addBooking, services, team } from '../db';
import { HttpError, route } from '../router';

const BUSINESS = {
  name: 'Samaya Clinic & Labs',
  slug: 'samaya-clinic',
  address: 'Road No. 12, Banjara Hills, Hyderabad',
  rating: 4.9,
  reviewCount: 1284,
  openUntil: '9 PM',
  about: 'Doctors, a pathology lab and a pharmacy under one roof, with blood samples collected at your door.',
  hours: 'Mon–Sat 7:00–21:00',
  phone: '+91 00000 00100',
  website: 'samayaclinic.example',
  reviews: [
    { text: 'The phlebotomist came at 7 am and the report was on my phone by evening.', author: 'Sample review 1' },
    { text: 'Saw the cardiologist the same day. The reminders were really handy.', author: 'Sample review 2' },
    { text: 'Medicines arrived two hours after the consultation.', author: 'Sample review 3' },
  ],
};

const MAX_DAYS = 60;
const holds = new Map<string, { expiresAt: number; start: string }>();

const seeded = (n: number) => {
  const x = Math.sin(n) * 10000;
  return x - Math.floor(x);
};

/**
 * Availability rules: opening hours, lunch break, 2-hour minimum notice,
 * provider days off and existing bookings (simulated with a seeded random).
 */
function slotsFor(day: Date, serviceId: string, providerId: string, duration: number) {
  const service = services.find((s) => s.id === serviceId)!;
  const dow = day.getDay();
  const open = dow === 6 ? 10 : 9;
  const close = dow === 6 ? 16 : 20;
  const step = service.type === 'group' ? 120 : 30;
  const minStart = Date.now() + 2 * 3600e3;
  const out: { start: string; taken: boolean; seatsLeft?: number }[] = [];
  for (let m = open * 60; m + duration <= close * 60; m += step) {
    if (m >= 13 * 60 && m < 14 * 60) continue;
    const t = new Date(day);
    t.setHours(0, m, 0, 0);
    if (t.getTime() < minStart) continue;
    const seed = day.getDate() * 100 + m + providerId.charCodeAt(1) * 7 + serviceId.charCodeAt(1);
    const seatsTaken = service.capacity ? Math.max(1, Math.floor(seeded(seed + 3) * service.capacity)) : 0;
    out.push({ start: t.toISOString(), taken: seeded(seed) > 0.68, seatsLeft: service.capacity ? service.capacity - seatsTaken : undefined });
  }
  return out;
}

route('GET', '/public/:slug', ({ params }) => {
  if (params.slug !== BUSINESS.slug) throw new HttpError(404, 'This booking page does not exist.');
  return {
    business: BUSINESS,
    services: services.filter((s) => s.active),
    providers: [
      { id: 'any', name: 'Any available', role: 'First free provider (round-robin)', services: services.map((s) => s.id) },
      ...team.filter((t) => t.accepting && t.services.length > 0).map(({ id, name, role, services: s, rating, daysOff }) => ({ id, name, role, services: s, rating, daysOff })),
    ],
  };
});

route('GET', '/public/:slug/availability', ({ query }) => {
  const { serviceId, providerId = 'any', duration, month } = query;
  if (!serviceId || !duration || !month) throw new HttpError(422, 'serviceId, duration and month are required');
  const [y, m] = month.split('-').map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const off = team.find((t) => t.id === providerId)?.daysOff ?? [];
  const days: Record<string, ReturnType<typeof slotsFor>> = {};
  for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
    const day = new Date(y, m - 1, d);
    if (day < today || (day.getTime() - today.getTime()) / 864e5 > MAX_DAYS || day.getDay() === 0 || off.includes(day.getDay())) continue;
    const slots = slotsFor(day, serviceId, providerId, Number(duration));
    if (slots.some((s) => !s.taken)) days[toDateKey(day)] = slots;
  }
  return { days };
});

route('POST', '/public/:slug/holds', ({ body }) => {
  if (!body.start) throw new HttpError(422, 'Pick a time first.');
  const holdId = 'hold_' + Math.random().toString(36).slice(2, 10);
  const expiresAt = Date.now() + 10 * 60e3;
  holds.set(holdId, { expiresAt, start: body.start });
  return { holdId, expiresAt: new Date(expiresAt).toISOString() };
});

route('POST', '/public/:slug/coupons', ({ body }) => {
  if (String(body.code).trim().toUpperCase() !== 'WELCOME10') throw new HttpError(422, "That code isn't valid. Try WELCOME10");
  return { code: 'WELCOME10', discount: 0.1 };
});

route('POST', '/public/:slug/bookings', ({ body }) => {
  if (body.holdId) {
    const hold = holds.get(body.holdId);
    if (!hold || hold.expiresAt < Date.now()) throw new HttpError(409, 'Your hold expired and the slot was released. Please pick a time again.');
    holds.delete(body.holdId);
  }
  const provider = body.providerId === 'any' ? team.find((t) => t.accepting && t.services.includes(body.serviceId)) : team.find((t) => t.id === body.providerId);
  const service = services.find((s) => s.id === body.serviceId);
  if (!provider || !service) throw new HttpError(422, 'Choose a service and a doctor.');
  addBooking({ customerName: body.name, email: body.email, phone: body.phone, service, provider, start: new Date(body.start), minutes: body.duration, status: 'confirmed', note: body.notes, source: 'Booking page', paid: body.pay === 'full' });
  return {
    reference: 'SAM-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    providerName: provider.name,
    autoAssigned: body.providerId === 'any',
  };
});
