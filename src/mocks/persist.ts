import { toDateKey } from '@/lib/format';
import { bookings, branches, customers } from './db';
import { apiEvents, apiSources, labOrders, labTests, medicines, pharmacyOrders } from './care-db';

/**
 * Keeps demo changes in localStorage so they survive a refresh and show up in
 * another tab (book as a patient in one tab, dispatch it as the clinic in the
 * other). Starts fresh each day because the seed dates are relative to today.
 */
const KEY = 'slotra-demo-data';
const COLLECTIONS: Record<string, unknown[]> = { bookings, branches, customers, apiEvents, apiSources, labOrders, labTests, medicines, pharmacyOrders };

let loaded = '';

export function loadDemoData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || raw === loaded) return;
    const { day, data } = JSON.parse(raw) as { day: string; data: Record<string, unknown[]> };
    if (day !== toDateKey(new Date())) return;
    for (const [name, list] of Object.entries(COLLECTIONS)) if (data[name]) list.splice(0, list.length, ...data[name]);
    loaded = raw;
  } catch {
    localStorage.removeItem(KEY);
  }
}

export function saveDemoData() {
  const raw = JSON.stringify({ day: toDateKey(new Date()), data: COLLECTIONS });
  try {
    localStorage.setItem(KEY, raw);
    loaded = raw;
  } catch {
    // Storage full or blocked: the demo still works, changes just last until refresh
  }
}
