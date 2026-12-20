import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new JwtAuthGuard(reflector as unknown as Reflector);
  const context = {
    getHandler: () => function handler() {},
    getClass: () => class TestController {},
  } as unknown as ExecutionContext;

  beforeEach(() => {
    (reflector.getAllAndOverride as jest.Mock).mockReset();
    jest.restoreAllMocks();
  });

  it('melewatkan strategi passport untuk route @Public()', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(true);
    const superSpy = jest
      .spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate')
      .mockReturnValue(true);
    expect(guard.canActivate(context)).toBe(true);
    expect(superSpy).not.toHaveBeenCalled();
  });

  it('melanjutkan ke strategi JWT untuk route terlindungi', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    const superSpy = jest
      .spyOn(Object.getPrototypeOf(JwtAuthGuard.prototype), 'canActivate')
      .mockReturnValue(true);
    expect(guard.canActivate(context)).toBe(true);
    expect(superSpy).toHaveBeenCalledWith(context);
  });
});
