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
  const smtpConfigured =
    !isPlaceholder(process.env.GMAIL_USER) && !isPlaceholder(process.env.GMAIL_APP_PASSWORD);
  const activeChannel = appsScriptConfigured ? 'apps_script' : smtpConfigured ? 'smtp' : 'none';

  let targetEmail = DEFAULT_RECIPIENT_EMAIL;
  if (!isPlaceholder(process.env.INQUIRY_NOTIFY_EMAIL)) {
    targetEmail = cleanEnvValue(process.env.INQUIRY_NOTIFY_EMAIL);
  } else if (!isPlaceholder(process.env.GMAIL_USER)) {
    const u = cleanEnvValue(process.env.GMAIL_USER);
    if (EMAIL_PATTERN.test(u)) targetEmail = u;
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
      targetEmail,
    })
  );
}
