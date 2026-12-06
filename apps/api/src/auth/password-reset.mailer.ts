import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

const MAILPIT_SEND_URL = 'http://127.0.0.1:8025/api/v1/send';
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

type SmtpMailer = { transport: Transporter; from: { name: string; address: string } };

function localMailAuthorization(config: ConfigService): string | undefined {
  const file = config.get<string>('MAILPIT_ENV_FILE');
  const web = config.get<string>('FRONTEND_URL');
  if (config.get<string>('NODE_ENV') !== 'development' || !file || !web || !URL.canParse(web)) return;
  if (!LOOPBACK_HOSTS.includes(new URL(web).hostname)) return;

  try {
    const password = parseEnv(readFileSync(file, 'utf8'))['MAILPIT_SEND_PASSWORD'];
    if (password && /^[A-Za-z0-9_-]{32,}$/.test(password)) {
      return `Basic ${Buffer.from(`techmock-api:${password}`).toString('base64')}`;
    }
  } catch {
    // Missing or unreadable file means the local transport has not been set up.
  }
}

/**
 * SMTP is used when SMTP_HOST, SMTP_USER and SMTP_PASSWORD are set (for Gmail: smtp.gmail.com, 465,
 * the Gmail address and an App Password). TLS is mandatory except for a loopback host outside production,
 * which lets a local test server stand in.
 */
function smtpTransport(config: ConfigService): SmtpMailer | undefined {
  const host = config.get<string>('SMTP_HOST')?.trim();
  const user = config.get<string>('SMTP_USER')?.trim();
  const password = config.get<string>('SMTP_PASSWORD')?.replace(/\s/g, '');
  if (!host || !user || !password) return;

  const port = Number(config.get<string>('SMTP_PORT') || 465);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return;
  const plainLocal = config.get<string>('NODE_ENV') !== 'production' && LOOPBACK_HOSTS.includes(host) && port !== 465;

  return {
    transport: createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && !plainLocal,
      ignoreTLS: plainLocal,
      auth: { user, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    }),
    from: { name: 'TechMock AI', address: user },
  };
}

/** Only the mail provider receives the code. Never log recipients, message bodies or provider error text. */
@Injectable()
export class PasswordResetMailer {
  private readonly logger = new Logger(PasswordResetMailer.name);
  private readonly apiKey: string | undefined;
  private readonly from: string | undefined;
  private readonly localAuthorization: string | undefined;
  private readonly smtp: SmtpMailer | undefined;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('RESEND_API_KEY')?.trim();
    this.from = config.get<string>('MAIL_FROM')?.trim();
    this.localAuthorization = localMailAuthorization(config);
    this.smtp = smtpTransport(config);
  }

  availableFor(email: string): boolean {
    return email.toLowerCase().endsWith('.local')
      ? Boolean(this.localAuthorization)
      : Boolean(this.smtp || (this.apiKey && this.from));
  }

  /** `purpose` only changes the wording: RESET for a forgotten password, VERIFY to confirm a new account's e-mail. */
  async send(to: string, code: string, validMinutes: number, purpose: 'RESET' | 'VERIFY' = 'RESET'): Promise<void> {
    const subject = purpose === 'VERIFY' ? 'Mã xác minh email TechMock AI' : 'Mã xác nhận đặt lại mật khẩu TechMock AI';
    const text = purpose === 'VERIFY'
      ? `Cảm ơn bạn đã đăng ký TechMock AI.\n\nMã xác minh email của bạn: ${code}\n\nNhập mã này vào trang xác minh trong ${validMinutes} phút để kích hoạt tài khoản. Không chia sẻ mã với bất kỳ ai.\n\nNếu không phải bạn đăng ký, hãy bỏ qua email này; tài khoản chưa xác minh sẽ không đăng nhập được.`
      : `Bạn vừa yêu cầu đặt lại mật khẩu TechMock AI.\n\nMã xác nhận của bạn: ${code}\n\nNhập mã này vào trang đặt lại mật khẩu trong ${validMinutes} phút. Không chia sẻ mã với bất kỳ ai, kể cả người tự xưng là nhân viên TechMock AI.\n\nNếu không phải bạn yêu cầu, hãy bỏ qua email này; mật khẩu hiện tại vẫn an toàn.`;
    const local = to.toLowerCase().endsWith('.local');

    if (!local && this.smtp) {
      try {
        await this.smtp.transport.sendMail({ from: this.smtp.from, to, subject, text });
      } catch {
        this.logger.error('Gửi email mã xác nhận qua SMTP thất bại.');
      }
      return;
    }

    const authorization = local ? this.localAuthorization : this.apiKey && this.from ? `Bearer ${this.apiKey}` : undefined;
    if (!authorization) return;
    try {
      const response = await fetch(local ? MAILPIT_SEND_URL : 'https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: authorization,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(local
          ? { From: { Email: 'no-reply@techmock.local' }, To: [{ Email: to }], Subject: subject, Text: text }
          : { from: this.from, to: [to], subject, text }),
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        this.logger.error(`Gửi email đặt lại mật khẩu thất bại: HTTP ${response.status}`);
      }
    } catch {
      this.logger.error('Không thể kết nối dịch vụ gửi email đặt lại mật khẩu.');
    }
  }
}
