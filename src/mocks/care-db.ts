/** Demo data for the lab, pharmacy and appointment APIs. Same role as db.ts. */
import type { ApiEvent, ApiSource, LabOrder, LabResult, LabStage, LabTest, Medicine, PharmacyOrder, PharmacyStage } from '@/types/care';
import { pharmacyFlow, stagesFor } from '@/lib/care-flow';
import { addDays } from '@/lib/format';
import { branchRef, customers, team } from './db';

type Param = [name: string, unit: string, low: number, high: number];
/** Reference ranges are illustrative demo values, not clinical guidance */
const PARAMS: Record<string, Param[]> = {
  t1: [['Haemoglobin', 'g/dL', 13, 17], ['WBC count', '10³/µL', 4, 11], ['Platelets', '10³/µL', 150, 410], ['RBC count', '10⁶/µL', 4.5, 5.5]],
  t2: [['Total cholesterol', 'mg/dL', 100, 200], ['LDL cholesterol', 'mg/dL', 50, 130], ['HDL cholesterol', 'mg/dL', 40, 60], ['Triglycerides', 'mg/dL', 50, 150]],
  t3: [['HbA1c', '%', 4, 5.7]],
  t4: [['TSH', 'µIU/mL', 0.4, 4.2], ['Total T3', 'ng/dL', 80, 200], ['Total T4', 'µg/dL', 5.1, 14.1]],
  t5: [['Bilirubin total', 'mg/dL', 0.3, 1.2], ['SGOT (AST)', 'U/L', 5, 40], ['SGPT (ALT)', 'U/L', 7, 56]],
  t6: [['Creatinine', 'mg/dL', 0.7, 1.3], ['Blood urea', 'mg/dL', 17, 43], ['Uric acid', 'mg/dL', 3.5, 7.2]],
  t7: [['Vitamin D (25-OH)', 'ng/mL', 30, 100]],
  t8: [['Glucose, fasting', 'mg/dL', 70, 100]],
  t9: [['Urine pH', '', 4.5, 8], ['Specific gravity', '', 1.005, 1.03]],
};

const test = (id: string, name: string, category: string, price: number, mrp: number, reportHours: number, fasting: boolean, parameters: number, extra: Partial<LabTest> = {}): LabTest => ({ id, name, category, kind: 'test', sample: 'Blood', price, mrp, reportHours, fasting, parameters, homeCollection: true, active: true, ...extra });

export const labTests: LabTest[] = [
  test('t1', 'Complete Blood Count (CBC)', 'Blood', 349, 500, 8, false, 24),
  test('t2', 'Lipid Profile', 'Heart', 599, 900, 12, true, 8),
  test('t3', 'HbA1c', 'Diabetes', 449, 650, 12, false, 3),
  test('t4', 'Thyroid Profile (T3 T4 TSH)', 'Thyroid', 499, 800, 12, false, 3),
  test('t5', 'Liver Function Test', 'Liver', 699, 1000, 12, true, 11),
  test('t6', 'Kidney Function Test', 'Kidney', 649, 950, 12, false, 9),
  test('t7', 'Vitamin D', 'Vitamins', 999, 1700, 24, false, 1),
  test('t8', 'Fasting Blood Sugar', 'Diabetes', 99, 150, 6, true, 1),
  test('t9', 'Urine Routine', 'Kidney', 149, 250, 6, false, 14, { sample: 'Urine' }),
  test('k1', 'Full Body Check-up', 'Packages', 1499, 3200, 24, true, 58, { kind: 'package', includes: ['t1', 't2', 't5', 't6', 't8'] }),
  test('k2', 'Diabetes Care Package', 'Packages', 899, 1450, 12, true, 15, { kind: 'package', includes: ['t3', 't8', 't6'] }),
  test('k3', 'Senior Citizen Package', 'Packages', 2299, 4600, 24, true, 71, { kind: 'package', includes: ['t1', 't2', 't3', 't4', 't6', 't7'] }),
];

/** Values as an analyser would send them: mostly in range, some outside it. */
export function analyserResults(order: Pick<LabOrder, 'id' | 'tests'>): LabResult[] {
  let seed = [...order.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973;
  const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const ids = order.tests.flatMap((t) => labTests.find((x) => x.id === t.id)?.includes ?? [t.id]);
  return [...new Set(ids)].flatMap((id) => {
    const testName = labTests.find((x) => x.id === id)?.name ?? '';
    return (PARAMS[id] ?? [['Result', '', 0, 100] as Param]).map(([name, unit, low, high]) => {
      const spread = high - low;
      const position = rand() > 0.8 ? 1.05 + rand() * 0.35 : 0.15 + rand() * 0.7;
      const places = spread < 0.1 ? 3 : spread < 20 ? 1 : 0;
      return { test: testName, name, unit, low, high, value: Number((low + spread * position).toFixed(places)) };
    });
  });
}

const ADDRESSES: [address: string, pincode: string, branch: string][] = [
  ['Flat 302, Lotus Residency, Road No. 10', '500034', 'b1'],
  ['Plot 18, Panjagutta Colony', '500082', 'b1'],
  ['H.No. 6-3-12, Khairatabad', '500004', 'b1'],
  ['MIG 44, KPHB Phase 1', '500072', 'b2'],
  ['Flat 1104, Hill County, Nizampet', '500090', 'b2'],
  ['Villa 9, Financial District Road', '500032', 'b3'],
  ['Tower C-706, HITEC City', '500081', 'b3'],
  ['12-4-88, Marredpally', '500026', 'b4'],
];
const person = (id: string) => {
  const t = team.find((x) => x.id === id)!;
  return { id: t.id, name: t.name, phone: t.phone };
};
export const phlebotomistRef = person;

const actorFor = (stage: LabStage, o: Pick<LabOrder, 'phlebotomist' | 'source'>) =>
  stage === 'booked' ? o.source : stage === 'assigned' ? 'Divya Menon' : stage === 'on_the_way' || stage === 'collected' ? (o.phlebotomist?.name ?? 'Front desk') : stage === 'delivered' ? 'Automatic' : 'Vikram Shetty';

// [customer index, test ids, visit, address index (home) or branch number, day offset, hour, stage, source]
type OrderSeed = [number, string[], 'home' | 'branch', number, number, number, LabStage, string];
const ORDER_SEED: OrderSeed[] = [
  [0, ['k1'], 'home', 0, 0, 8, 'booked', 'Patient app'],
  [1, ['t2', 't8'], 'home', 1, 0, 9, 'on_the_way', 'Patient app'],
  [2, ['t1'], 'home', 2, 0, 10, 'assigned', 'Front desk'],
  [3, ['k2'], 'home', 3, 0, 7, 'collected', 'Doctor referral'],
  [4, ['t4'], 'home', 4, 0, 9, 'assigned', 'Patient app'],
  [5, ['k3'], 'home', 5, 0, 8, 'at_lab', 'Patient app'],
  [6, ['t7', 't4'], 'home', 6, 0, 11, 'booked', 'Partner API'],
  [7, ['t1', 't6'], 'home', 7, 0, 8, 'on_the_way', 'Front desk'],
  [8, ['t1'], 'branch', 1, 0, 9, 'processing', 'Walk-in'],
  [9, ['t5'], 'branch', 3, 0, 10, 'booked', 'Walk-in'],
  [10, ['t9', 't6'], 'branch', 1, 0, 8, 'processing', 'Doctor referral'],
  [11, ['k1'], 'home', 0, 1, 7, 'assigned', 'Patient app'],
  [12, ['t3'], 'home', 3, 1, 8, 'booked', 'Patient app'],
  [13, ['k3'], 'home', 6, 1, 7, 'booked', 'Front desk'],
  [14, ['k1'], 'home', 1, -1, 8, 'report_ready', 'Patient app'],
  [15, ['t2'], 'home', 5, -1, 9, 'processing', 'Patient app'],
  [16, ['t4', 't7'], 'branch', 3, -1, 10, 'report_ready', 'Walk-in'],
  [1, ['k1'], 'home', 1, -9, 7, 'delivered', 'Patient app'],
  [17, ['t1', 't2'], 'home', 2, -2, 8, 'delivered', 'Front desk'],
  [18, ['k2'], 'home', 4, -2, 7, 'delivered', 'Patient app'],
  [19, ['t1'], 'branch', 1, -3, 11, 'delivered', 'Walk-in'],
  [0, ['t3', 't8'], 'home', 0, -4, 7, 'delivered', 'Patient app'],
];
const PHLEBOTOMIST_BY_BRANCH: Record<string, string> = { b1: 'p6', b2: 'p7', b3: 'p8', b4: 'p9' };

export const labOrders: LabOrder[] = ORDER_SEED.map(([ci, testIds, visit, place, day, hour, stage, source], i) => {
  const c = customers[ci];
  const start = addDays(new Date(), day);
  start.setHours(hour, 0, 0, 0);
  const [address, pincode, homeBranch] = ADDRESSES[place];
  const branch = branchRef(visit === 'home' ? homeBranch : 'b' + place);
  const tests = testIds.map((id) => labTests.find((t) => t.id === id)!);
  const flow = stagesFor(visit).map((s) => s.key);
  const reached = flow.slice(0, flow.indexOf(stage) + 1);
  const o: LabOrder = {
    id: 'LAB-' + (5210 + i),
    patient: { id: c.id, name: c.name, phone: c.phone, age: 24 + ((ci * 7) % 48), gender: ['Sneha', 'Lakshmi', 'Fatima', 'Priyanka', 'Deepa', 'Zara', 'Ishita', 'Leela', 'Nisha', 'Aarti'].includes(c.name.split(' ')[0]) ? 'Female' : 'Male' },
    tests: tests.map(({ id, name, price }) => ({ id, name, price })),
    branch,
    visit,
    ...(visit === 'home' ? { address, pincode } : {}),
    slotStart: start.toISOString(),
    slotEnd: new Date(start.getTime() + 60 * 60e3).toISOString(),
    phlebotomist: reached.includes('assigned') ? person(PHLEBOTOMIST_BY_BRANCH[branch.id]) : undefined,
    barcode: reached.includes('collected') ? 'SMY' + (880120 + i * 7) : undefined,
    fasting: tests.some((t) => t.fasting),
    stage,
    cancelled: false,
    amount: tests.reduce((s, t) => s + t.price, 0),
    paid: i % 3 !== 0 || reached.includes('collected'),
    source,
    history: [],
  };
  // Booked the evening before; the rest of the process follows the visit slot
  const offsets: Record<LabStage, number> = { booked: -14, assigned: -12, on_the_way: -0.4, collected: 0.3, at_lab: 1.5, processing: 2, report_ready: 9, delivered: 9.2 };
  o.history = reached.map((s) => ({ stage: s, at: new Date(Math.min(start.getTime() + offsets[s] * 36e5, Date.now() - (reached.length - flow.indexOf(s)) * 6e4)).toISOString(), by: actorFor(s, o) }));
  if (reached.includes('report_ready')) {
    o.results = analyserResults(o);
    o.verifiedBy = 'Dr. Vikram Shetty, MD Pathology';
  }
  return o;
});

const med = (id: string, name: string, composition: string, category: string, form: Medicine['form'], pack: string, price: number, mrp: number, rx: boolean, stock: number[], months: number): Medicine => ({
  id,
  name,
  composition,
  maker: 'Demo Pharma',
  category,
  form,
  pack,
  price,
  mrp,
  rx,
  stock: Object.fromEntries(['b1', 'b2', 'b4'].map((b, i) => [b, stock[i]])),
  reorderLevel: 20,
  expiry: new Date(new Date().getFullYear(), new Date().getMonth() + months, 28).toISOString(),
});
export const medicines: Medicine[] = [
  med('m1', 'Paracetamol 650', 'Paracetamol 650 mg', 'Fever & pain', 'Tablet', 'Strip of 15', 28, 34, false, [240, 180, 96], 18),
  med('m2', 'Cetirizine 10', 'Cetirizine 10 mg', 'Allergy', 'Tablet', 'Strip of 10', 18, 22, false, [120, 14, 60], 14),
  med('m3', 'Amoxicillin 500', 'Amoxicillin 500 mg', 'Antibiotics', 'Capsule', 'Strip of 10', 86, 104, true, [64, 40, 0], 9),
  med('m4', 'Metformin 500 SR', 'Metformin 500 mg', 'Diabetes', 'Tablet', 'Strip of 15', 42, 52, true, [150, 88, 72], 16),
  med('m5', 'Amlodipine 5', 'Amlodipine 5 mg', 'Heart & BP', 'Tablet', 'Strip of 15', 38, 47, true, [12, 65, 44], 11),
  med('m6', 'Pantoprazole 40', 'Pantoprazole 40 mg', 'Stomach care', 'Tablet', 'Strip of 15', 94, 118, true, [98, 72, 31], 13),
  med('m7', 'Cough Syrup', 'Dextromethorphan 10 mg / 5 ml', 'Cough & cold', 'Syrup', '100 ml bottle', 98, 120, false, [36, 22, 18], 2),
  med('m8', 'Vitamin D3 60K', 'Cholecalciferol 60,000 IU', 'Vitamins', 'Capsule', 'Strip of 4', 112, 140, false, [80, 52, 25], 20),
  med('m9', 'Multivitamin Daily', 'Multivitamin and minerals', 'Vitamins', 'Tablet', 'Bottle of 30', 249, 330, false, [44, 38, 9], 17),
  med('m10', 'Oral Rehydration Salts', 'ORS, orange flavour', 'Stomach care', 'Syrup', 'Pack of 5 sachets', 95, 110, false, [130, 90, 70], 22),
  med('m11', 'Antiseptic Ointment', 'Povidone iodine 5%', 'First aid', 'Ointment', '20 g tube', 62, 78, false, [58, 30, 24], 15),
  med('m12', 'Glucose Test Strips', 'For home glucose meters', 'Devices', 'Device', 'Pack of 50', 799, 1099, false, [26, 17, 8], 12),
];

type RxSeed = [number, [string, number][], string, PharmacyOrder['channel'], PharmacyOrder['fulfilment'], PharmacyStage, number];
const RX_SEED: RxSeed[] = [
  [1, [['m4', 2], ['m8', 1]], 'b1', 'online', 'delivery', 'out_for_delivery', 3],
  [4, [['m3', 1], ['m1', 1]], 'b2', 'online', 'delivery', 'rx_review', 1],
  [6, [['m9', 1], ['m10', 2]], 'b1', 'online', 'pickup', 'placed', 0.4],
  [9, [['m5', 2]], 'b4', 'online', 'delivery', 'placed', 0.7],
  [12, [['m6', 1], ['m7', 1]], 'b2', 'online', 'delivery', 'packed', 2],
  [2, [['m1', 2], ['m2', 1]], 'b1', 'counter', 'pickup', 'fulfilled', 5],
  [15, [['m12', 1]], 'b1', 'counter', 'pickup', 'fulfilled', 26],
  [8, [['m11', 1], ['m1', 1]], 'b4', 'counter', 'pickup', 'fulfilled', 28],
  [1, [['m1', 1], ['m7', 1]], 'b1', 'online', 'delivery', 'fulfilled', 190],
];
export const pharmacyOrders: PharmacyOrder[] = RX_SEED.map(([ci, lines, branchId, channel, fulfilment, stage, hoursAgo], i) => {
  const items = lines.map(([id, qty]) => {
    const m = medicines.find((x) => x.id === id)!;
    return { medicineId: id, name: m.name, pack: m.pack, qty, price: m.price };
  });
  const needsRx = lines.some(([id]) => medicines.find((m) => m.id === id)!.rx);
  const created = Date.now() - hoursAgo * 36e5;
  const flow = pharmacyFlow({ needsRx, fulfilment });
  const c = customers[ci];
  return {
    id: 'RX-' + (3040 + RX_SEED.length - i),
    customer: { name: c.name, phone: c.phone },
    items,
    branch: branchRef(branchId),
    channel,
    fulfilment,
    address: fulfilment === 'delivery' ? `${ADDRESSES[i % ADDRESSES.length][0]}, ${ADDRESSES[i % ADDRESSES.length][1]}` : undefined,
    prescription: needsRx ? 'prescription.jpg' : undefined,
    needsRx,
    stage,
    payment: channel === 'counter' ? 'UPI' : fulfilment === 'pickup' ? 'Pay at pickup' : 'Cash on delivery',
    total: items.reduce((s, x) => s + x.price * x.qty, 0),
    createdAt: new Date(created).toISOString(),
    history: flow.slice(0, flow.indexOf(stage) + 1).map((s, k) => ({ stage: s, at: new Date(Math.min(Date.now(), created + k * 12 * 6e4)).toISOString() })),
  };
});

const ago = (minutes: number) => new Date(Date.now() - minutes * 6e4).toISOString();
export const apiSources: ApiSource[] = [
  {
    id: 'as1', name: 'Hospital information system', mode: 'pull', endpoint: 'https://his.example.com/api/v2/appointments', auth: 'Bearer token', maskedKey: '••••••7f3c', branch: branchRef('b1'), syncMinutes: 15, active: true, lastSync: ago(9), imported: 214, failed: 3,
    mapping: { externalId: 'id', patientName: 'patient.full_name', phone: 'patient.mobile', service: 'department', doctor: 'consultant', start: 'scheduled_at' },
  },
  {
    id: 'as2', name: 'Corporate health portal', mode: 'webhook', endpoint: 'https://api.slotra.app/v1/hooks/appointments/as2', auth: 'API key', maskedKey: '••••••a91e', branch: branchRef('b3'), syncMinutes: 0, active: true, lastSync: ago(47), imported: 68, failed: 0,
    mapping: { externalId: 'ref', patientName: 'employee.name', phone: 'employee.phone', service: 'visit.reason', doctor: 'visit.doctor', start: 'visit.time' },
  },
];
export const apiEvents: ApiEvent[] = [
  { id: 'ev1', sourceId: 'as1', sourceName: 'Hospital information system', externalId: 'HIS-90412', at: ago(9), status: 'imported', message: 'Appointment created' },
  { id: 'ev2', sourceId: 'as2', sourceName: 'Corporate health portal', externalId: 'CORP-1183', at: ago(47), status: 'imported', message: 'Appointment created' },
  { id: 'ev3', sourceId: 'as1', sourceName: 'Hospital information system', externalId: 'HIS-90398', at: ago(54), status: 'duplicate', message: 'Already imported, skipped' },
  { id: 'ev4', sourceId: 'as1', sourceName: 'Hospital information system', externalId: 'HIS-90377', at: ago(69), status: 'failed', message: 'No doctor matches "Dr. S. Bose"' },
];
