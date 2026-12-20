import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { User } from '../generated/prisma/client.js';
import { UserPublicDto } from '../users/dto/user-public.dto.js';
import { toUserPublic } from '../users/mappers/user.mapper.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto, UpdateAccountDto } from './dto/update-account.dto.js';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

const DUMMY_PASSWORD = 'timing-equalizer-placeholder';

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: UserPublicDto;
}

@Injectable()
export class AuthService {
  private dummyHash: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar');
    }
    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTIONS);
    const user = await this.prisma.user.create({
      data: { name: dto.name, email: dto.email, passwordHash, role: dto.role },
    });
    const refreshToken = await this.createRefreshToken(user.id);
    return { accessToken: this.issueAccessToken(user), refreshToken, user: toUserPublic(user) };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const passwordValid = await argon2.verify(user?.passwordHash ?? (await this.getDummyHash()), dto.password);
    if (!user || !passwordValid) {
      throw new UnauthorizedException('Email atau kata sandi salah');
    }
    const refreshToken = await this.createRefreshToken(user.id);
    return { accessToken: this.issueAccessToken(user), refreshToken, user: toUserPublic(user) };
  }

  async refresh(refreshToken: string | undefined): Promise<AuthResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Sesi tidak ditemukan');
    }
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (!stored) {
      throw new UnauthorizedException('Sesi tidak valid');
    }
    if (stored.revokedAt !== null) {

      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Sesi telah dicabut');
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Sesi telah berakhir');
    }
    const user = await this.usersService.findById(stored.userId);
    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid');
    }

    const newRefreshToken = this.generateRefreshToken();
    await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (revoked.count === 0) {
        await tx.refreshToken.updateMany({
          where: { familyId: stored.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        throw new UnauthorizedException('Sesi telah dicabut');
      }
      await tx.refreshToken.create({
        data: {
          userId: stored.userId,
          familyId: stored.familyId,
          tokenHash: this.hashToken(newRefreshToken),
          expiresAt: new Date(Date.now() + this.refreshTtlMs()),
        },
      });
    });

    return {
      accessToken: this.issueAccessToken(user),
      refreshToken: newRefreshToken,
      user: toUserPublic(user),
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (!stored) {
      return;
    }
    await this.prisma.refreshToken.updateMany({
      where: { familyId: stored.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string): Promise<UserPublicDto> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid');
    }
    return toUserPublic(user);
  }

  async updateProfile(userId: string, dto: UpdateAccountDto): Promise<UserPublicDto> {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      throw new UnauthorizedException('Sesi tidak valid');
    }
    if (dto.email !== existing.email) {
      const taken = await this.prisma.user.findUnique({
        where: { email: dto.email },
        select: { id: true },
      });
      if (taken && taken.id !== userId) {
        throw new ConflictException('Email sudah terdaftar');
      }
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name, email: dto.email },
    });
    return toUserPublic(updated);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    currentRefreshToken?: string,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid');
    }
    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) {
      throw new BadRequestException('Kata sandi saat ini salah');
    }
    const passwordHash = await argon2.hash(dto.newPassword, ARGON2_OPTIONS);
    const keepTokenHash = currentRefreshToken ? this.hashToken(currentRefreshToken) : null;
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
          ...(keepTokenHash ? { tokenHash: { not: keepTokenHash } } : {}),
        },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { message: 'Kata sandi berhasil diperbarui' };
  }

  private issueAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        issuer: 'ecommerce-dashboard',
        audience: 'ecommerce-users',
        expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as JwtSignOptions['expiresIn'],
      },
    );
  }

  private async createRefreshToken(userId: string): Promise<string> {
    const refreshToken = this.generateRefreshToken();
    await this.prisma.refreshToken.create({
      data: {
        userId,
        familyId: randomUUID(),
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + this.refreshTtlMs()),
      },
    });
    return refreshToken;
  }

  private generateRefreshToken(): string {
    return randomBytes(32).toString('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private refreshTtlMs(): number {
    const days = this.config.get<number>('REFRESH_TOKEN_TTL_DAYS', 7);
    return days * 24 * 60 * 60 * 1000;
  }

  private async getDummyHash(): Promise<string> {
    if (!this.dummyHash) {
      this.dummyHash = await argon2.hash(DUMMY_PASSWORD, ARGON2_OPTIONS);
    }
    return this.dummyHash;
  }
}
