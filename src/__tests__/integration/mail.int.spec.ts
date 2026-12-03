import { Test } from '@nestjs/testing';
import { MailerModule, MailerService } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';
import { join } from 'path';

// MailService is mocked globally in tests/setupBackend.ts; use the real one here
jest.unmock('../../mail/mail.service');
const { MailService } = jest.requireActual('../../mail/mail.service');

/**
 * Renders the real Handlebars templates through the mailer stack
 * (with nodemailer's JSON transport instead of SMTP), so upgrades of
 * @nestjs-modules/mailer / nodemailer / handlebars are covered end to end.
 */
describe('Mail templates (integration)', () => {
  let mailer: MailerService;
  let service: InstanceType<typeof MailService>;
  let sendSpy: jest.SpyInstance;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [
        MailerModule.forRoot({
          transport: { jsonTransport: true },
          defaults: { from: 'Hivecards <noreply@hivecards.local>' },
          template: {
            dir: join(process.cwd(), 'src', 'mail', 'templates'),
            adapter: new HandlebarsAdapter(),
            options: { strict: true },
          },
        }),
      ],
      providers: [MailService],
    }).compile();
    mailer = mod.get(MailerService);
    service = mod.get(MailService);
    sendSpy = jest.spyOn(mailer, 'sendMail');
  });

  async function lastMessage() {
    const info: any = await sendSpy.mock.results[sendSpy.mock.results.length - 1].value;
    return JSON.parse(info.message);
  }

  it('renders the verification email', async () => {
    await service.sendVerificationEmail('user@example.com', 'verify-token', 'Anna');
    const msg = await lastMessage();
    expect(msg.subject).toBe('Hivecards – E-Mail-Adresse bestätigen');
    expect(msg.from).toEqual({ address: 'noreply@hivecards.local', name: 'Hivecards' });
    expect(msg.to).toEqual([{ address: 'user@example.com', name: '' }]);
    expect(msg.html).toContain('/api/v1/auth/verify-email?token=verify-token');
    expect(msg.html).toContain('Anna');
    expect(msg.text).toContain('Anna');
  });

  it('renders the password reset email without a username', async () => {
    await service.sendPasswordResetEmail('user@example.com', 'reset-token');
    const msg = await lastMessage();
    expect(msg.subject).toBe('Hivecards – Passwort zurücksetzen');
    expect(msg.html).toContain('/reset-password?token=reset-token');
  });
});
