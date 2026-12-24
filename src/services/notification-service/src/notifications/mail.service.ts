import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAILPIT_SMTP_HOST ?? 'localhost',
      port: Number(process.env.MAILPIT_SMTP_PORT ?? 1025),
      secure: false,
      ignoreTLS: true,
      connectionTimeout: 2000,
      greetingTimeout: 2000,
      socketTimeout: 5000,
    });
  }

  async send(to: string, subject: string, body: string): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: process.env.MAIL_FROM ?? 'LibTrack <no-reply@libtrack.test>',
        to,
        subject,
        text: body,
      });
      return true;
    } catch (error) {
      this.logger.warn(
        `Mock email delivery to ${to} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }
}
