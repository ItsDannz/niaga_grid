import { Role } from '../../generated/prisma/client.js';
import { toUserPublic } from './user.mapper.js';

describe('toUserPublic', () => {
  it('memetakan User menjadi UserPublic tanpa passwordHash', () => {
    const user = {
      id: 'u-1',
      email: 'budi@example.com',
      name: 'Budi Santoso',
      role: Role.SELLER,
      createdAt: new Date('2026-12-06T08:00:00.000Z'),
    };

    const result = toUserPublic(user);

    expect(result).toEqual({
      id: 'u-1',
      email: 'budi@example.com',
      name: 'Budi Santoso',
      role: 'SELLER',
      createdAt: '2026-12-06T08:00:00.000Z',
    });
    expect(result).not.toHaveProperty('passwordHash');
  });
});
