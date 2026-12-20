import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtAuthPayload } from '../../auth/strategies/jwt.strategy.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtAuthPayload => {
    const request = context.switchToHttp().getRequest();
    return request.user as JwtAuthPayload;
  },
);
