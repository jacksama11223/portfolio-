import nodemailer from 'nodemailer';

export const DEFAULT_RECIPIENT_EMAIL = 'jacktayden@gmail.com';
const VALID_CHANNELS = new Set(['email', 'zalo', 'telegram']);
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const ALLOWED_APPS_SCRIPT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateStore = new Map<string, RateEntry>();

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim().replace(/^["']|["']$/g, '');
  return trimmed.length === 0 || trimmed.startsWith('MY_');
}

function cleanEnvValue(val: string | undefined): string {
  return (val || '').trim().replace(/^["']|["']$/g, '');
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

export function getValidatedAppsScriptUrl(): string | null {
  if (isPlaceholder(process.env.APPS_SCRIPT_WEBHOOK_URL)) return null;
  const raw = cleanEnvValue(process.env.APPS_SCRIPT_WEBHOOK_URL);
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_APPS_SCRIPT_HOSTS.has(parsed.hostname)) return null;
    if (!parsed.pathname.startsWith('/macros/')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isAppsScriptConfigured(): boolean {
  return Boolean(getValidatedAppsScriptUrl());
}

export function isSmtpUserValid(): boolean {
  if (isPlaceholder(process.env.GMAIL_USER)) return false;
  return EMAIL_PATTERN.test(stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER)));
}

export function isSmtpPasswordValid(): boolean {
  if (isPlaceholder(process.env.GMAIL_APP_PASSWORD)) return false;
  const pass = cleanEnvValue(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');
  return pass.length >= 12 && !pass.includes('@');
}

export function isNotifyEmailValid(): boolean {
  if (isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)) return true;
  const email = stripHeaderBreaks(cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL));
  return EMAIL_PATTERN.test(email);
}

export function isSmtpConfigured(): boolean {
  return (
    !isPlaceholder(process.env.GMAIL_USER) &&
    !isPlaceholder(process.env.GMAIL_APP_PASSWORD)
  );
}

export function getActiveMailChannel(): 'apps_script' | 'smtp' | 'none' {
  if (isAppsScriptConfigured()) return 'apps_script';
  if (isSmtpConfigured()) return 'smtp';
  return 'none';
}

export function getNotifyRecipient(): string {
  if (!isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)) {
    const candidate = stripHeaderBreaks(cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL));
    if (EMAIL_PATTERN.test(candidate)) return candidate;
  }
  if (!isPlaceholder(process.env.GMAIL_USER)) {
    const user = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
    if (EMAIL_PATTERN.test(user)) return user;
  }
  return DEFAULT_RECIPIENT_EMAIL;
}

export function checkRateLimit(ip: string): boolean {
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
}

export interface InquiryNotifyResult {
  statusCode: number;
  payload: {
    ok: boolean;
    emailStatus:
      | 'sent'
      | 'config_required'
      | 'smtp_error'
      | 'apps_script_error'
      | 'rate_limited'
      | 'invalid_payload'
      | 'validation_error'
      | 'invalid_url';
    channel?: 'apps_script' | 'smtp';
    targetEmail?: string;
    messageId?: string;
    reason?:
      | 'auth_failed'
      | 'connection_failed'
      | 'apps_script_access_denied'
      | 'unknown';
    message?: string;
  };
}

export async function processInquiryNotify(
  rawBody: unknown,
  clientIp: string
): Promise<InquiryNotifyResult> {
  if (!checkRateLimit(clientIp)) {
    return {
      statusCode: 429,
      payload: {
        ok: false,
        emailStatus: 'rate_limited',
        message: 'Too many requests. Please wait a few minutes before sending another inquiry.',
      },
    };
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return {
      statusCode: 400,
      payload: {
        ok: false,
        emailStatus: 'invalid_payload',
        message: 'Invalid JSON body.',
      },
    };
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
    return {
      statusCode: 400,
      payload: {
        ok: false,
        emailStatus: 'validation_error',
        message: 'Missing or invalid inquiry fields.',
      },
    };
  }

  if (parsedUrl === null) {
    return {
      statusCode: 400,
      payload: {
        ok: false,
        emailStatus: 'invalid_url',
        message: 'Reference URL must start with http:// or https://.',
      },
    };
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

  // Channel 1 (Preferred on Vercel): Google Apps Script Web App over HTTPS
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
        return {
          statusCode: 502,
          payload: {
            ok: false,
            emailStatus: 'apps_script_error',
            channel: 'apps_script',
            targetEmail: recipient,
            reason: 'apps_script_access_denied',
            message: 'Apps Script Web App requires "Who has access: Anyone" deployment setting.',
          },
        };
      }

      if (!hookRes.ok) {
        throw new Error(`Apps Script HTTP ${hookRes.status}`);
      }

      if (contentType.includes('application/json')) {
        const data = (await hookRes.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
        if (data && data.ok === false) {
          throw new Error(data.error || 'Apps Script returned ok=false');
        }
      }

      return {
        statusCode: 200,
        payload: {
          ok: true,
          emailStatus: 'sent',
          channel: 'apps_script',
          targetEmail: recipient,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Apps Script request failed';
      console.error('[Apps Script Webhook Error]', msg);
      if (!isSmtpConfigured()) {
        return {
          statusCode: 502,
          payload: {
            ok: false,
            emailStatus: 'apps_script_error',
            channel: 'apps_script',
            targetEmail: recipient,
            reason: 'connection_failed',
            message: 'Google Apps Script webhook delivery failed.',
          },
        };
      }
      // Fall through to SMTP only if SMTP credentials are also configured
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Channel 2 (Fallback / GCP-native): Gmail SMTP SSL 465
  if (!isSmtpConfigured()) {
    return {
      statusCode: 202,
      payload: {
        ok: true,
        emailStatus: 'config_required',
        targetEmail: recipient,
        message:
          'Inquiry saved to Firestore; configure APPS_SCRIPT_WEBHOOK_URL (recommended for Vercel) or Gmail SMTP credentials on server.',
      },
    };
  }

  const gmailUser = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
  const gmailPass = cleanEnvValue(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');

  if (!EMAIL_PATTERN.test(gmailUser) || gmailPass.includes('@') || gmailPass.length < 12) {
    return {
      statusCode: 502,
      payload: {
        ok: false,
        emailStatus: 'smtp_error',
        channel: 'smtp',
        targetEmail: recipient,
        reason: 'auth_failed',
        message:
          'GMAIL_USER must be a Gmail address and GMAIL_APP_PASSWORD must be a 16-char App Password (verify env vars are not swapped).',
      },
    };
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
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
    return {
      statusCode: 200,
      payload: {
        ok: true,
        emailStatus: 'sent',
        channel: 'smtp',
        messageId: info.messageId,
        targetEmail: recipient,
      },
    };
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

    console.error('[Gmail SMTP Error]', errCode || 'UNKNOWN', rawMsg);
    return {
      statusCode: 502,
      payload: {
        ok: false,
        emailStatus: 'smtp_error',
        channel: 'smtp',
        targetEmail: recipient,
        reason: isAuthError ? 'auth_failed' : isConnError ? 'connection_failed' : 'unknown',
        message: isAuthError
          ? 'Gmail SMTP authentication failed (often blocked on cloud IPs—use APPS_SCRIPT_WEBHOOK_URL on Vercel).'
          : 'Inquiry saved to Firestore, but Gmail SMTP delivery failed.',
      },
    };
  }
}
