import { createHash, randomBytes, randomInt } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AccountRole, AuthenticatedUser } from './auth.types.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import { PasswordResetMailer } from './password-reset.mailer.js';
import { GoogleService } from './google.service.js';
import type { GoogleDto } from './dto/google.dto.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { CloseAccountDto } from './dto/close-account.dto.js';
import type { ResetPasswordCodeDto } from './dto/reset-password-code.dto.js';
import type { VerifyEmailDto } from './dto/verify-email.dto.js';
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from './password.js';
import { ResumesService } from '../resumes/resumes.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MINUTES = 30;
const OTP_TTL_MINUTES = 10;
const VERIFY_TTL_MINUTES = 30;

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Bound to the account so the same 6 digits for two accounts never share a row. */
function hashOtp(accountId: string, code: string): string {
  return hashToken(`otp:${accountId}:${code}`);
}

/** Bound to the account, with its own prefix, so a verification code can never double as a password-reset code. */
function hashVerification(accountId: string, code: string): string {
  return hashToken(`verify:${accountId}:${code}`);
}

@Injectable()
export class AuthService {
  private readonly sessionTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: PasswordResetMailer,
    config: ConfigService,
    private readonly google: GoogleService,
    private readonly resumes: ResumesService,
  ) {
    this.sessionTtlMs =
      Number(config.get<string>('SESSION_TTL_DAYS') ?? '7') * DAY_MS;
  }

  /**
   * UC03 - create a USER account, profile and default entitlement in one transaction, then mail a 6-digit code.
   * The account cannot sign in until the code is confirmed. A never-verified registration for the same address is
   * replaced, so nobody can park an account on an e-mail address they do not own.
   */
  async register(dto: RegisterDto): Promise<{ id: string; email: string }> {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException(['Mật khẩu xác nhận không khớp.']);
    }

    if (!this.mailer.availableFor(dto.email)) {
      throw new ServiceUnavailableException('Dịch vụ gửi mã xác minh chưa sẵn sàng. Vui lòng thử lại sau.');
    }

    // Hash outside the transaction; the role is never taken from the request.
    const passwordHash = await hashPassword(dto.password);
    let account: { id: string; email: string };

    try {
      account = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.account.findUnique({
          where: { email: dto.email },
          select: { id: true, email: true, role: true, googleSub: true, emailVerifiedAt: true },
        });

        if (existing) {
          if (existing.emailVerifiedAt !== null || existing.googleSub !== null || existing.role !== 'USER') {
            throw new ConflictException(['Không thể sử dụng email này.']);
          }

          await tx.account.update({ where: { id: existing.id }, data: { passwordHash } });
          await tx.userProfile.update({ where: { id: existing.id }, data: { fullName: dto.fullName } });

          return { id: existing.id, email: existing.email };
        }

        const created = await tx.account.create({
          data: { email: dto.email, passwordHash, role: 'USER', emailVerifiedAt: null },
          select: { id: true, email: true },
        });

        await tx.userProfile.create({
          data: { id: created.id, fullName: dto.fullName },
        });

        const defaultPlan = await tx.servicePlan.findFirst({
          where: { isDefault: true, isActive: true },
        });

        if (defaultPlan) {
          const startsAt = new Date();

          await tx.userEntitlement.create({
            data: {
              userProfileId: created.id,
              servicePlanId: defaultPlan.id,
              startsAt,
              endsAt: defaultPlan.durationDays
                ? new Date(startsAt.getTime() + defaultPlan.durationDays * DAY_MS)
                : null,
              sessionLimit: defaultPlan.sessionLimit,
              hintLimit: defaultPlan.hintLimit,
            },
          });
        }

        return created;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(['Không thể sử dụng email này.']);
      }

      throw error;
    }

    const code = await this.issueVerificationCode(account.id);

    void this.mailer.send(account.email, code, VERIFY_TTL_MINUTES, 'VERIFY');

    return account;
  }

  /** Confirm the e-mail of a self-registered account with the 6-digit code; only then can it sign in. */
  async verifyEmail(dto: VerifyEmailDto): Promise<void> {
    const invalid = new BadRequestException(['Mã xác minh không đúng hoặc đã hết hạn.']);
    const account = await this.prisma.account.findUnique({
      where: { email: dto.email },
      select: { id: true, emailVerifiedAt: true },
    });

    if (!account || account.emailVerifiedAt !== null) throw invalid;

    const row = await this.prisma.emailVerification.findUnique({ where: { codeHash: hashVerification(account.id, dto.code) } });
    const now = new Date();

    if (!row || row.usedAt !== null || row.expiresAt <= now) throw invalid;

    await this.prisma.$transaction(async (tx) => {
      // The conditional update makes the code single-use even when two requests race.
      const claimed = await tx.emailVerification.updateMany({
        where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) throw invalid;

      await tx.account.update({ where: { id: account.id }, data: { emailVerifiedAt: now } });
    });
  }

  /** Mail a fresh verification code (the previous one stops working). Unknown, locked or already verified accounts are refused. */
  async resendVerification(dto: ForgotPasswordDto): Promise<void> {
    if (!this.mailer.availableFor(dto.email)) {
      throw new ServiceUnavailableException('Dịch vụ gửi mã xác minh chưa sẵn sàng. Vui lòng thử lại sau.');
    }

    const account = await this.prisma.account.findUnique({
      where: { email: dto.email },
      select: { id: true, email: true, status: true, emailVerifiedAt: true },
    });

    if (!account) {
      throw new NotFoundException('Email này chưa đăng ký tài khoản TechMock AI. Hãy kiểm tra lại hoặc đăng ký tài khoản mới.');
    }

    if (account.status !== 'ACTIVE') {
      throw new ForbiddenException('Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.');
    }

    if (account.emailVerifiedAt !== null) {
      throw new BadRequestException(['Email này đã được xác minh. Hãy đăng nhập.']);
    }

    const code = await this.issueVerificationCode(account.id);

    void this.mailer.send(account.email, code, VERIFY_TTL_MINUTES, 'VERIFY');
  }

  /** A random 6-digit code; a rare hash collision with an older row for the same account just draws another code. */
  private async issueVerificationCode(accountId: string): Promise<string> {
    for (let attempt = 0; ; attempt++) {
      const code = String(randomInt(1_000_000)).padStart(6, '0');

      try {
        const now = new Date();

        await this.prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`email-verify:${accountId}`}))`;
          await tx.emailVerification.updateMany({ where: { accountId, usedAt: null }, data: { usedAt: now } });
          await tx.emailVerification.create({
            data: { accountId, codeHash: hashVerification(accountId, code), expiresAt: new Date(now.getTime() + VERIFY_TTL_MINUTES * 60 * 1000) },
          });
        });

        return code;
      } catch (error) {
        const collision = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

        if (!collision || attempt >= 2) throw error;
      }
    }
  }

  /** A signed-in user (USER or ADMIN) changes the password; every other session of the account is signed out. */
  async changePassword(user: AuthenticatedUser, dto: ChangePasswordDto): Promise<void> {
    this.assertSamePassword(dto);

    if (dto.password === dto.currentPassword) {
      throw new BadRequestException(['Mật khẩu mới phải khác mật khẩu hiện tại.']);
    }

    const account = await this.prisma.account.findUnique({
      where: { id: user.accountId },
      select: { passwordHash: true },
    });

    if (!account?.passwordHash) {
      throw new BadRequestException(['Tài khoản này chưa có mật khẩu. Hãy dùng "Quên mật khẩu" rồi "Xác nhận qua Google" để đặt mật khẩu.']);
    }

    if (!(await verifyPassword(dto.currentPassword, account.passwordHash))) {
      throw new BadRequestException(['Mật khẩu hiện tại không đúng.']);
    }

    const passwordHash = await hashPassword(dto.password);
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.account.update({ where: { id: user.accountId }, data: { passwordHash } }),
      this.prisma.authSession.updateMany({
        where: { accountId: user.accountId, revokedAt: null, id: { not: user.sessionId } },
        data: { revokedAt: now },
      }),
      // A reset code or token requested earlier must not be able to change the password again.
      this.prisma.passwordReset.updateMany({ where: { accountId: user.accountId, usedAt: null }, data: { usedAt: now } }),
    ]);
  }

  /**
   * A USER closes their own account. It is anonymised (e-mail, name, phone, skills, position, CV files, unconfirmed
   * questionnaires) and can never sign in again; interview history stays, no longer tied to a person. Snapshots the user
   * confirmed for past sessions (CV and questionnaire) are immutable and stay, because those sessions reference them.
   */
  async closeAccount(user: AuthenticatedUser, dto: CloseAccountDto): Promise<void> {
    if (user.role !== 'USER') throw new ForbiddenException('Chỉ tài khoản người dùng mới tự đóng được.');

    const account = await this.prisma.account.findUnique({
      where: { id: user.accountId },
      select: { email: true, status: true, passwordHash: true },
    });

    if (!account || account.status !== 'ACTIVE') throw new ConflictException('Tài khoản không thể đóng ở trạng thái hiện tại.');

    if (account.passwordHash) {
      if (!dto.password || !(await verifyPassword(dto.password, account.passwordHash))) {
        throw new BadRequestException(['Mật khẩu không đúng.']);
      }
    } else if (dto.confirmEmail !== account.email) {
      throw new BadRequestException(['Hãy nhập đúng email của tài khoản để xác nhận.']);
    }

    // Files first: a failure leaves the account open and the user can simply try again.
    await this.resumes.removeAll(user.accountId);

    // Nobody knows this password, and the CLOSED status blocks sign-in anyway.
    const unusablePassword = await hashPassword(randomBytes(32).toString('base64url'));
    const now = new Date();
    const id = user.accountId;

    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { id },
        data: { status: 'CLOSED', email: `closed-${id}@closed.invalid`, passwordHash: unusablePassword, googleSub: null },
      }),
      this.prisma.userProfile.update({
        where: { id },
        data: { fullName: 'Tài khoản đã đóng', phone: null, skills: null, desiredPositionId: null },
      }),
      this.prisma.questionnaireSubmission.deleteMany({ where: { userProfileId: id, confirmation: null } }),
      this.prisma.authSession.updateMany({ where: { accountId: id, revokedAt: null }, data: { revokedAt: now } }),
      this.prisma.passwordReset.updateMany({ where: { accountId: id, usedAt: null }, data: { usedAt: now } }),
      this.prisma.emailVerification.updateMany({ where: { accountId: id, usedAt: null }, data: { usedAt: now } }),
    ]);
  }

  /** UC32 - verify credentials, reject locked accounts, issue an opaque token. */
  async login(dto: LoginDto) {
    const account = await this.prisma.account.findUnique({
      where: { email: dto.email },
      include: { userProfile: true, adminProfile: true },
    });

    // Always verify against a hash so unknown emails cost the same as wrong passwords.
    const passwordOk = await verifyPassword(
      dto.password,
      account?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!account || !passwordOk) {
      throw new UnauthorizedException('Thông tin đăng nhập không chính xác.');
    }

    if (account.status !== 'ACTIVE') {
      throw new ForbiddenException('Tài khoản không thể đăng nhập.');
    }

    if (account.emailVerifiedAt === null) {
      throw new ForbiddenException({
        message: 'Email chưa được xác minh. Hãy nhập mã xác minh đã gửi tới email của bạn.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.sessionTtlMs);

    await this.prisma.authSession.create({
      data: {
        accountId: account.id,
        tokenHash: hashToken(token),
        expiresAt,
      },
    });

    return {
      accessToken: token,
      expiresAt,
      user: {
        id: account.id,
        email: account.email,
        role: account.role as AccountRole,
        fullName:
          account.userProfile?.fullName ?? account.adminProfile?.fullName ?? '',
      },
    };
  }

  /** Sign in with Google. An e-mail that is not registered is refused unless `allowSignUp` (the register page) creates it. */
  async googleLogin(dto: GoogleDto, allowSignUp = false) {
    const identity = await this.google.verify(dto.code, dto.codeVerifier, dto.nonce);
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.sessionTtlMs);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`google:${identity.sub}`}))`;
        let account = await tx.account.findUnique({ where: { googleSub: identity.sub }, include: { userProfile: true } });
        if (!account) {
          const existing = await tx.account.findUnique({ where: { email: identity.email }, include: { userProfile: true } });
          if (existing && (existing.googleSub !== null || existing.role !== 'USER')) {
            throw new ConflictException('Email này đã liên kết với một tài khoản Google khác.');
          }
          if (existing && existing.emailVerifiedAt === null) {
            // A registration that was never confirmed is not an account yet: only the register page may finish it. There Google has
            // just proven the address, so Google takes the account over and the unconfirmed password (possibly set by someone else) is dropped.
            if (!allowSignUp) {
              throw new ForbiddenException({
                message: 'Email này đã đăng ký nhưng chưa xác minh. Hãy nhập mã xác minh đã gửi tới email, hoặc dùng "Đăng ký bằng Google" ở trang đăng ký.',
                code: 'EMAIL_NOT_VERIFIED',
              });
            }

            account = await tx.account.update({
              where: { id: existing.id },
              data: { googleSub: identity.sub, passwordHash: null, emailVerifiedAt: new Date() },
              include: { userProfile: true },
            });
          } else if (existing) {
            // A registered account with a verified e-mail: Google has just proven the same address, so the account is
            // linked on the spot and keeps its password. A locked account fails the status check below and rolls this back.
            account = await tx.account.update({
              where: { id: existing.id },
              data: { googleSub: identity.sub },
              include: { userProfile: true },
            });
          } else {
            if (!allowSignUp) {
              throw new NotFoundException('Email Google này chưa đăng ký tài khoản TechMock AI. Hãy đăng ký trước.');
            }

            account = await tx.account.create({
              data: { email: identity.email, googleSub: identity.sub, role: 'USER', userProfile: { create: { fullName: identity.name } } },
              include: { userProfile: true },
            });
            const plan = await tx.servicePlan.findFirst({ where: { isDefault: true, isActive: true } });
            if (plan) {
              const startsAt = new Date();
              await tx.userEntitlement.create({ data: {
                userProfileId: account.id, servicePlanId: plan.id, startsAt,
                endsAt: plan.durationDays ? new Date(startsAt.getTime() + plan.durationDays * DAY_MS) : null,
                sessionLimit: plan.sessionLimit, hintLimit: plan.hintLimit,
              } });
            }
          }
        }
        if (account.status !== 'ACTIVE' || account.role !== 'USER' || account.email !== identity.email) {
          throw new ForbiddenException('Tài khoản không thể đăng nhập.');
        }
        await tx.authSession.create({ data: { accountId: account.id, tokenHash: hashToken(token), expiresAt } });
        return { accessToken: token, expiresAt, user: { id: account.id, email: account.email, role: account.role, fullName: account.userProfile?.fullName ?? '' } };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Không thể liên kết tài khoản Google.');
      throw error;
    }
  }

  async linkGoogle(user: AuthenticatedUser, dto: GoogleDto) {
    if (user.role !== 'USER') throw new ForbiddenException();
    const identity = await this.google.verify(dto.code, dto.codeVerifier, dto.nonce);
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`google:${identity.sub}`}))`;
        const changed = await tx.account.updateMany({
          where: { id: user.accountId, status: 'ACTIVE', role: 'USER', email: identity.email, OR: [{ googleSub: null }, { googleSub: identity.sub }] },
          data: { googleSub: identity.sub },
        });
        if (changed.count !== 1) throw new ConflictException('Không thể liên kết tài khoản Google.');
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Không thể liên kết tài khoản Google.');
      throw error;
    }
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.authSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Resolve a bearer token to an identity; null when expired, revoked or locked. */
  async authenticate(token: string): Promise<AuthenticatedUser | null> {
    const session = await this.prisma.authSession.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { account: { select: { id: true, role: true, status: true } } },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      session.account.status !== 'ACTIVE'
    ) {
      return null;
    }

    return {
      accountId: session.account.id,
      sessionId: session.id,
      role: session.account.role as AccountRole,
    };
  }

  async me(accountId: string) {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { userProfile: true, adminProfile: true },
    });

    return {
      id: account.id,
      email: account.email,
      role: account.role as AccountRole,
      fullName:
        account.userProfile?.fullName ?? account.adminProfile?.fullName ?? '',
    };
  }

  /** UC32: an unregistered, locked or password-less account is rejected here, before any code exists or is mailed. */
  async requestPasswordReset(dto: ForgotPasswordDto): Promise<void> {
    if (!this.mailer.availableFor(dto.email)) {
      throw new ServiceUnavailableException('Dịch vụ gửi mã xác nhận chưa sẵn sàng. Vui lòng thử lại sau.');
    }

    const account = await this.prisma.account.findUnique({
      where: { email: dto.email },
      select: { id: true, email: true, status: true, passwordHash: true, emailVerifiedAt: true },
    });

    if (!account) {
      throw new NotFoundException('Email này chưa đăng ký tài khoản TechMock AI. Hãy kiểm tra lại hoặc đăng ký tài khoản mới.');
    }

    if (account.status !== 'ACTIVE') {
      throw new ForbiddenException('Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.');
    }

    if (account.emailVerifiedAt === null) {
      throw new BadRequestException(['Tài khoản này chưa xác minh email. Hãy nhập mã xác minh ở trang đăng nhập, hoặc đăng ký lại bằng email này.']);
    }

    if (!account.passwordHash) {
      throw new BadRequestException(['Tài khoản này đăng nhập bằng Google và chưa có mật khẩu. Hãy dùng "Xác nhận qua Google" để đặt mật khẩu.']);
    }

    const code = await this.issueResetCode(account.id);

    // A slow or failing mail provider must not delay the response.
    void this.mailer.send(account.email, code, OTP_TTL_MINUTES);
  }

  /** Google already proved the caller owns this e-mail, so no mail is sent: the short-lived token is returned directly. */
  async googleResetPassword(dto: GoogleDto): Promise<{ token: string }> {
    const identity = await this.google.verify(dto.code, dto.codeVerifier, dto.nonce);
    const account = await this.prisma.account.findUnique({
      where: { email: identity.email },
      select: { id: true, status: true, googleSub: true, emailVerifiedAt: true },
    });

    if (!account) throw new NotFoundException('Email của tài khoản Google này chưa đăng ký TechMock AI.');
    if (account.status !== 'ACTIVE') throw new ForbiddenException('Tài khoản đang bị khóa.');
    if (account.googleSub && account.googleSub !== identity.sub) throw new ForbiddenException('Tài khoản Google không khớp với tài khoản đã liên kết.');

    // An unconfirmed registration cannot get a password through another door: it is finished by its code or by Google register.
    if (account.emailVerifiedAt === null) {
      throw new ForbiddenException({
        message: 'Email này đã đăng ký nhưng chưa xác minh. Hãy nhập mã xác minh đã gửi tới email, hoặc dùng "Đăng ký bằng Google" ở trang đăng ký.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    return { token: await this.issueResetToken(account.id) };
  }

  /** A random 6-digit code; a rare hash collision with an older row for the same account just draws another code. */
  private async issueResetCode(accountId: string): Promise<string> {
    for (let attempt = 0; ; attempt++) {
      const code = String(randomInt(1_000_000)).padStart(6, '0');

      try {
        await this.storeReset(accountId, hashOtp(accountId, code), OTP_TTL_MINUTES);

        return code;
      } catch (error) {
        const collision = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

        if (!collision || attempt >= 2) throw error;
      }
    }
  }

  private async issueResetToken(accountId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');

    await this.storeReset(accountId, hashToken(token), RESET_TTL_MINUTES);

    return token;
  }

  /** Invalidates earlier codes and links for the account and stores the hash of the new one. */
  private async storeReset(accountId: string, tokenHash: string, ttlMinutes: number): Promise<void> {
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      // Serialize issuance across API processes so two simultaneous requests cannot leave two valid secrets.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`password-reset:${accountId}`}))`;
      await tx.passwordReset.updateMany({ where: { accountId, usedAt: null }, data: { usedAt: now } });
      await tx.passwordReset.create({
        data: { accountId, tokenHash, expiresAt: new Date(now.getTime() + ttlMinutes * 60 * 1000) },
      });
    });
  }

  /** Set a new password from a one-time token (Google confirmation), then sign the account out everywhere. */
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    this.assertSamePassword(dto);

    const reset = await this.prisma.passwordReset.findUnique({
      where: { tokenHash: hashToken(dto.token) },
      include: { account: { select: { status: true } } },
    });

    await this.consumeReset(reset, dto.password, 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
  }

  /** Set a new password with the 6-digit code from the e-mail. */
  async resetPasswordWithCode(dto: ResetPasswordCodeDto): Promise<void> {
    this.assertSamePassword(dto);

    const account = await this.prisma.account.findUnique({
      where: { email: dto.email, status: 'ACTIVE' },
      select: { id: true },
    });
    const reset = account
      ? await this.prisma.passwordReset.findUnique({
          where: { tokenHash: hashOtp(account.id, dto.code) },
          include: { account: { select: { status: true } } },
        })
      : null;

    await this.consumeReset(reset, dto.password, 'Mã xác nhận không đúng hoặc đã hết hạn.');
  }

  private assertSamePassword(dto: { password: string; confirmPassword: string }): void {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException(['Mật khẩu xác nhận không khớp.']);
    }
  }

  private async consumeReset(
    reset: { id: string; accountId: string; usedAt: Date | null; expiresAt: Date; account: { status: string } } | null,
    password: string,
    message: string,
  ): Promise<void> {
    const invalid = new BadRequestException([message]);

    if (!reset || reset.usedAt !== null || reset.expiresAt <= new Date() || reset.account.status !== 'ACTIVE') {
      throw invalid;
    }

    const passwordHash = await hashPassword(password);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      // The conditional update makes the secret single-use even when two requests race.
      const claimed = await tx.passwordReset.updateMany({
        where: { id: reset.id, usedAt: null, expiresAt: { gt: now }, account: { status: 'ACTIVE' } },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        throw invalid;
      }

      await tx.account.update({ where: { id: reset.accountId }, data: { passwordHash } });
      await tx.authSession.updateMany({
        where: { accountId: reset.accountId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
  }
}
