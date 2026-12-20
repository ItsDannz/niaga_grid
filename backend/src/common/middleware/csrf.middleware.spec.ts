import { ForbiddenException } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { CsrfMiddleware } from './csrf.middleware.js';

describe('CsrfMiddleware', () => {
  const middleware = new CsrfMiddleware();
  let next: jest.Mock;

  function req(method: string, headers: Record<string, string> = {}): Request {
    return { method, headers } as unknown as Request;
  }

  beforeEach(() => {
    next = jest.fn();
  });

  it('melewatkan GET walau ada header cross-site (bukan state-changing)', () => {
    middleware.use(req('GET', { 'sec-fetch-site': 'cross-site' }), {} as Response, next);
    expect(next).toHaveBeenCalled();
  });

  it('menolak POST dengan Sec-Fetch-Site: cross-site (403)', () => {
    expect(() => middleware.use(req('POST', { 'sec-fetch-site': 'cross-site' }), {} as Response, next)).toThrow(
      ForbiddenException,
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('menolak PUT dengan Sec-Fetch-Site: cross-site (403)', () => {
    expect(() => middleware.use(req('PUT', { 'sec-fetch-site': 'cross-site' }), {} as Response, next)).toThrow(
      ForbiddenException,
    );
  });

  it('menolak POST dengan Origin di luar daftar tepercaya (403)', () => {
    expect(() => middleware.use(req('POST', { origin: 'http://evil.example' }), {} as Response, next)).toThrow(
      ForbiddenException,
    );
  });

  it('mengizinkan POST dengan Origin tepercaya', () => {
    middleware.use(req('POST', { origin: 'http://localhost:3001' }), {} as Response, next);
    expect(next).toHaveBeenCalled();
  });

  it('mengizinkan POST tanpa header Origin/Sec-Fetch-Site (klien non-browser)', () => {
    middleware.use(req('POST'), {} as Response, next);
    expect(next).toHaveBeenCalled();
  });

  it('tetap melindungi method yang ditulis huruf kecil', () => {
    expect(() => middleware.use(req('post', { 'sec-fetch-site': 'cross-site' }), {} as Response, next)).toThrow(
      ForbiddenException,
    );
  });
});
