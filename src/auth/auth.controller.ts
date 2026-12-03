import { Controller, Post, Get, Body, BadRequestException, Logger, Req, Res, Query, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { REFRESH_COOKIE, clearRefreshCookie, setRefreshCookie } from './refresh-cookie';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(200)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  username?: string;
}

export class LoginDto {
  @IsString()
  email!: string;

  @IsString()
  password!: string;
}

export class ForgotPasswordDto {
  @IsString()
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  token!: string;

  @IsString()
  @MaxLength(200)
  password!: string;
}

// Brute-force protection: all auth endpoints are rate limited per client IP.
@UseGuards(ThrottlerGuard)
@Controller('api/v1/auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    if (!dto.email || !dto.password) throw new BadRequestException('email and password required');
    this.logger.log(`Register attempt for email=${dto.email}`);
    const res = await this.authService.register(dto.email, dto.password, dto.username);
    this.logger.log(`Registered user id=${res.id} email=${res.email}`);
    return res;
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    if (!token) throw new BadRequestException('token required');
    this.logger.log(`Email verification attempt token=${token.slice(0, 8)}...`);
    await this.authService.verifyEmail(token);
    this.logger.log('Email verified successfully, redirecting');
    // Redirect to dedicated success page
    const appUrl = process.env.APP_URL || 'http://localhost:5173';
    return res.redirect(`${appUrl}/email-verified`);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    if (!dto.email) throw new BadRequestException('email required');
    this.logger.log(`Forgot password request for email=${dto.email}`);
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    if (!dto.token || !dto.password) throw new BadRequestException('token and password required');
    if (dto.password.length < 8) throw new BadRequestException('password too short');
    this.logger.log(`Password reset attempt token=${dto.token.slice(0, 8)}...`);
    const res = await this.authService.resetPassword(dto.token, dto.password);
    this.logger.log('Password reset completed');
    return res;
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    this.logger.log(`Login attempt for email=${dto.email}`);
    const user = await this.authService.validateUser(dto.email, dto.password);
    if (!user) {
      this.logger.warn(`Login failed for email=${dto.email}`);
      throw new BadRequestException('invalid credentials');
    }
    const tokens = this.authService.signTokens(
      user._id.toString(),
      user.role === 'admin' ? 'admin' : 'user',
      user.tokenVersion ?? 0,
    );
    this.logger.log(`Login successful for userId=${user._id.toString()}`);
    setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cookie = req.cookies?.[REFRESH_COOKIE];
    if (!cookie) {
      this.logger.debug('Token refresh: no refresh cookie present');
      res.status(204);
      return;
    }
    const tokens = await this.authService.refreshSession(cookie);
    if (!tokens) {
      this.logger.warn('Token refresh: invalid, expired or revoked refresh token');
      clearRefreshCookie(res);
      res.status(204);
      return;
    }
    setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cookie = req.cookies?.[REFRESH_COOKIE];
    const payload = cookie ? this.authService.verifyToken(cookie, 'refresh') : null;
    if (payload) {
      // invalidate the refresh token server-side, not just in the browser
      await this.authService.revokeSessions(payload.sub);
    }
    this.logger.debug('Logout: clearing refresh cookie');
    clearRefreshCookie(res);
    return { ok: true };
  }
}
