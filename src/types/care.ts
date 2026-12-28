/** API shapes for the clinic, lab and pharmacy modules. Dates are ISO 8601 in UTC. */

export type BranchFacility = 'clinic' | 'lab' | 'pharmacy' | 'home-collection';

export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  hours: string;
  manager: string;
  facilities: BranchFacility[];
  /** Pincodes this branch sends phlebotomists and deliveries to */
  pincodes: string[];
  open: boolean;
}
export type BranchInput = Omit<Branch, 'id' | 'open'>;
export type BranchRef = Pick<Branch, 'id' | 'name'>;

export type SampleType = 'Blood' | 'Urine' | 'Swab';

export interface LabTest {
  id: string;
  name: string;
  category: string;
  kind: 'test' | 'package';
  sample: SampleType;
  price: number;
  mrp: number;
  /** Hours from sample received to report */
  reportHours: number;
  fasting: boolean;
  parameters: number;
  /** Test ids included in a package */
  includes?: string[];
  homeCollection: boolean;
  active: boolean;
}
export type LabTestInput = Pick<LabTest, 'name' | 'category' | 'sample' | 'price' | 'mrp' | 'reportHours' | 'fasting' | 'homeCollection'>;

export type LabStage = 'booked' | 'assigned' | 'on_the_way' | 'collected' | 'at_lab' | 'processing' | 'report_ready' | 'delivered';
export type VisitType = 'home' | 'branch';

export interface LabResult {
  test: string;
  name: string;
  unit: string;
  low: number;
  high: number;
  value: number;
}

export interface LabOrder {
  id: string;
  patient: { id: string; name: string; phone: string; age: number; gender: 'Male' | 'Female' };
  tests: { id: string; name: string; price: number }[];
  branch: BranchRef;
  visit: VisitType;
  address?: string;
  pincode?: string;
  slotStart: string;
  slotEnd: string;
  phlebotomist?: { id: string; name: string; phone: string };
  /** Printed on the tube when the sample is collected */
  barcode?: string;
  fasting: boolean;
  stage: LabStage;
  cancelled: boolean;
  amount: number;
  paid: boolean;
  source: string;
  history: { stage: LabStage | 'cancelled'; at: string; by: string }[];
  results?: LabResult[];
  verifiedBy?: string;
}

export interface NewLabOrder {
  patientName: string;
  phone: string;
  age: number;
  gender: 'Male' | 'Female';
  testIds: string[];
  branchId: string;
  visit: VisitType;
  address?: string;
  pincode?: string;
  slotStart: string;
}

export interface Medicine {
  id: string;
  name: string;
  composition: string;
  maker: string;
  category: string;
  form: 'Tablet' | 'Capsule' | 'Syrup' | 'Ointment' | 'Device';
  pack: string;
  price: number;
  mrp: number;
  /** Needs a doctor's prescription */
  rx: boolean;
  stock: Record<string, number>;
  reorderLevel: number;
  expiry: string;
}
export type MedicineInput = Omit<Medicine, 'id' | 'stock'> & { branchId: string; quantity: number };

export type PharmacyStage = 'placed' | 'rx_review' | 'packed' | 'out_for_delivery' | 'fulfilled' | 'cancelled';

export interface PharmacyOrder {
  id: string;
  customer: { name: string; phone: string };
  items: { medicineId: string; name: string; pack: string; qty: number; price: number }[];
  branch: BranchRef;
  channel: 'counter' | 'online';
  fulfilment: 'delivery' | 'pickup';
  address?: string;
  /** File name of the uploaded prescription */
  prescription?: string;
  needsRx: boolean;
  stage: PharmacyStage;
  payment: 'Cash' | 'UPI' | 'Card' | 'Cash on delivery' | 'Pay at pickup';
  total: number;
  createdAt: string;
  history: { stage: PharmacyStage; at: string }[];
}

export interface NewPharmacyOrder {
  customerName: string;
  phone: string;
  branchId: string;
  payment: PharmacyOrder['payment'];
  items: { medicineId: string; qty: number }[];
}

/** Appointment fields an outside system can be mapped to */
export type AppointmentField = 'externalId' | 'patientName' | 'phone' | 'service' | 'doctor' | 'start';

export interface ApiSource {
  id: string;
  name: string;
  /** pull: we call their API on a schedule. webhook: they call us. */
  mode: 'pull' | 'webhook';
  endpoint: string;
  auth: 'API key' | 'Bearer token' | 'Basic auth' | 'None';
  maskedKey: string;
  branch: BranchRef;
  syncMinutes: number;
  mapping: Record<AppointmentField, string>;
  active: boolean;
  lastSync: string | null;
  imported: number;
  failed: number;
}
export type ApiSourceInput = Pick<ApiSource, 'name' | 'mode' | 'endpoint' | 'auth' | 'syncMinutes' | 'mapping'> & { branchId: string; secret: string };

export interface ApiEvent {
  id: string;
  sourceId: string;
  sourceName: string;
  externalId: string;
  at: string;
  status: 'imported' | 'duplicate' | 'failed';
  message: string;
  bookingId?: string;
}

export interface ApiTestResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  sample: Record<string, unknown>;
  mapped: Record<AppointmentField, string | null>;
}
