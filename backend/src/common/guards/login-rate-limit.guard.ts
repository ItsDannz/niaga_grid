import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

interface WindowEntry {
  count: number;
  windowStart: number;
}

@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly attempts = new Map<string, WindowEntry>();

  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const max = Number(this.config.get('LOGIN_RATE_LIMIT_MAX', 10));
    const windowMs = Number(this.config.get('LOGIN_RATE_LIMIT_WINDOW_SECONDS', 900)) * 1000;
    const key = this.buildKey(request);
    const now = Date.now();

    const entry = this.attempts.get(key);
    if (!entry || now - entry.windowStart >= windowMs) {
      this.attempts.set(key, { count: 1, windowStart: now });
      this.prune(now, windowMs);
      return true;
    }

    if (entry.count >= max) {
      const retryAfter = Math.max(Math.ceil((entry.windowStart + windowMs - now) / 1000), 1);
      response.setHeader('Retry-After', String(retryAfter));
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Terlalu banyak percobaan login. Coba lagi nanti.',
          error: 'Too Many Requests',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.count += 1;
    return true;
  }

  private buildKey(request: Request): string {
    const rawEmail = (request.body as { email?: unknown } | undefined)?.email;
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
    const ip = request.ip ?? 'unknown';
    return email ? `${ip}:${email}` : ip;
  }

  private prune(now: number, windowMs: number): void {
    for (const [key, entry] of this.attempts) {
      if (now - entry.windowStart >= windowMs) {
        this.attempts.delete(key);
      }
    }
  }
}
