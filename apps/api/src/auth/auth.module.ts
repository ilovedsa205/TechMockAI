import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { ResumesModule } from '../resumes/resumes.module.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { PasswordResetMailer } from './password-reset.mailer.js';
import { GoogleService } from './google.service.js';

@Module({
  imports: [ResumesModule],
  controllers: [AuthController],
  providers: [AuthService, GoogleService, PasswordResetMailer, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [AuthService],
})
export class AuthModule {}
