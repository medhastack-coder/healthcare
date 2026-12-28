import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface BranchState {
  /** Branch the admin is working in; null means all branches */
  branchId: string | null;
  setBranchId: (id: string | null) => void;
}

/** Which branch the business portal is filtered to. The API decides which branches a user may read. */
export const useBranchStore = create<BranchState>()(
  persist((set) => ({ branchId: null, setBranchId: (branchId) => set({ branchId }) }), { name: 'slotra-branch' }),
);

/** Selected branch as a query param value (undefined = all branches) */
export const useBranchId = () => useBranchStore((s) => s.branchId) ?? undefined;
