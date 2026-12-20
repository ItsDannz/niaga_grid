import { apiFetch } from '@/lib/api';
import type { Role, RoleCheckResult, UserPublic } from './types';

export const authKeys = {
  me: ['auth', 'me'] as const,
  roleCheck: (role: Role) => ['auth', 'role-check', role] as const,
};

export const roleCheckPath = (role: Role) => (role === 'SELLER' ? '/auth/seller-check' : '/auth/customer-check');

export const fetchMe = () => apiFetch<UserPublic>('/auth/me');

export const fetchRoleCheck = (role: Role) => apiFetch<RoleCheckResult>(roleCheckPath(role));
