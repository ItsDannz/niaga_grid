import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { REFRESH_COOKIE_CLEAR_OPTIONS, REFRESH_COOKIE_NAME, REFRESH_COOKIE_OPTIONS } from '../common/cookies.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { LoginRateLimitGuard } from '../common/guards/login-rate-limit.guard.js';
import { Role } from '../generated/prisma/client.js';
import { UserPublicDto } from '../users/dto/user-public.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto, UpdateAccountDto } from './dto/update-account.dto.js';
import { JwtAuthPayload } from './strategies/jwt.strategy.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @UseGuards(LoginRateLimitGuard)
  @Post('register')
  @ApiCreatedResponse({ description: 'Akun berhasil dibuat', type: UserPublicDto })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, REFRESH_COOKIE_OPTIONS);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @UseGuards(LoginRateLimitGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Berhasil masuk', type: UserPublicDto })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, REFRESH_COOKIE_OPTIONS);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Sesi diperbarui', type: UserPublicDto })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    try {
      const result = await this.authService.refresh(token);
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, REFRESH_COOKIE_OPTIONS);
      return { accessToken: result.accessToken, user: result.user };
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE_NAME, REFRESH_COOKIE_CLEAR_OPTIONS);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Berhasil keluar' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.authService.logout(token);
    res.clearCookie(REFRESH_COOKIE_NAME, REFRESH_COOKIE_CLEAR_OPTIONS);
    return { message: 'Berhasil keluar' };
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserPublicDto })
  async me(@CurrentUser() user: JwtAuthPayload): Promise<UserPublicDto> {
    return this.authService.me(user.userId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserPublicDto })
  async updateMe(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: UpdateAccountDto,
  ): Promise<UserPublicDto> {
    return this.authService.updateProfile(user.userId, dto);
  }

  @Patch('me/password')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ): Promise<{ message: string }> {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    return this.authService.changePassword(user.userId, dto, token);
  }

  @Get('seller-check')
  @Roles(Role.SELLER)
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'Pengguna adalah seller',
    schema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean', example: true },
        role: { type: 'string', example: 'SELLER' },
        userId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
      },
    },
  })
  sellerCheck(@CurrentUser() user: JwtAuthPayload) {
    return { ok: true, role: 'SELLER', userId: user.userId };
  }

  @Get('customer-check')
  @Roles(Role.CUSTOMER)
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'Pengguna adalah customer',
    schema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean', example: true },
        role: { type: 'string', example: 'CUSTOMER' },
        userId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
      },
    },
  })
  customerCheck(@CurrentUser() user: JwtAuthPayload) {
    return { ok: true, role: 'CUSTOMER', userId: user.userId };
  }
}
