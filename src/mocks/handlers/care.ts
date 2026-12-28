import type { ApiEvent, ApiSource, AppointmentField, Branch, LabOrder, LabTest, Medicine, PharmacyOrder } from '@/types/care';
import { FIELD_STAGES, nextLabStage, nextPharmacyStage, pharmacyFlow } from '@/lib/care-flow';
import { sameDay } from '@/lib/format';
import { addBooking, bookings, branches, branchRef, customers, services, team } from '../db';
import { analyserResults, apiEvents, apiSources, labOrders, labTests, medicines, pharmacyOrders, phlebotomistRef } from '../care-db';
import { HttpError, route, type MockRequest } from '../router';
import { requireRole, roleFromToken, scopedMemberId } from './auth';
import { profile, requireCustomer } from './portal';

const MANAGERS = ['owner', 'admin'] as const;
const now = () => new Date().toISOString();
const actor = (req: MockRequest) => (roleFromToken(req.token) === 'staff' ? (team.find((t) => t.id === scopedMemberId(req))?.name ?? 'Staff') : 'Priya Raman');

function find<T extends { id: string }>(list: T[], id: string, what: string): T {
  const x = list.find((i) => i.id === id);
  if (!x) throw new HttpError(404, `${what} not found`);
  return x;
}

// ---------- Branches ----------
const branchStats = (b: Branch) => ({
  ...b,
  staff: team.filter((t) => t.branch.id === b.id),
  today: {
    appointments: bookings.filter((x) => x.branch.id === b.id && sameDay(x.start, new Date()) && x.status !== 'cancelled').length,
    collections: labOrders.filter((o) => o.branch.id === b.id && o.visit === 'home' && sameDay(o.slotStart, new Date()) && !o.cancelled).length,
    pharmacyOrders: pharmacyOrders.filter((o) => o.branch.id === b.id && !['fulfilled', 'cancelled'].includes(o.stage)).length,
  },
});

route('GET', '/branches', (req) => {
  requireRole(req, ...MANAGERS, 'staff');
  return branches.map(branchStats);
});
route('POST', '/branches', (req) => {
  requireRole(req, 'owner');
  if (branches.some((b) => b.code === req.body.code)) throw new HttpError(422, 'Another branch already uses that code.');
  const b: Branch = { ...req.body, id: 'b' + Date.now(), open: true };
  branches.push(b);
  return branchStats(b);
});
route('PUT', '/branches/:id', (req) => {
  requireRole(req, 'owner');
  return branchStats(Object.assign(find(branches, req.params.id, 'Branch'), req.body));
});

// ---------- Lab orders ----------
route('GET', '/lab/orders', (req) => {
  requireRole(req, ...MANAGERS, 'staff');
  const { branchId, q = '', visit, stage, day } = req.query;
  const member = scopedMemberId(req);
  const scoped = labOrders.filter(
    (o) =>
      (!member || o.phlebotomist?.id === member) &&
      (!branchId || o.branch.id === branchId) &&
      (!visit || o.visit === visit) &&
      (!day || sameDay(o.slotStart, `${day}T00:00:00`)) &&
      (!q || `${o.id} ${o.patient.name} ${o.patient.phone} ${o.barcode ?? ''} ${o.tests.map((t) => t.name).join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  );
  const counts: Record<string, number> = {};
  for (const o of scoped) counts[o.cancelled ? 'cancelled' : o.stage] = (counts[o.cancelled ? 'cancelled' : o.stage] ?? 0) + 1;
  const data = scoped.filter((o) => !stage || (stage === 'cancelled' ? o.cancelled : o.stage === stage && !o.cancelled));
  return { data: data.sort((a, b) => b.slotStart.localeCompare(a.slotStart)), counts, total: scoped.length };
});

function labOrderFor(req: MockRequest) {
  requireRole(req, ...MANAGERS, 'staff');
  const o = find(labOrders, req.params.id, 'Lab order');
  const member = scopedMemberId(req);
  if (member && o.phlebotomist?.id !== member) throw new HttpError(403, 'This visit is assigned to someone else.');
  return o;
}
route('GET', '/lab/orders/:id', labOrderFor);

function createLabOrder(body: { patient: LabOrder['patient']; testIds: string[]; branchId: string; visit: LabOrder['visit']; address?: string; pincode?: string; slotStart: string; paid: boolean; source: string }): LabOrder {
  const tests = labTests.filter((t) => body.testIds.includes(t.id));
  if (!tests.length) throw new HttpError(422, 'Choose at least one test.');
  // A home visit goes to the branch that covers the pincode
  const branch = body.visit === 'home' ? branches.find((b) => b.facilities.includes('home-collection') && b.pincodes.includes(body.pincode ?? '')) : branches.find((b) => b.id === body.branchId);
  if (!branch) throw new HttpError(422, `We don't collect samples in ${body.pincode || 'that area'} yet. Try 500034, 500072, 500081 or 500026.`);
  const o: LabOrder = {
    id: 'LAB-' + (5210 + labOrders.length),
    patient: body.patient,
    tests: tests.map(({ id, name, price }) => ({ id, name, price })),
    branch: branchRef(branch.id),
    visit: body.visit,
    address: body.visit === 'home' ? body.address : undefined,
    pincode: body.visit === 'home' ? body.pincode : undefined,
    slotStart: body.slotStart,
    slotEnd: new Date(new Date(body.slotStart).getTime() + 36e5).toISOString(),
    fasting: tests.some((t) => t.fasting),
    stage: 'booked',
    cancelled: false,
    amount: tests.reduce((s, t) => s + t.price, 0),
    paid: body.paid,
    source: body.source,
    history: [{ stage: 'booked', at: now(), by: body.source }],
  };
  labOrders.push(o);
  return o;
}

route('POST', '/lab/orders', (req) => {
  requireRole(req, ...MANAGERS);
  const b = req.body;
  const known = customers.find((c) => c.name.toLowerCase() === String(b.patientName).toLowerCase());
  return createLabOrder({ ...b, patient: { id: known?.id ?? 'c' + Date.now(), name: b.patientName, phone: b.phone, age: b.age, gender: b.gender }, paid: false, source: 'Front desk' });
});

route('POST', '/lab/orders/:id/assign', (req) => {
  requireRole(req, ...MANAGERS);
  const o = labOrderFor(req);
  if (!['booked', 'assigned'].includes(o.stage) || o.visit !== 'home') throw new HttpError(422, 'This visit can no longer be reassigned.');
  o.phlebotomist = phlebotomistRef(req.body.phlebotomistId);
  o.stage = 'assigned';
  o.history = [...o.history.filter((h) => h.stage !== 'assigned'), { stage: 'assigned', at: now(), by: actor(req) }];
  return o;
});

route('POST', '/lab/orders/:id/advance', (req) => {
  const role = requireRole(req, ...MANAGERS, 'staff');
  const o = labOrderFor(req);
  const next = nextLabStage(o);
  if (!next) throw new HttpError(422, 'This order is already finished.');
  if (role === 'staff' && !FIELD_STAGES.includes(next.key)) throw new HttpError(403, 'The lab team takes it from here.');
  if (next.key === 'assigned') throw new HttpError(422, 'Choose a phlebotomist first.');
  if (next.key === 'collected') {
    o.barcode = 'SMY' + String(Date.now()).slice(-6);
    // Patients pay when the sample is taken
    o.paid = true;
  }
  if (next.key === 'report_ready') {
    if (!req.body.results?.length) throw new HttpError(422, 'Enter the results first.');
    o.results = req.body.results;
    o.verifiedBy = 'Dr. Vikram Shetty, MD Pathology';
  }
  o.stage = next.key;
  o.history.push({ stage: next.key, at: now(), by: next.key === 'delivered' ? 'Automatic' : actor(req) });
  return o;
});

route('POST', '/lab/orders/:id/cancel', (req) => {
  requireRole(req, ...MANAGERS);
  const o = labOrderFor(req);
  if (!['booked', 'assigned', 'on_the_way'].includes(o.stage)) throw new HttpError(422, 'The sample is already collected, so this order can no longer be cancelled.');
  o.cancelled = true;
  o.history.push({ stage: 'cancelled', at: now(), by: actor(req) });
  return o;
});

/** Values waiting from the analyser, for the pathologist to check */
route('GET', '/lab/orders/:id/analyser', (req) => {
  requireRole(req, ...MANAGERS);
  return analyserResults(find(labOrders, req.params.id, 'Lab order'));
});

// ---------- Lab test catalogue ----------
route('GET', '/lab/tests', (req) => {
  requireRole(req, ...MANAGERS);
  return labTests;
});
route('POST', '/lab/tests', (req) => {
  requireRole(req, ...MANAGERS);
  const t: LabTest = { ...req.body, id: 't' + Date.now(), kind: 'test', parameters: 1, active: true };
  labTests.unshift(t);
  return t;
});
route('PATCH', '/lab/tests/:id', (req) => {
  requireRole(req, ...MANAGERS);
  return Object.assign(find(labTests, req.params.id, 'Test'), req.body);
});

// ---------- Pharmacy ----------
route('GET', '/pharmacy/medicines', (req) => {
  requireRole(req, ...MANAGERS);
  return medicines;
});
route('POST', '/pharmacy/medicines', (req) => {
  requireRole(req, ...MANAGERS);
  const { branchId, quantity, ...rest } = req.body;
  const m: Medicine = { ...rest, id: 'm' + Date.now(), stock: { [branchId]: quantity } };
  medicines.unshift(m);
  return m;
});
route('POST', '/pharmacy/medicines/:id/restock', (req) => {
  requireRole(req, ...MANAGERS);
  const m = find(medicines, req.params.id, 'Medicine');
  m.stock[req.body.branchId] = (m.stock[req.body.branchId] ?? 0) + Number(req.body.quantity);
  return m;
});

route('GET', '/pharmacy/orders', (req) => {
  requireRole(req, ...MANAGERS);
  const { branchId } = req.query;
  return pharmacyOrders.filter((o) => !branchId || o.branch.id === branchId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

function createPharmacyOrder(body: { customer: PharmacyOrder['customer']; branchId: string; items: { medicineId: string; qty: number }[]; channel: PharmacyOrder['channel']; fulfilment: PharmacyOrder['fulfilment']; payment: PharmacyOrder['payment']; address?: string; prescription?: string }): PharmacyOrder {
  const lines = body.items.map(({ medicineId, qty }) => ({ m: find(medicines, medicineId, 'Medicine'), qty }));
  if (!lines.length) throw new HttpError(422, 'Add at least one medicine.');
  for (const { m, qty } of lines) if ((m.stock[body.branchId] ?? 0) < qty) throw new HttpError(409, `Only ${m.stock[body.branchId] ?? 0} left of ${m.name} at ${branchRef(body.branchId).name}.`);
  for (const { m, qty } of lines) m.stock[body.branchId] -= qty;
  const needsRx = lines.some(({ m }) => m.rx);
  const flow = pharmacyFlow({ needsRx, fulfilment: body.fulfilment });
  const stage = body.channel === 'counter' ? 'fulfilled' : 'placed';
  const o: PharmacyOrder = {
    id: 'RX-' + (3041 + pharmacyOrders.length),
    customer: body.customer,
    items: lines.map(({ m, qty }) => ({ medicineId: m.id, name: m.name, pack: m.pack, qty, price: m.price })),
    branch: branchRef(body.branchId),
    channel: body.channel,
    fulfilment: body.fulfilment,
    address: body.address,
    prescription: body.prescription,
    needsRx,
    stage,
    payment: body.payment,
    total: lines.reduce((s, { m, qty }) => s + m.price * qty, 0),
    createdAt: now(),
    history: (stage === 'fulfilled' ? flow : flow.slice(0, 1)).map((s) => ({ stage: s, at: now() })),
  };
  pharmacyOrders.push(o);
  return o;
}

route('POST', '/pharmacy/orders', (req) => {
  requireRole(req, ...MANAGERS);
  const { customerName, phone, ...rest } = req.body;
  return createPharmacyOrder({ ...rest, customer: { name: customerName, phone }, channel: 'counter', fulfilment: 'pickup' });
});
route('POST', '/pharmacy/orders/:id/advance', (req) => {
  requireRole(req, ...MANAGERS);
  const o = find(pharmacyOrders, req.params.id, 'Order');
  const next = nextPharmacyStage(o);
  if (!next) throw new HttpError(422, 'This order is already finished.');
  o.stage = next;
  o.history.push({ stage: next, at: now() });
  return o;
});
route('POST', '/pharmacy/orders/:id/cancel', (req) => {
  requireRole(req, ...MANAGERS);
  const o = find(pharmacyOrders, req.params.id, 'Order');
  if (['fulfilled', 'cancelled'].includes(o.stage)) throw new HttpError(422, 'This order is already finished.');
  o.stage = 'cancelled';
  o.history.push({ stage: 'cancelled', at: now() });
  for (const i of o.items) find(medicines, i.medicineId, 'Medicine').stock[o.branch.id] += i.qty;
  return o;
});

// ---------- Appointment APIs ----------
/** Builds the nested JSON an outside system would send, following the field mapping. */
function samplePayload(source: Pick<ApiSource, 'mapping'>) {
  const n = apiEvents.length + 1;
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(9 + (n % 8), 0, 0, 0);
  const values: Record<AppointmentField, string> = {
    externalId: `EXT-${7000 + n}`,
    patientName: ['Tara Bhat', 'Yusuf Ansari', 'Ritu Saxena', 'Mohan Das'][n % 4],
    phone: `+91 00000 ${30000 + n}`,
    service: services[n % 3].name,
    doctor: '',
    start: start.toISOString(),
  };
  values.doctor = team.find((t) => t.services.includes(services[n % 3].id))!.name;
  const out: Record<string, unknown> = {};
  for (const [field, path] of Object.entries(source.mapping) as [AppointmentField, string][]) {
    if (!path) continue;
    const parts = path.split('.');
    let node = out;
    for (const p of parts.slice(0, -1)) node = (node[p] ??= {}) as Record<string, unknown>;
    node[parts.at(-1)!] = values[field];
  }
  return out;
}
const read = (payload: unknown, path: string) => {
  const v = path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], payload);
  return typeof v === 'string' ? v : null;
};
const mapPayload = (mapping: ApiSource['mapping'], payload: unknown) => Object.fromEntries(Object.entries(mapping).map(([f, path]) => [f, path ? read(payload, path) : null])) as Record<AppointmentField, string | null>;

route('GET', '/api-sources', (req) => {
  requireRole(req, 'owner');
  return apiSources;
});
route('GET', '/api-sources/events', (req) => {
  requireRole(req, 'owner');
  return [...apiEvents].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
});
route('POST', '/api-sources/test', (req) => {
  requireRole(req, 'owner');
  if (req.body.endpoint?.includes('fail')) throw new HttpError(502, 'The API answered 401 Unauthorized. Check the key.');
  const sample = samplePayload(req.body);
  return { ok: true, status: 200, latencyMs: 120 + Math.round(Math.random() * 90), sample, mapped: mapPayload(req.body.mapping, sample) };
});
route('POST', '/api-sources', (req) => {
  requireRole(req, 'owner');
  const { branchId, secret, ...rest } = req.body;
  const id = 'as' + Date.now();
  // The key is stored by the server; only its last characters ever come back
  const s: ApiSource = { ...rest, id, endpoint: rest.mode === 'webhook' ? `https://api.slotra.app/v1/hooks/appointments/${id}` : rest.endpoint, maskedKey: secret ? '••••••' + String(secret).slice(-4) : '', branch: branchRef(branchId), active: true, lastSync: null, imported: 0, failed: 0 };
  apiSources.push(s);
  return s;
});
route('PATCH', '/api-sources/:id', (req) => {
  requireRole(req, 'owner');
  const s = find(apiSources, req.params.id, 'Connection');
  if (typeof req.body.active === 'boolean') s.active = req.body.active;
  if (req.body.mapping) s.mapping = req.body.mapping;
  return s;
});
route('DELETE', '/api-sources/:id', (req) => {
  requireRole(req, 'owner');
  apiSources.splice(apiSources.indexOf(find(apiSources, req.params.id, 'Connection')), 1);
  return { ok: true };
});
route('POST', '/api-sources/:id/sync', (req): ApiEvent => {
  requireRole(req, 'owner');
  const s = find(apiSources, req.params.id, 'Connection');
  if (!s.active) throw new HttpError(422, 'Turn the connection on first.');
  const m = mapPayload(s.mapping, samplePayload(s));
  s.lastSync = now();
  const event: ApiEvent = { id: 'ev' + Date.now(), sourceId: s.id, sourceName: s.name, externalId: m.externalId ?? '—', at: now(), status: 'failed', message: '' };
  const service = services.find((x) => x.name === m.service);
  const provider = team.find((t) => t.name === m.doctor) ?? team.find((t) => service && t.services.includes(service.id));
  if (!m.patientName || !m.start || !service || !provider) {
    event.message = 'Patient, service or start time is missing. Check the field mapping.';
    s.failed++;
  } else {
    const b = addBooking({ customerName: m.patientName, phone: m.phone ?? undefined, service, provider, start: new Date(m.start), minutes: service.duration, status: 'confirmed', source: s.name });
    Object.assign(event, { status: 'imported', message: `${b.customer.name}, ${b.service.name}`, bookingId: b.id });
    s.imported++;
  }
  apiEvents.push(event);
  return event;
});

// ---------- Patient app ----------
const isMine = (name: string) => name === profile.name;

route('GET', '/portal/catalog', (req) => {
  requireCustomer(req);
  return {
    tests: labTests.filter((t) => t.active),
    // Patients see whether something is in stock, not how much each branch holds
    medicines: medicines.map(({ stock, reorderLevel: _r, ...m }) => ({ ...m, available: Math.max(0, ...Object.values(stock)) })),
    branches: branches.filter((b) => b.open).map(({ id, name, address, facilities }) => ({ id, name, address, facilities })),
  };
});
route('GET', '/portal/orders', (req) => {
  requireCustomer(req);
  return {
    lab: labOrders.filter((o) => isMine(o.patient.name)).sort((a, b) => b.slotStart.localeCompare(a.slotStart)),
    pharmacy: pharmacyOrders.filter((o) => isMine(o.customer.name)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
});
route('POST', '/portal/lab-orders', (req) => {
  requireCustomer(req);
  const me = customers.find((c) => isMine(c.name));
  return createLabOrder({ ...req.body, patient: { id: me?.id ?? 'me', name: profile.name, phone: profile.phone, age: req.body.age, gender: req.body.gender }, paid: false, source: 'Patient app' });
});
route('POST', '/portal/medicine-orders', (req) => {
  requireCustomer(req);
  const { items, address, prescription } = req.body as { items: { medicineId: string; qty: number }[]; address: string; prescription?: string };
  if (!prescription && items.some((i) => medicines.find((m) => m.id === i.medicineId)?.rx)) throw new HttpError(422, 'Upload a prescription for the medicines that need one.');
  const branch = branches.find((b) => b.facilities.includes('pharmacy') && items.every((i) => (medicines.find((m) => m.id === i.medicineId)?.stock[b.id] ?? 0) >= i.qty));
  if (!branch) throw new HttpError(409, 'No single branch has everything in your cart. Try a smaller quantity.');
  return createPharmacyOrder({ customer: { name: profile.name, phone: profile.phone }, items, branchId: branch.id, address, prescription, channel: 'online', fulfilment: 'delivery', payment: 'Cash on delivery' });
});
