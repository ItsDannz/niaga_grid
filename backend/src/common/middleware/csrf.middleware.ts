import { ForbiddenException, Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { resolveTrustedOrigins } from '../../config/cors-origins.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }
    const secFetchSite = req.headers['sec-fetch-site'];
    if (secFetchSite === 'cross-site') {
      throw new ForbiddenException('Permintaan lintas situs ditolak');
    }
    const origin = req.headers.origin;
    if (origin && !resolveTrustedOrigins().includes(origin)) {
      throw new ForbiddenException('Asal permintaan tidak diizinkan');
    }
    next();
  }
}
