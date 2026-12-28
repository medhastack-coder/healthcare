import type { Role, Session } from '@/types/domain';
import { P } from '@/modules/permissions';
import { team, workspaces } from '../db';
import { HttpError, route, type MockRequest } from '../router';

const ROLE_PERMISSIONS: Record<Role, string[]> = {
  owner: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.customersExport, P.formsManage, P.pagesManage, P.paymentsManage, P.automationManage, P.analyticsView, P.integrationsManage, P.settingsManage, P.branchesManage, P.labView, P.labManage, P.pharmacyManage, P.apiSourcesManage],
  admin: [P.dashboardView, P.calendarView, P.bookingsView, P.bookingsManage, P.servicesManage, P.availabilityManage, P.teamManage, P.customersView, P.formsManage, P.pagesManage, P.analyticsView, P.labView, P.labManage, P.pharmacyManage],
  staff: [P.scheduleOwn, P.availabilityOwn, P.customersAssigned],
  customer: [],
  superadmin: [P.platformView, P.platformWorkspaces, P.platformPlans, P.platformSystem],
};

const USERS: Record<Exclude<Role, 'customer' | 'staff'>, Session['user']> = {
  owner: { id: 'u1', name: 'Priya Raman', email: 'priya@samayaclinic.example' },
  admin: { id: 'u2', name: 'Sameer Ali', email: 'sameer@samayaclinic.example' },
  superadmin: { id: 'u0', name: 'Platform Admin', email: 'superadmin@slotra.app' },
};

let currentWorkspace = 0;

/** Demo tokens look like "mock.owner" or "mock.staff.p6". A real API issues signed tokens. */
export function roleFromToken(token: string | null): Role {
  const role = token?.startsWith('mock.') ? (token.split('.')[1] as Role) : null;
  if (!role || !(role in ROLE_PERMISSIONS)) throw new HttpError(401, 'Your session has expired. Please sign in again.');
  return role;
}

export const requireRole = (req: MockRequest, ...roles: Role[]) => {
  const role = roleFromToken(req.token);
  if (!roles.includes(role)) throw new HttpError(403, "You don't have permission to do that.");
  return role;
};

/** Staff only ever see their own bookings and customers */
export const scopedMemberId = (req: MockRequest) => (roleFromToken(req.token) === 'staff' ? (req.token!.split('.')[2] ?? team[0].id) : undefined);

/** Role for the token; staff also carry their team member id */
function roleForEmail(email: string): string {
  const e = email.toLowerCase();
  if (e.endsWith('@slotra.app') || e.includes('superadmin')) return 'superadmin';
  const member = team.find((t) => t.email === e);
  if (member) return `staff.${member.id}`;
  return 'owner';
}

route('POST', '/auth/login', ({ body }) => {
  if (!body.email || String(body.password ?? '').length < 8) throw new HttpError(422, 'Email or password is incorrect.');
  return { challengeId: btoa(roleForEmail(body.email)) };
});

route('POST', '/auth/2fa', ({ body }) => {
  if (!/^\d{6}$/.test(body.code ?? '')) throw new HttpError(422, 'Enter the 6-digit code from your authenticator app.');
  if (body.code === '000000') throw new HttpError(422, 'That code has expired. Try the next one.');
  return { token: 'mock.' + atob(body.challengeId) };
});

route('POST', '/auth/register', ({ body }) => {
  if (String(body.email).endsWith('@taken.com')) throw new HttpError(422, 'An account with this email already exists.', { email: 'Already registered' });
  return { ok: true };
});

route('POST', '/auth/workspace', () => ({ token: 'mock.owner' }));
route('POST', '/auth/forgot', () => ({ ok: true }));
route('POST', '/auth/resend-verification', () => ({ ok: true }));
route('POST', '/auth/logout', () => ({ ok: true }));

route('GET', '/me', (req): Session => {
  const role = roleFromToken(req.token);
  if (role === 'customer') throw new HttpError(403, 'Customers use the customer portal.');
  const member = team.find((t) => t.id === scopedMemberId(req));
  return {
    user: role === 'staff' ? { id: 'u-' + member!.id, name: member!.name, email: member!.email } : USERS[role],
    role,
    memberId: member?.id,
    workspace: workspaces[currentWorkspace],
    workspaces,
    permissions: member?.kind === 'phlebotomist' ? [P.collectionsOwn, P.availabilityOwn] : ROLE_PERMISSIONS[role],
  };
});

route('POST', '/workspaces/switch', ({ body }) => {
  const i = workspaces.findIndex((w) => w.id === body.id);
  if (i < 0) throw new HttpError(404, 'Workspace not found');
  currentWorkspace = i;
  return workspaces[i];
});
