import type { IconKey } from '@/types/domain';
import { addDays } from '@/lib/format';
import { HttpError, route, type MockRequest } from '../router';
import { roleFromToken } from './auth';

const at = (n: number, h: number, m = 0) => {
  const d = addDays(new Date(), n);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

type Status = 'confirmed' | 'pending' | 'completed' | 'cancelled';
const appointments: { id: string; service: string; provider: string; start: string; duration: number; price: number; usesPackage: boolean; status: Status; location: string; icon: IconKey; online: boolean }[] = [
  { id: 'SAM-7KQ2', service: 'General Consultation', provider: 'Meera Nair', start: at(2, 10, 30), duration: 30, price: 500, usesPackage: false, status: 'confirmed', location: 'Banjara Hills', icon: 'stethoscope', online: false },
  { id: 'SAM-9PL1', service: 'Diabetes Care Group', provider: 'Imran Sheikh', start: at(5, 9), duration: 60, price: 0, usesPackage: true, status: 'confirmed', location: 'Gachibowli · Seminar room', icon: 'droplet', online: false },
  { id: 'SAM-3MX8', service: 'Cardiology Consultation', provider: 'Arjun Rao', start: at(9, 15), duration: 45, price: 900, usesPackage: false, status: 'pending', location: 'Banjara Hills · Room 2', icon: 'heart-pulse', online: false },
  { id: 'SAM-1AB4', service: 'Skin Consultation', provider: 'Kavya Reddy', start: at(-6, 11), duration: 30, price: 700, usesPackage: false, status: 'completed', location: 'Kukatpally', icon: 'sparkles', online: false },
  { id: 'SAM-5TT0', service: 'Diabetes Care Group', provider: 'Imran Sheikh', start: at(-12, 9), duration: 60, price: 0, usesPackage: true, status: 'completed', location: 'Gachibowli · Seminar room', icon: 'droplet', online: false },
  { id: 'SAM-8HG3', service: 'Video Consultation', provider: 'Meera Nair', start: at(-20, 16), duration: 30, price: 399, usesPackage: false, status: 'completed', location: 'Google Meet', icon: 'video', online: true },
  { id: 'SAM-2CC9', service: 'General Consultation', provider: 'Meera Nair', start: at(-27, 18), duration: 30, price: 500, usesPackage: false, status: 'cancelled', location: 'Kukatpally', icon: 'stethoscope', online: false },
];

export const profile = {
  name: 'Rohan Mehta',
  email: 'rohan.mehta@mail.com',
  phone: '+91 00000 10037',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  reminders: { email: true, sms: true, whatsapp: false, marketing: false },
};

let subscriptionActive = true;

export const requireCustomer = (req: MockRequest) => {
  if (roleFromToken(req.token) !== 'customer') throw new HttpError(401, 'Please sign in to the customer portal.');
};

const findAppt = (id: string) => {
  const a = appointments.find((x) => x.id === id);
  if (!a) throw new HttpError(404, 'Appointment not found');
  return a;
};

route('POST', '/portal/magic-link', ({ body }) => {
  if (!/^\S+@\S+\.\S+$/.test(body.email ?? '')) throw new HttpError(422, 'Enter a valid email address.');
  return { ok: true };
});

route('POST', '/portal/session', () => ({ token: 'mock.customer' }));

route('GET', '/portal/me', (req) => {
  requireCustomer(req);
  return profile;
});

route('PUT', '/portal/me', (req) => {
  requireCustomer(req);
  Object.assign(profile, req.body);
  return profile;
});

route('GET', '/portal/appointments', (req) => {
  requireCustomer(req);
  return appointments;
});

route('POST', '/portal/appointments/:id/cancel', (req) => {
  requireCustomer(req);
  const a = findAppt(req.params.id);
  if ((new Date(a.start).getTime() - Date.now()) / 36e5 < 24) throw new HttpError(422, 'Cancellation closes 24 hours before the appointment.');
  a.status = 'cancelled';
  return { appointment: a, refund: a.price > 0 };
});

route('GET', '/portal/appointments/:id/slots', (req) => {
  requireCustomer(req);
  findAppt(req.params.id);
  const day = new Date(`${req.query.date}T00:00:00`);
  return [9, 10, 11, 12, 14, 15, 16, 17].map((h, i) => {
    const t = new Date(day);
    t.setHours(h, i % 2 ? 30 : 0);
    return { start: t.toISOString(), taken: (day.getDate() * h) % 5 === 0 };
  });
});

route('POST', '/portal/appointments/:id/reschedule', (req) => {
  requireCustomer(req);
  const a = findAppt(req.params.id);
  a.start = req.body.start;
  return a;
});

route('GET', '/portal/summary', (req) => {
  requireCustomer(req);
  return {
    pack: { name: 'Family Doctor Pack', left: 6, total: 10, bought: 'Sep 14, 2026', expires: 'Mar 14, 2027' },
    membership: { name: 'Family Health Plan', perks: 'One free consultation a month and 10% off lab tests', price: 499, renews: 'Nov 28', credits: 1, active: subscriptionActive },
    visitsThisYear: 14,
    visitsToReward: 2,
  };
});

route('POST', '/portal/subscription/cancel', (req) => {
  requireCustomer(req);
  subscriptionActive = false;
  return { endsOn: 'Nov 28' };
});

route('GET', '/portal/invoices', (req) => {
  requireCustomer(req);
  return [
    { id: 'INV-2041', description: 'Family Health Plan', date: 'Oct 28, 2026', amount: 499, status: 'paid' },
    { id: 'INV-2017', description: 'Skin Consultation', date: 'Oct 25, 2026', amount: 499, status: 'paid' },
    { id: 'INV-1988', description: 'Family Doctor Pack', date: 'Sep 14, 2026', amount: 3999, status: 'paid' },
    { id: 'INV-1960', description: 'General Consultation', date: 'Oct 4, 2026', amount: 500, status: 'refunded' },
    { id: 'INV-1932', description: 'Family Health Plan', date: 'Sep 28, 2026', amount: 499, status: 'paid' },
  ];
});

route('GET', '/portal/files', (req) => {
  requireCustomer(req);
  return {
    files: [
      { id: 'f1', name: 'Prescription.pdf', sharedBy: 'Meera Nair', size: '1.2 MB' },
      { id: 'f2', name: 'Intake form (signed).pdf', sharedBy: 'You', size: '240 KB' },
      { id: 'f3', name: 'Skin care plan.pdf', sharedBy: 'Kavya Reddy', size: '680 KB' },
    ],
    note: { from: 'Dr. Meera Nair', text: 'Please bring your last blood test report to the next visit, and keep a note of your morning blood pressure.' },
  };
});

route('POST', '/portal/data-deletion', (req) => {
  requireCustomer(req);
  return { ok: true };
});
