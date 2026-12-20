import type { Role } from './types';

export function workspacePathFor(role: Role): '/customer' | '/seller' {
  return role === 'SELLER' ? '/seller' : '/customer';
}
