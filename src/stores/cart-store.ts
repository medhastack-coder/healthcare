import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CartState {
  /** Lab test ids; each is booked once */
  tests: string[];
  /** Medicine id → packs */
  medicines: Record<string, number>;
  toggleTest: (id: string) => void;
  setMedicine: (id: string, qty: number) => void;
  clearTests: () => void;
  clearMedicines: () => void;
}

/** The patient's cart. Prices are never stored here: they come from the catalogue and the API recalculates them. */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      tests: [],
      medicines: {},
      toggleTest: (id) => set((s) => ({ tests: s.tests.includes(id) ? s.tests.filter((t) => t !== id) : [...s.tests, id] })),
      setMedicine: (id, qty) =>
        set((s) => {
          const medicines = { ...s.medicines, [id]: qty };
          if (qty <= 0) delete medicines[id];
          return { medicines };
        }),
      clearTests: () => set({ tests: [] }),
      clearMedicines: () => set({ medicines: {} }),
    }),
    { name: 'slotra-cart' },
  ),
);

export const useCartCount = () => useCartStore((s) => s.tests.length + Object.values(s.medicines).reduce((n, q) => n + q, 0));
