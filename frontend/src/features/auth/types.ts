export type Role = 'CUSTOMER' | 'SELLER';

export interface UserPublic {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserPublic;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  role: Role;
}

export interface RoleCheckResult {
  ok: true;
  role: Role;
  userId: string;
}
