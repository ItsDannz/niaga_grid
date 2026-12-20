import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Role } from '../../generated/prisma/client.js';

export interface JwtAuthPayload {
  userId: string;
  email: string;
  role: Role;
}

interface JwtClaims {
  sub: string;
  email: string;
  role: Role;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      issuer: 'ecommerce-dashboard',
      audience: 'ecommerce-users',
    });
  }

  validate(payload: JwtClaims): JwtAuthPayload {
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
