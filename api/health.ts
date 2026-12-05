import type { IncomingMessage, ServerResponse } from 'node:http';

const DEFAULT_RECIPIENT_EMAIL = 'jacktayden@gmail.com';
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const ALLOWED_HOSTS = new Set(['script.google.com', 'script.googleusercontent.com']);

function cleanEnvValue(val: string | undefined): string {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function isPlaceholder(val: string | undefined): boolean {
  const cleaned = cleanEnvValue(val);
  return cleaned.length === 0 || cleaned.startsWith('MY_');
}

function hasValidAppsScript(): boolean {
  if (isPlaceholder(process.env.APPS_SCRIPT_WEBHOOK_URL)) return false;
  try {
    const parsed = new URL(cleanEnvValue(process.env.APPS_SCRIPT_WEBHOOK_URL));
    return (
      parsed.protocol === 'https:' &&
      ALLOWED_HOSTS.has(parsed.hostname) &&
      parsed.pathname.startsWith('/macros/')
    );
  } catch {
    return false;
  }
}

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const appsScriptConfigured = hasValidAppsScript();
  const rawUser = cleanEnvValue(process.env.GMAIL_USER);
  const rawPass = cleanEnvValue(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');
  const rawNotify = cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL);

  const smtpConfigured =
    !isPlaceholder(process.env.GMAIL_USER) && !isPlaceholder(process.env.GMAIL_APP_PASSWORD);
  const smtpUserValid = !isPlaceholder(process.env.GMAIL_USER) && EMAIL_PATTERN.test(rawUser);
  const smtpPasswordValid =
    !isPlaceholder(process.env.GMAIL_APP_PASSWORD) &&
    rawPass.length >= 12 &&
    !rawPass.includes('@');
  const notifyEmailValid =
    isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL) || EMAIL_PATTERN.test(rawNotify);

  const activeChannel = appsScriptConfigured ? 'apps_script' : smtpConfigured ? 'smtp' : 'none';

  let targetEmail = DEFAULT_RECIPIENT_EMAIL;
  if (!isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL) && EMAIL_PATTERN.test(rawNotify)) {
    targetEmail = rawNotify;
  } else if (smtpUserValid) {
    targetEmail = rawUser;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      ok: true,
      platform: 'vercel',
      activeChannel,
      appsScriptConfigured,
      smtpConfigured,
      smtpUserValid,
      smtpPasswordValid,
      notifyEmailValid,
      targetEmail,
    })
  );
}
