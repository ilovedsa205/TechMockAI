import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AuthRateLimit, CurrentUser, Public, Roles } from './auth.decorators.js';
import { AuthRateLimitGuard } from './auth-rate-limit.guard.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedUser } from './auth.types.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { GoogleDto } from './dto/google.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ResetPasswordCodeDto } from './dto/reset-password-code.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { CloseAccountDto } from './dto/close-account.dto.js';

@Controller('auth')
@UseGuards(AuthRateLimitGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @AuthRateLimit('register')
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    await this.auth.register(dto);

    return { message: 'Đăng ký thành công. Mã xác minh 6 số đã được gửi tới email của bạn.' };
  }

  /** Confirms the e-mail of a new account; the account cannot sign in before this. */
  @Public()
  @AuthRateLimit('otp')
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.auth.verifyEmail(dto);

    return { message: 'Đã xác minh email. Bạn có thể đăng nhập.' };
  }

  @Public()
  @AuthRateLimit('forgot')
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  async resendVerification(@Body() dto: ForgotPasswordDto) {
    await this.auth.resendVerification(dto);

    return { message: 'Mã xác minh mới đã được gửi tới email của bạn.' };
  }

  @Public()
  @AuthRateLimit('login')
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @AuthRateLimit('login')
  @Post('google/login')
  @HttpCode(HttpStatus.OK)
  googleLogin(@Body() dto: GoogleDto) {
    return this.auth.googleLogin(dto);
  }

  /** The register page's Google button: signs an existing account in, or creates the account when the e-mail is new. */
  @Public()
  @AuthRateLimit('register')
  @Post('google/register')
  @HttpCode(HttpStatus.OK)
  googleRegister(@Body() dto: GoogleDto) {
    return this.auth.googleLogin(dto, true);
  }

  @AuthRateLimit('login')
  @Post('google/link')
  @HttpCode(HttpStatus.NO_CONTENT)
  linkGoogle(@CurrentUser() user: AuthenticatedUser, @Body() dto: GoogleDto) {
    return this.auth.linkGoogle(user, dto);
  }

  /** Any signed-in account; the current password is required, so a stolen session alone cannot take over the account. */
  @AuthRateLimit('login')
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  changePassword(@CurrentUser() user: AuthenticatedUser, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user, dto);
  }

  /** A USER closes and anonymises their own account; the password (or, without one, the e-mail) must be confirmed. */
  @Roles('USER')
  @AuthRateLimit('login')
  @Post('close-account')
  @HttpCode(HttpStatus.NO_CONTENT)
  closeAccount(@CurrentUser() user: AuthenticatedUser, @Body() dto: CloseAccountDto) {
    return this.auth.closeAccount(user, dto);
  }

  /** Rejects emails without an active password account; the code goes only to the registered address. */
  @Public()
  @AuthRateLimit('forgot')
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.auth.requestPasswordReset(dto);

    return {
      message: 'Mã xác nhận 6 số đã được gửi tới email của bạn và có hiệu lực 10 phút. Vui lòng kiểm tra cả thư mục spam.',
    };
  }

  /** Google verifies e-mail ownership; the web app then opens the reset form with the returned one-time token. */
  @Public()
  @AuthRateLimit('reset')
  @Post('google/reset')
  @HttpCode(HttpStatus.OK)
  googleReset(@Body() dto: GoogleDto) {
    return this.auth.googleResetPassword(dto);
  }

  /** Set a new password with the 6-digit code from the e-mail. */
  @Public()
  @AuthRateLimit('otp')
  @Post('reset-password/code')
  @HttpCode(HttpStatus.OK)
  async resetPasswordWithCode(@Body() dto: ResetPasswordCodeDto) {
    await this.auth.resetPasswordWithCode(dto);

    return { message: 'Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới.' };
  }

  @Public()
  @AuthRateLimit('reset')
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto);

    return { message: 'Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới.' };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.logout(user.sessionId);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.accountId);
  }
}
