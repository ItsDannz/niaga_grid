import { IsEnum, IsInt, IsOptional, IsString, Max, Min, MinLength, validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';

export enum Environment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;

  @IsString()
  @MinLength(1)
  TEST_DATABASE_URL!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @MinLength(1)
  JWT_ACCESS_EXPIRES_IN: string = '15m';

  @IsInt()
  @Min(1)
  @Max(365)
  REFRESH_TOKEN_TTL_DAYS: number = 7;

  @IsOptional()
  @IsString()
  CORS_ORIGIN: string = 'http://localhost:3001';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  LOGIN_RATE_LIMIT_MAX: number = 10;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86400)
  LOGIN_RATE_LIMIT_WINDOW_SECONDS: number = 900;

  @IsOptional()
  @IsString()
  @MinLength(1)
  UPLOAD_DIR: string = 'uploads';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  MAX_UPLOAD_MB: number = 5;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  MAX_IMAGES_PER_PRODUCT: number = 5;

  @IsOptional()
  @IsString()
  MAIL_HOST: string = '127.0.0.1';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  MAIL_PORT: number = 1025;

  @IsOptional()
  @IsString()
  MAIL_FROM: string = 'no-reply@niagagrid.local';

  @IsOptional()
  @IsString()
  MAIL_FROM_NAME: string = 'NiagaGrid';
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Konfigurasi environment tidak valid:\n${errors.map((error) => error.toString()).join('\n')}`,
    );
  }
  return validated;
}
