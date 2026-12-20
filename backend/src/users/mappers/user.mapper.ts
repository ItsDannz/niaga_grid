import { User } from '../../generated/prisma/client.js';
import { UserPublicDto } from '../dto/user-public.dto.js';

export function toUserPublic(user: Pick<User, 'id' | 'email' | 'name' | 'role' | 'createdAt'>): UserPublicDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
