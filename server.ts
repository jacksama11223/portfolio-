import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const DEFAULT_RECIPIENT_EMAIL = 'jacktayden@gmail.com';
const VALID_CHANNELS = new Set(['email', 'zalo', 'telegram']);
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;

interface RateEntry {
  count: number;
  resetAt: number;
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return trimmed.length === 0 || trimmed.startsWith('MY_');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderBreaks(input: string): string {
  return input.replace(/[\r\n]+/g, ' ').trim();
}

function parseOptionalHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isSmtpConfigured(): boolean {
  return !isPlaceholder(process.env.GMAIL_USER) && !isPlaceholder(process.env.GMAIL_APP_PASSWORD);
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const rateStore = new Map<string, RateEntry>();

  const checkRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const existing = rateStore.get(ip);
    if (!existing || existing.resetAt <= now) {
      rateStore.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return true;
    }
    if (existing.count >= RATE_MAX_REQUESTS) {
      return false;
    }
    existing.count += 1;
    return true;
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    const recipient = !isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)
      ? stripHeaderBreaks(process.env.INQUIRY_NOTIFY_EMAIL!)
      : DEFAULT_RECIPIENT_EMAIL;
    res.json({
      ok: true,
      smtpConfigured: isSmtpConfigured(),
      targetEmail: recipient,
    });
  });

  app.post('/api/inquiries/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        emailStatus: 'rate_limited',
        message: 'Too many requests. Please wait a few minutes before sending another inquiry.',
      });
      return;
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ ok: false, emailStatus: 'invalid_payload', message: 'Invalid JSON body.' });
      return;
    }

    const clientName =
      typeof body.clientName === 'string' ? stripHeaderBreaks(body.clientName).slice(0, 120) : '';
    const contactChannel =
      typeof body.contactChannel === 'string' ? body.contactChannel.trim().toLowerCase() : '';
    const contactValue =
      typeof body.contactValue === 'string' ? stripHeaderBreaks(body.contactValue).slice(0, 160) : '';
    const budgetTier =
      typeof body.budgetTier === 'string' ? stripHeaderBreaks(body.budgetTier).slice(0, 80) : '';
    const preferredCallSlot =
      typeof body.preferredCallSlot === 'string'
        ? stripHeaderBreaks(body.preferredCallSlot).slice(0, 100)
        : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : '';
    const locale = body.locale === 'en' ? 'en' : 'vi';
    const hasMockupAttachment = Boolean(body.hasMockupAttachment);
    const parsedUrl = parseOptionalHttpUrl(body.referenceUrl);

    if (clientName.length < 2 || !VALID_CHANNELS.has(contactChannel) || contactValue.length < 3 || notes.length < 3) {
      res.status(400).json({
        ok: false,
        emailStatus: 'validation_error',
        message: 'Missing or invalid inquiry fields.',
      });
      return;
    }

    if (parsedUrl === null) {
      res.status(400).json({
        ok: false,
        emailStatus: 'invalid_url',
        message: 'Reference URL must start with http:// or https://.',
      });
      return;
    }

    const recipient = !isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)
      ? stripHeaderBreaks(process.env.INQUIRY_NOTIFY_EMAIL!)
      : DEFAULT_RECIPIENT_EMAIL;

    if (!isSmtpConfigured()) {
      res.status(202).json({
        ok: true,
        emailStatus: 'config_required',
        targetEmail: recipient,
        message: 'Inquiry saved to Firestore; configure GMAIL_USER and GMAIL_APP_PASSWORD on server to send Gmail alerts.',
      });
      return;
    }

    const gmailUser = stripHeaderBreaks(process.env.GMAIL_USER!);
    const gmailPass = process.env.GMAIL_APP_PASSWORD!.trim();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const subject = `[JackDEV] Yêu cầu dự án mới từ ${clientName}`;
    const safeName = escapeHtml(clientName);
    const safeChannel = escapeHtml(contactChannel.toUpperCase());
    const safeContact = escapeHtml(contactValue);
    const safeBudget = escapeHtml(budgetTier || 'Not specified');
    const safeSlot = escapeHtml(preferredCallSlot || 'Flexible');
    const safeUrl = escapeHtml(parsedUrl || 'None');
    const safeNotes = escapeHtml(notes).replace(/\r?\n/g, '<br />');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0A2540; max-width: 640px; margin: 0 auto; border: 1px solid #CFE8F9; border-radius: 14px; overflow: hidden;">
        <div style="background: #0284C7; color: #FFFFFF; padding: 20px 24px;">
          <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.9;">JackDEV Studio Lead</div>
          <h2 style="margin: 6px 0 0; font-size: 20px;">Yêu cầu báo giá / hợp tác mới</h2>
        </div>
        <div style="padding: 24px; background: #F4FAFF;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; color: #335470; width: 150px;">Khách hàng</td><td style="padding: 8px 0; font-weight: 700;">${safeName}</td></tr>
            <tr><td style="padding: 8px 0; color: #335470;">Kênh liên hệ</td><td style="padding: 8px 0; font-weight: 600; color: #0284C7;">${safeChannel}: ${safeContact}</td></tr>
            <tr><td style="padding: 8px 0; color: #335470;">Ngân sách dự kiến</td><td style="padding: 8px 0;">${safeBudget}</td></tr>
            <tr><td style="padding: 8px 0; color: #335470;">Lịch gọi mong muốn</td><td style="padding: 8px 0;">${safeSlot}</td></tr>
            <tr><td style="padding: 8px 0; color: #335470;">Link tham chiếu</td><td style="padding: 8px 0;">${
              parsedUrl
                ? `<a href="${safeUrl}" style="color: #0284C7;">${safeUrl}</a>`
                : 'Không đính kèm'
            }</td></tr>
            <tr><td style="padding: 8px 0; color: #335470;">Bản mẫu Lab</td><td style="padding: 8px 0;">${
              hasMockupAttachment ? 'Có đính kèm ảnh trong Admin Firestore' : 'Không'
            }</td></tr>
          </table>
          <div style="margin-top: 16px; padding: 14px 16px; background: #FFFFFF; border: 1px solid #CFE8F9; border-radius: 10px;">
            <div style="font-size: 12px; color: #335470; margin-bottom: 6px; font-weight: 600;">Ghi chú dự án (${locale.toUpperCase()}):</div>
            <div style="font-size: 14px; line-height: 1.6; color: #0A2540;">${safeNotes}</div>
          </div>
        </div>
      </div>
    `;

    const textBody = [
      `JackDEV Studio - New Client Inquiry`,
      `Client: ${clientName}`,
      `Contact (${contactChannel.toUpperCase()}): ${contactValue}`,
      `Budget: ${budgetTier || 'Not specified'}`,
      `Call Slot: ${preferredCallSlot || 'Flexible'}`,
      `Reference URL: ${parsedUrl || 'None'}`,
      `Mockup Attached in Admin: ${hasMockupAttachment ? 'Yes' : 'No'}`,
      `Notes:\n${notes}`,
    ].join('\n');

    const replyTo =
      contactChannel === 'email' && EMAIL_PATTERN.test(contactValue) ? contactValue : undefined;

    try {
      const info = await transporter.sendMail({
        from: `"JackDEV Studio" <${gmailUser}>`,
        to: recipient,
        replyTo,
        subject,
        text: textBody,
        html: htmlBody,
      });
      res.json({
        ok: true,
        emailStatus: 'sent',
        messageId: info.messageId,
        targetEmail: recipient,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'SMTP delivery failed';
      console.error('[Gmail SMTP Error]', errMsg);
      res.status(502).json({
        ok: false,
        emailStatus: 'smtp_error',
        targetEmail: recipient,
        message: 'Inquiry saved to Firestore, but Gmail SMTP delivery failed. Verify Gmail App Password.',
      });
    }
  });

  return app;
}

export async function startServer() {
  const app = createApiApp();
  const port = Number(process.env.PORT || 3000);
  const __dirname = path.dirname(fileURLToPath(import.meta.url));

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: __dirname,
      appType: 'spa',
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app.listen(port, '0.0.0.0', () => {
    console.log(`JackDEV server running on http://0.0.0.0:${port}`);
  });
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
