import type { IncomingMessage, ServerResponse } from 'node:http';
import nodemailer from 'nodemailer';

const DEFAULT_RECIPIENT_EMAIL = 'jacktayden@gmail.com';
const VALID_CHANNELS = new Set(['email', 'zalo', 'telegram']);
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const ALLOWED_APPS_SCRIPT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 60;

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateStore = new Map<string, RateEntry>();

type VercelRequestLike = IncomingMessage & {
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
};

function cleanEnvValue(val: string | undefined): string {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function isPlaceholder(val: string | undefined): boolean {
  const cleaned = cleanEnvValue(val);
  return cleaned.length === 0 || cleaned.startsWith('MY_');
}

function stripHeaderBreaks(input: string): string {
  return input.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseOptionalHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function getValidatedAppsScriptUrl(): string | null {
  if (isPlaceholder(process.env.APPS_SCRIPT_WEBHOOK_URL)) return null;
  try {
    const parsed = new URL(cleanEnvValue(process.env.APPS_SCRIPT_WEBHOOK_URL));
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_APPS_SCRIPT_HOSTS.has(parsed.hostname)) return null;
    if (!parsed.pathname.startsWith('/macros/')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function isSmtpConfigured(): boolean {
  return (
    !isPlaceholder(process.env.GMAIL_USER) && !isPlaceholder(process.env.GMAIL_APP_PASSWORD)
  );
}

function getNotifyRecipient(): string {
  if (!isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)) {
    const candidate = stripHeaderBreaks(cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL));
    if (EMAIL_PATTERN.test(candidate)) return candidate;
  }
  if (!isPlaceholder(process.env.GMAIL_USER)) {
    const u = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
    if (EMAIL_PATTERN.test(u)) return u;
  }
  return DEFAULT_RECIPIENT_EMAIL;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = rateStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateStore.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_MAX_REQUESTS) return false;
  existing.count += 1;
  return true;
}

async function readJsonBody(req: VercelRequestLike): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= 65536) chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: VercelRequestLike, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: 'Method Not Allowed' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || 'unknown';

  if (!checkRateLimit(clientIp)) {
    sendJson(res, 429, {
      ok: false,
      emailStatus: 'rate_limited',
      message: 'Too many requests. Please wait a few minutes.',
    });
    return;
  }

  const rawBody = await readJsonBody(req);
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    sendJson(res, 400, { ok: false, emailStatus: 'invalid_payload', message: 'Invalid JSON body.' });
    return;
  }

  const body = rawBody as Record<string, unknown>;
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

  if (
    clientName.length < 2 ||
    !VALID_CHANNELS.has(contactChannel) ||
    contactValue.length < 3 ||
    notes.length < 3
  ) {
    sendJson(res, 400, { ok: false, emailStatus: 'validation_error', message: 'Missing or invalid inquiry fields.' });
    return;
  }

  if (parsedUrl === null) {
    sendJson(res, 400, { ok: false, emailStatus: 'invalid_url', message: 'Reference URL must start with http:// or https://.' });
    return;
  }

  const recipient = getNotifyRecipient();
  const appsScriptUrl = getValidatedAppsScriptUrl();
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

  if (appsScriptUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const hookRes = await fetch(appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetEmail: recipient,
          replyTo: replyTo || '',
          subject,
          htmlBody,
          textBody,
          clientName,
          contactChannel,
          contactValue,
          budgetTier,
          preferredCallSlot,
          referenceUrl: parsedUrl,
          hasMockupAttachment,
          notes,
          locale,
        }),
        signal: controller.signal,
      });

      const finalUrl = hookRes.url || '';
      const contentType = hookRes.headers.get('content-type') || '';
      if (finalUrl.includes('accounts.google.com') || hookRes.status === 401 || hookRes.status === 403) {
        sendJson(res, 502, {
          ok: false,
          emailStatus: 'apps_script_error',
          channel: 'apps_script',
          targetEmail: recipient,
          reason: 'apps_script_access_denied',
          message: 'Apps Script Web App requires "Who has access: Anyone".',
        });
        return;
      }

      if (!hookRes.ok) {
        throw new Error(`Apps Script HTTP ${hookRes.status}`);
      }
      if (contentType.includes('application/json')) {
        const data = (await hookRes.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
        if (data && data.ok === false) throw new Error(data.error || 'Apps Script failed');
      }

      sendJson(res, 200, {
        ok: true,
        emailStatus: 'sent',
        channel: 'apps_script',
        targetEmail: recipient,
      });
      return;
    } catch (err) {
      console.error('[Vercel Apps Script Error]', err instanceof Error ? err.message : err);
      if (!isSmtpConfigured()) {
        sendJson(res, 502, {
          ok: false,
          emailStatus: 'apps_script_error',
          channel: 'apps_script',
          targetEmail: recipient,
          reason: 'connection_failed',
          message: 'Google Apps Script webhook delivery failed.',
        });
        return;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (!isSmtpConfigured()) {
    sendJson(res, 202, {
      ok: true,
      emailStatus: 'config_required',
      targetEmail: recipient,
      message: 'Configure APPS_SCRIPT_WEBHOOK_URL or Gmail SMTP on Vercel.',
    });
    return;
  }

  const gmailUser = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
  const gmailPass = cleanEnvValue(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');

  if (!EMAIL_PATTERN.test(gmailUser) || gmailPass.includes('@') || gmailPass.length < 12) {
    sendJson(res, 502, {
      ok: false,
      emailStatus: 'smtp_error',
      channel: 'smtp',
      targetEmail: recipient,
      reason: 'auth_failed',
      message:
        'GMAIL_USER must be a Gmail address and GMAIL_APP_PASSWORD must be a 16-char App Password (verify env vars are not swapped).',
    });
    return;
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: gmailPass },
  });

  try {
    const info = await transporter.sendMail({
      from: `"JackDEV Studio" <${gmailUser}>`,
      to: recipient,
      replyTo,
      subject,
      text: textBody,
      html: htmlBody,
    });
    sendJson(res, 200, {
      ok: true,
      emailStatus: 'sent',
      channel: 'smtp',
      messageId: info.messageId,
      targetEmail: recipient,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'SMTP delivery failed';
    const errCode =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    const isAuthError =
      errCode === 'EAUTH' ||
      rawMsg.includes('535') ||
      rawMsg.toLowerCase().includes('username and password not accepted') ||
      rawMsg.toLowerCase().includes('invalid login');
    const isConnError =
      errCode === 'ETIMEDOUT' || errCode === 'ECONNREFUSED' || errCode === 'ESOCKET';
    console.error('[Vercel SMTP Error]', errCode || 'UNKNOWN', rawMsg);
    sendJson(res, 502, {
      ok: false,
      emailStatus: 'smtp_error',
      channel: 'smtp',
      targetEmail: recipient,
      reason: isAuthError ? 'auth_failed' : isConnError ? 'connection_failed' : 'unknown',
      message: 'Gmail SMTP rejected Vercel cloud IP or credentials; use APPS_SCRIPT_WEBHOOK_URL instead.',
    });
  }
}
