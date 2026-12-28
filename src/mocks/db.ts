/**
 * In-memory demo database for the mock API. It mirrors what the PHP REST API
 * returns so the UI can be built and demoed without a backend. Delete the
 * src/mocks folder (and set VITE_USE_MOCKS=false) once the API is live.
 */
import type { Branch } from '@/types/care';
import type {
  AppNotification,
  Availability,
  Booking,
  BookingStatus,
  Customer,
  FormField,
  Integration,
  Service,
  StaffKind,
  SessionPackage,
  Subscription,
  TeamMember,
  Transaction,
  Workflow,
  Workspace,
} from '@/types/domain';
import { addDays, startOfWeek } from '@/lib/format';

export const workspaces: Workspace[] = [
  { id: 'w1', name: 'Samaya Clinic & Labs', slug: 'samaya-clinic', plan: 'Teams', icon: 'flower' },
  { id: 'w2', name: 'Glow Beauty Bar', slug: 'glow-beauty', plan: 'Starter', icon: 'scissors' },
  { id: 'w3', name: 'Morgan Consulting', slug: 'morgan-consulting', plan: 'Teams', icon: 'briefcase' },
];

export const branches: Branch[] = [
  { id: 'b1', name: 'Banjara Hills', code: 'BNJ', address: 'Road No. 12, Banjara Hills', city: 'Hyderabad', phone: '+91 00000 00101', hours: '7:00 AM – 9:00 PM', manager: 'Divya Menon', facilities: ['clinic', 'lab', 'pharmacy', 'home-collection'], pincodes: ['500034', '500082', '500004'], open: true },
  { id: 'b2', name: 'Kukatpally', code: 'KPT', address: 'KPHB Phase 3, Kukatpally', city: 'Hyderabad', phone: '+91 00000 00102', hours: '7:00 AM – 9:00 PM', manager: 'Rahul Verma', facilities: ['clinic', 'pharmacy', 'home-collection'], pincodes: ['500072', '500085', '500090'], open: true },
  { id: 'b3', name: 'Gachibowli', code: 'GCB', address: 'DLF Road, Gachibowli', city: 'Hyderabad', phone: '+91 00000 00103', hours: '6:30 AM – 10:00 PM', manager: 'Neha Joshi', facilities: ['clinic', 'lab', 'home-collection'], pincodes: ['500032', '500081', '500084'], open: true },
  { id: 'b4', name: 'Secunderabad', code: 'SEC', address: 'SD Road, Secunderabad', city: 'Secunderabad', phone: '+91 00000 00104', hours: '7:00 AM – 2:00 PM', manager: 'Karthik Iyer', facilities: ['pharmacy', 'home-collection'], pincodes: ['500003', '500026', '500015'], open: true },
];
export const branchRef = (id: string) => {
  const b = branches.find((x) => x.id === id) ?? branches[0];
  return { id: b.id, name: b.name };
};

export const services: Service[] = [
  { id: 's1', name: 'General Consultation', description: 'Fever, infections, blood pressure and everyday health concerns.', duration: 30, durations: [30], price: 500, type: 'one', location: 'In-person · Clinic', mode: 'in-person', color: '#e25bc4', icon: 'stethoscope', bookings: 482, active: true },
  { id: 's2', name: 'Cardiology Consultation', description: 'Heart check with ECG review and a treatment plan.', duration: 45, durations: [45], price: 900, type: 'one', location: 'In-person · Clinic', mode: 'in-person', color: '#7c5ce0', icon: 'heart-pulse', bookings: 141, active: true },
  { id: 's3', name: 'Video Consultation', description: 'Speak to a doctor from home and get an e-prescription.', duration: 30, durations: [30], price: 399, type: 'one', location: 'Google Meet', mode: 'online', color: '#1fc98b', icon: 'video', bookings: 296, active: true },
  { id: 's4', name: 'Diabetes Care Group', description: 'Diet, medicine and monitoring session in a small group.', duration: 60, durations: [60], price: 200, type: 'group', capacity: 12, location: 'Seminar room', mode: 'group', color: '#f2b632', icon: 'droplet', bookings: 168, active: true },
  { id: 's5', name: 'Skin Consultation', description: 'Acne, rashes, allergies and hair loss.', duration: 30, durations: [30, 60], price: 700, priceByDuration: { 30: 700, 60: 1200 }, type: 'one', location: 'In-person · Clinic', mode: 'in-person', color: '#ef6b57', icon: 'sparkles', bookings: 217, active: true },
  { id: 's6', name: 'Gynaecology Consultation', description: 'Women\'s health, pregnancy planning and antenatal care.', duration: 45, durations: [45], price: 800, type: 'one', location: 'In-person · Clinic', mode: 'in-person', color: '#b457e6', icon: 'baby', bookings: 154, active: true },
];

const EMAIL_DOMAIN = 'samayaclinic.example';
type StaffSeed = [name: string, kind: StaffKind, role: string, branch: string, services: string[], utilization: number, rating: number, daysOff: number[], permission?: TeamMember['permission']];
const STAFF_SEED: StaffSeed[] = [
  ['Meera Nair', 'doctor', 'General Physician, MD', 'b1', ['s1', 's3'], 86, 4.9, [], 'Admin'],
  ['Arjun Rao', 'doctor', 'Cardiologist, DM', 'b1', ['s2', 's3'], 74, 4.8, [3]],
  ['Kavya Reddy', 'doctor', 'Dermatologist, MD', 'b2', ['s5', 's1'], 92, 5, [1]],
  ['Imran Sheikh', 'doctor', 'Diabetologist, MD', 'b3', ['s4', 's1', 's3'], 61, 4.7, [5]],
  ['Ananya Das', 'doctor', 'Gynaecologist, MS', 'b3', ['s6', 's3'], 78, 4.9, [6]],
  ['Ravi Kumar', 'phlebotomist', 'Phlebotomist', 'b1', [], 81, 4.9, [0]],
  ['Sunita Devi', 'phlebotomist', 'Phlebotomist', 'b2', [], 68, 4.8, [0]],
  ['Joseph Mathew', 'phlebotomist', 'Phlebotomist', 'b3', [], 72, 4.7, [0]],
  ['Farah Khan', 'phlebotomist', 'Phlebotomist', 'b4', [], 55, 4.9, [0]],
  ['Vikram Shetty', 'lab', 'Pathologist, MD', 'b1', [], 79, 4.9, [0]],
  ['Neha Joshi', 'lab', 'Lab Technician', 'b3', [], 66, 4.6, [0]],
  ['Suresh Babu', 'pharmacy', 'Pharmacist', 'b1', [], 70, 4.8, [0]],
  ['Pooja Singh', 'pharmacy', 'Pharmacist', 'b2', [], 58, 4.7, [0]],
  ['Karthik Iyer', 'pharmacy', 'Pharmacist', 'b4', [], 49, 4.6, [0]],
  ['Divya Menon', 'front-desk', 'Branch Manager', 'b1', [], 64, 4.8, [0], 'Admin'],
  ['Rahul Verma', 'front-desk', 'Branch Manager', 'b2', [], 60, 4.7, [0], 'Admin'],
];
export const team: TeamMember[] = STAFF_SEED.map(([name, kind, role, branch, serviceIds, utilization, rating, daysOff, permission = 'Employee'], i) => ({
  id: 'p' + (i + 1),
  name,
  kind,
  role,
  branch: branchRef(branch),
  phone: `+91 00000 ${String(20000 + i * 41)}`,
  email: `${name.split(' ')[0].toLowerCase()}@${EMAIL_DOMAIN}`,
  services: serviceIds,
  utilization,
  rating,
  accepting: true,
  permission,
  daysOff,
}));
/** Only doctors take appointments */
const doctors = team.filter((t) => t.kind === 'doctor');

const firstNames = ['Sneha', 'Rohan', 'Lakshmi', 'Aditya', 'Fatima', 'Vivek', 'Priyanka', 'Manoj', 'Deepa', 'Nikhil', 'Zara', 'Harish', 'Ishita', 'Omar', 'Leela', 'Sanjay', 'Nisha', 'Gopal', 'Aarti', 'Dev'];
const lastNames = ['Kulkarni', 'Mehta', 'Prasad', 'Sharma', 'Begum', 'Gupta', 'Naidu', 'Pillai', 'Joshi', 'Agarwal', 'Khan', 'Chandra', 'Roy', 'Farooq', 'Krishnan', 'Yadav', 'Patel', 'Murthy', 'Desai', 'Malhotra'];
const sources = ['Booking page', 'Patient app', 'Google', 'Doctor referral', 'Partner API', 'Walk-in'];
const tagSets = [['Senior citizen'], ['New'], [], ['Diabetic'], ['Health plan'], []];

export const customers: Customer[] = firstNames.map((f, i) => ({
  id: 'c' + (i + 1),
  name: `${f} ${lastNames[i]}`,
  email: `${f.toLowerCase()}.${lastNames[i].toLowerCase()}@mail.com`,
  phone: `+91 00000 ${String(10000 + i * 37)}`,
  visits: 1 + ((i * 7) % 14),
  spent: 850 + ((i * 1310) % 16000),
  source: sources[i % sources.length],
  tags: tagSets[i % tagSets.length],
  since: new Date(2024, (i * 5) % 12, 1 + (i % 27)).toISOString(),
}));

const LABEL: Record<BookingStatus, string> = { confirmed: 'Confirmed', pending: 'Pending', completed: 'Completed', cancelled: 'Cancelled', noshow: 'No-show', rejected: 'Rejected' };
export const statusLabel = (s: BookingStatus) => LABEL[s];

// Bookings spread around the current week so the calendar always looks populated
function seedBookings(): Booking[] {
  const out: Booking[] = [];
  const now = new Date();
  const monday = startOfWeek(now);
  const statuses: BookingStatus[] = ['confirmed', 'confirmed', 'confirmed', 'pending', 'completed', 'cancelled', 'completed', 'confirmed'];
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let d = -14; d < 21; d++) {
    const day = addDays(monday, d);
    if (day.getDay() === 0) continue;
    const perDay = 6 + Math.floor(rand() * 5);
    const used = new Set<string>();
    for (let k = 0; k < perDay; k++) {
      const p = doctors[Math.floor(rand() * doctors.length)];
      const serviceId = p.services[Math.floor(rand() * p.services.length)];
      const s = services.find((x) => x.id === serviceId)!;
      let hour = 9 + Math.floor(rand() * 10);
      while (used.has(p.id + hour)) hour = 9 + ((hour - 8) % 10);
      used.add(p.id + hour);
      const start = new Date(day);
      start.setHours(hour, rand() > 0.5 ? 30 : 0, 0, 0);
      const c = customers[Math.floor(rand() * customers.length)];
      let status = statuses[Math.floor(rand() * statuses.length)];
      if (start < now && (status === 'confirmed' || status === 'pending')) status = rand() > 0.1 ? 'completed' : 'noshow';
      if (start > now && (status === 'completed' || status === 'noshow')) status = 'confirmed';
      const created = addDays(start, -5);
      out.push({
        id: 'BK-' + (24100 + out.length),
        service: { id: s.id, name: s.name, color: s.color, duration: s.duration, location: s.location, price: s.price, icon: s.icon },
        provider: { id: p.id, name: p.name },
        branch: p.branch,
        source: sources[Math.floor(rand() * sources.length)],
        customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
        start: start.toISOString(),
        end: new Date(start.getTime() + s.duration * 60e3).toISOString(),
        status,
        paid: s.price === 0 ? 'free' : status === 'cancelled' ? 'refunded' : rand() > 0.25 ? 'paid' : 'unpaid',
        amount: s.price,
        notes: rand() > 0.6 ? 'Allergic to penicillin. Bring previous reports.' : '',
        answers: { 'First visit?': rand() > 0.5 ? 'Yes' : 'No', Symptoms: ['Fever and cough', 'Follow-up visit', 'Routine check-up'][Math.floor(rand() * 3)] },
        history: [
          { label: 'Appointment booked', at: created.toISOString() },
          ...(status !== 'pending' ? [{ label: LABEL[status], at: addDays(start, -4).toISOString() }] : []),
        ],
      });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export const bookings: Booking[] = seedBookings();

export const transactions: Transaction[] = bookings
  .filter((b) => b.paid === 'paid' || b.paid === 'refunded')
  .slice(-24)
  .reverse()
  .map((b, i) => ({
    id: 'TXN-' + (88200 + i),
    bookingId: b.id,
    customer: { id: b.customer.id, name: b.customer.name },
    amount: b.amount,
    gateway: (['Razorpay', 'Razorpay', 'Stripe'] as const)[i % 3],
    status: b.paid === 'refunded' ? 'refunded' : i % 11 === 5 ? 'failed' : 'succeeded',
    date: b.start,
  }));

export const packages: SessionPackage[] = [
  { name: 'Family Doctor Pack', sessions: 10, price: 3999, validity: '6 months', sold: 64, active: 41 },
  { name: 'Pregnancy Care Trio', sessions: 3, price: 1999, validity: '3 months', sold: 38, active: 22 },
  { name: 'Heart Care Programme', sessions: 6, price: 4499, validity: '4 months', sold: 19, active: 11 },
];

export const subscriptions: Subscription[] = [
  { name: 'Family Health Plan', price: 499, cycle: 'month', subscribers: 187, mrr: 93313 },
  { name: 'Diabetes Care Plan', price: 349, cycle: 'month', subscribers: 112, mrr: 39088 },
  { name: 'Senior Care Annual', price: 4990, cycle: 'year', subscribers: 64, mrr: 26613 },
];

export const workflows: Workflow[] = [
  { id: 'w1', name: 'Appointment reminder', trigger: '24h before appointment', actions: ['Email', 'SMS'], active: true, runs: 1284, success: 99.6 },
  { id: 'w2', name: 'Lab report delivery', trigger: 'Lab report verified', actions: ['Email'], active: true, runs: 811, success: 100 },
  { id: 'w3', name: 'No-show follow-up', trigger: 'Booking marked no-show', actions: ['Email', 'Webhook'], active: true, runs: 47, success: 95.7 },
  { id: 'w4', name: 'WhatsApp confirmation', trigger: 'Booking created', actions: ['WhatsApp'], active: false, runs: 0, success: 0 },
  { id: 'w5', name: 'Payment failed recovery', trigger: 'Payment failed', actions: ['Email', 'SMS'], active: true, runs: 23, success: 91.3 },
];

export const integrations: Integration[] = [
  ['Google Calendar', 'Calendars', 'calendar', true],
  ['Microsoft Outlook', 'Calendars', 'mail', false],
  ['Apple Calendar', 'Calendars', 'apple', false],
  ['Google Meet', 'Video', 'video', true],
  ['Zoom', 'Video', 'video', true],
  ['Microsoft Teams', 'Video', 'users', false],
  ['Stripe', 'Payments', 'credit-card', false],
  ['Razorpay', 'Payments', 'indian-rupee', true],
  ['PayPal', 'Payments', 'wallet', true],
  ['HubSpot', 'CRM', 'target', false],
  ['Pipedrive', 'CRM', 'filter', false],
  ['Zapier', 'Automation', 'zap', true],
  ['Webhooks', 'Automation', 'webhook', true],
  ['Twilio SMS', 'Messaging', 'message-square', true],
  ['WhatsApp Business', 'Messaging', 'message-circle', false],
  ['SMTP Email', 'Messaging', 'send', true],
  ['Google Tag Manager', 'Analytics', 'tag', false],
  ['WordPress', 'Website', 'globe', true],
].map(([name, category, icon, connected], i) => ({ id: 'i' + i, name, category, icon, connected }) as Integration);

export const notifications: AppNotification[] = [
  { id: 'n1', kind: 'booked', title: 'Sneha Kulkarni', detail: 'booked a home blood test', time: '2 min ago' },
  { id: 'n2', kind: 'approval', title: '3 bookings', detail: 'are waiting for your approval', time: '18 min ago' },
  { id: 'n3', kind: 'payment', title: '₹1,499', detail: 'received via Razorpay', time: '1 h ago' },
  { id: 'n4', kind: 'cancelled', title: 'Vivek Gupta', detail: "cancelled tomorrow's 10:30", time: '3 h ago' },
  { id: 'n5', kind: 'member', title: 'Farah Khan', detail: 'accepted your workspace invite', time: 'Yesterday' },
];

const defaultWeek = (): Availability['week'] => ({
  Monday: [['09:00', '13:00'], ['14:00', '20:00']],
  Tuesday: [['09:00', '20:00']],
  Wednesday: [['09:00', '20:00']],
  Thursday: [['09:00', '13:00'], ['14:00', '20:00']],
  Friday: [['09:00', '18:00']],
  Saturday: [['10:00', '16:00']],
  Sunday: [],
});

export const availability: Record<string, Availability> = Object.fromEntries(
  ['studio', ...team.map((t) => t.id)].map((id) => [
    id,
    {
      memberId: id,
      timeZone: 'Asia/Kolkata',
      week: defaultWeek(),
      overrides: [
        { id: 'o1', date: 'Dec 24, 2026', label: 'Christmas Eve', hours: '10:00 – 14:00' },
        { id: 'o2', date: 'Dec 25, 2026', label: 'Christmas Day', hours: 'Closed' },
        { id: 'o3', date: 'Jan 1, 2027', label: "New Year's Day", hours: 'Closed' },
      ],
    },
  ]),
);

export const intakeForm: FormField[] = [
  { id: 'f1', label: 'Full name', type: 'text', required: true, locked: true },
  { id: 'f2', label: 'Email', type: 'email', required: true, locked: true },
  { id: 'f3', label: 'Phone', type: 'phone', required: true },
  { id: 'f4', label: 'Is this your first visit?', type: 'dropdown', required: false, options: ['Yes', 'No'] },
  { id: 'f5', label: 'Existing conditions', type: 'checkbox', required: false, options: ['Diabetes', 'Blood pressure', 'Asthma'] },
  { id: 'f6', label: 'Anything we should know?', type: 'long-text', required: false },
  { id: 'f7', label: 'I agree to the cancellation policy', type: 'consent', required: true },
];

export const bookingLinks = [
  { id: 'l1', name: 'Main booking page', url: 'book.samayaclinic.example', kind: 'Public' },
  { id: 'l2', name: 'Video consultation', url: 'book.samayaclinic.example/video', kind: 'Service' },
  { id: 'l3', name: 'Book with Dr. Meera Nair', url: 'book.samayaclinic.example/meera', kind: 'Employee' },
];

export const pageSettings = {
  accent: '#066e84',
  layout: 'Classic',
  headline: 'See a doctor without the queue',
  seoTitle: 'Samaya Clinic & Labs | Doctors and blood tests',
  metaDescription: 'Book doctor appointments, home blood tests and medicines online.',
  showReviews: true,
  showGallery: true,
  showFaqs: false,
  removeBranding: true,
  customDomain: 'book.samayaclinic.example',
};

export const apiKeys = [
  { id: 'k1', name: 'Production website', masked: 'sk_live_••••4f2a', scopes: 'bookings:read, availability:read', expires: 'Never' },
  { id: 'k2', name: 'Zapier', masked: 'sk_live_••••91bc', scopes: 'bookings:write, webhooks', expires: 'Mar 1, 2027' },
];

export const settings = {
  assignmentMode: 'customer' as 'round-robin' | 'collective' | 'customer' | 'manual',
  workspace: {
    name: 'Samaya Clinic & Labs',
    website: 'https://samayaclinic.example',
    email: 'hello@samayaclinic.example',
    phone: '+91 00000 00100',
    address: 'Road No. 12, Banjara Hills, Hyderabad 500034',
    description: 'Doctor consultations, blood tests at home and medicines across four branches.',
  },
  security: {
    twoFactor: true,
    rateLimit: true,
    sessionTimeout: true,
    restrictDownloads: true,
    backups: true,
    retention: false,
  },
  roles: {
    Owner: [1, 1, 1, 1, 1, 1, 1, 1],
    Admin: [1, 1, 1, 1, 1, 1, 0, 0],
    Employee: [1, 1, 0, 1, 0, 0, 0, 0],
    Receptionist: [1, 1, 0, 1, 0, 0, 0, 0],
  } as Record<string, number[]>,
};

interface AddBooking {
  customerName: string;
  email?: string;
  phone?: string;
  service: Service;
  provider: TeamMember;
  start: Date;
  minutes: number;
  status: 'confirmed' | 'pending';
  note?: string;
  source: string;
  paid?: boolean;
}

/** Adds an appointment from any channel: front desk, booking page or a connected API. */
export function addBooking({ customerName, email = '—', phone = '—', service: s, provider: p, start, minutes, status, note = '', source, paid }: AddBooking): Booking {
  let c = customers.find((x) => x.name.toLowerCase() === customerName.toLowerCase());
  if (!c) {
    c = { id: 'c' + Date.now() + customers.length, name: customerName, email, phone, visits: 0, spent: 0, source, tags: ['New'], since: new Date().toISOString() };
    customers.push(c);
  }
  const b: Booking = {
    id: 'BK-' + (24100 + bookings.length),
    service: { id: s.id, name: s.name, color: s.color, duration: minutes, location: s.location, price: s.price, icon: s.icon },
    provider: { id: p.id, name: p.name },
    branch: p.branch,
    source,
    customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
    start: start.toISOString(),
    end: new Date(start.getTime() + minutes * 60e3).toISOString(),
    status,
    paid: s.price === 0 ? 'free' : paid ? 'paid' : 'unpaid',
    amount: s.price,
    notes: note,
    answers: { Source: source },
    history: [{ label: `Booked via ${source}`, at: new Date().toISOString() }],
  };
  bookings.push(b);
  bookings.sort((a, z) => a.start.localeCompare(z.start));
  return b;
}
