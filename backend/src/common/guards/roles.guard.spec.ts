import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../generated/prisma/client.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new RolesGuard(reflector as unknown as Reflector);

  function contextWithUser(user?: { role: Role }): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
      getHandler: () => function handler() {},
      getClass: () => class TestController {},
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    (reflector.getAllAndOverride as jest.Mock).mockReset();
  });

  it('mengizinkan route tanpa metadata @Roles()', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    expect(guard.canActivate(contextWithUser())).toBe(true);
  });

  it('mengizinkan route dengan daftar role kosong', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([]);
    expect(guard.canActivate(contextWithUser())).toBe(true);
  });

  it('melempar 401 bila route butuh role tetapi request tanpa user', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([Role.SELLER]);
    expect(() => guard.canActivate(contextWithUser(undefined))).toThrow(UnauthorizedException);
  });

  it('mengizinkan user dengan role yang cocok', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([Role.SELLER]);
    expect(guard.canActivate(contextWithUser({ role: Role.SELLER }))).toBe(true);
  });

  it('menolak (false → 403) user dengan role yang tidak cocok', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([Role.SELLER]);
    expect(guard.canActivate(contextWithUser({ role: Role.CUSTOMER }))).toBe(false);
  });

  it('membaca metadata dari handler maupun class', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue([Role.CUSTOMER]);
    const context = contextWithUser({ role: Role.CUSTOMER });
    guard.canActivate(context);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(expect.any(String), [
      expect.anything(),
      expect.anything(),
    ]);
  });
});
