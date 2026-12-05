import nodemailer from 'nodemailer';

export const DEFAULT_RECIPIENT_EMAIL = 'jacktayden@gmail.com';
const VALID_CHANNELS = new Set(['email', 'zalo', 'telegram']);
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;

/** @type {Map<string, { count: number; resetAt: number }>} */
const rateStore = new Map();

function cleanEnvValue(val) {
  return String(val || '').trim().replace(/^["']|["']$/g, '');
}

function isPlaceholder(val) {
  const trimmed = cleanEnvValue(val);
  return trimmed.length === 0 || trimmed.startsWith('MY_');
}

function escapeHtml(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderBreaks(input) {
  return String(input).replace(/[\r\n]+/g, ' ').trim();
}

function parseOptionalHttpUrl(raw) {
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

export function isSmtpConfigured() {
  return (
    !isPlaceholder(process.env.GMAIL_USER) &&
    !isPlaceholder(process.env.GMAIL_APP_PASSWORD)
  );
}

export function getNotifyRecipient() {
  if (!isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)) {
    return stripHeaderBreaks(cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL));
  }
  if (!isPlaceholder(process.env.GMAIL_USER)) {
    const user = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
    if (EMAIL_PATTERN.test(user)) return user;
  }
  return DEFAULT_RECIPIENT_EMAIL;
}

export function checkRateLimit(ip) {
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

async function sendWithPortFallback(gmailUser, gmailPass, mailOptions) {
  const configs = [
    { host: 'smtp.gmail.com', port: 465, secure: true },
    { host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true },
  ];

  let lastError = null;
  for (const cfg of configs) {
    const transporter = nodemailer.createTransport({
      ...cfg,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });
    try {
      return await transporter.sendMail(mailOptions);
    } catch (err) {
      lastError = err;
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      const msg = err instanceof Error ? err.message : '';
      const isAuth =
        code === 'EAUTH' ||
        msg.includes('535') ||
        msg.toLowerCase().includes('username and password not accepted') ||
        msg.toLowerCase().includes('invalid login');
      if (isAuth) {
        throw err;
      }
    }
  }
  throw lastError;
}

export async function processInquiryNotify(rawBody, clientIp) {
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

  const body = rawBody;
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

  if (!isSmtpConfigured()) {
    return {
      statusCode: 202,
      payload: {
        ok: true,
        emailStatus: 'config_required',
        targetEmail: recipient,
        message:
          'Inquiry saved to Firestore; configure GMAIL_USER and GMAIL_APP_PASSWORD on server to send Gmail alerts.',
      },
    };
  }

  let gmailUser = stripHeaderBreaks(cleanEnvValue(process.env.GMAIL_USER));
  if (gmailUser && !gmailUser.includes('@')) {
    gmailUser = `${gmailUser}@gmail.com`;
  }
  const gmailPass = cleanEnvValue(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');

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
    const info = await sendWithPortFallback(gmailUser, gmailPass, {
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
        messageId: info.messageId,
        targetEmail: recipient,
      },
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'SMTP delivery failed';
    const errCode =
      typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
    const responseCode =
      typeof err === 'object' && err !== null && 'responseCode' in err
        ? String(err.responseCode)
        : '';
    const isAuthError =
      errCode === 'EAUTH' ||
      responseCode === '535' ||
      rawMsg.includes('535') ||
      rawMsg.toLowerCase().includes('username and password not accepted') ||
      rawMsg.toLowerCase().includes('invalid login');
    const isConnError =
      errCode === 'ETIMEDOUT' ||
      errCode === 'ECONNREFUSED' ||
      errCode === 'ESOCKET' ||
      errCode === 'ENOTFOUND';

    const detailCode = [errCode, responseCode].filter(Boolean).join(' ') || 'SMTP_ERR';
    console.error('[Gmail SMTP Error]', detailCode, rawMsg);

    return {
      statusCode: 502,
      payload: {
        ok: false,
        emailStatus: 'smtp_error',
        targetEmail: recipient,
        reason: isAuthError ? 'auth_failed' : isConnError ? 'connection_failed' : 'unknown',
        detailCode,
        message: isAuthError
          ? 'Gmail SMTP authentication failed. Check GMAIL_USER and 16-char Gmail App Password.'
          : 'Inquiry saved to Firestore, but Gmail SMTP delivery failed.',
      },
    };
  }
}
