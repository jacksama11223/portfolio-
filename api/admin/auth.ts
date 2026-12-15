import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{2,64}$/;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 15;

interface RateBucket {
  count: number;
  resetAt: number;
}

interface ClaimedAdminRecord {
  username: string;
  salt: string;
  passwordHash: string;
}

type VercelRequestLike = IncomingMessage & {
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
};

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');
const failedAttemptBuckets = new Map<string, RateBucket>();
let claimedAdmin: ClaimedAdminRecord | null = null;

function cleanEnvValue(val: string | undefined): string {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function getSessionSecret(): string {
  const configured = cleanEnvValue(process.env.ADMIN_SESSION_SECRET);
  return configured.length >= 16 ? configured : runtimeFallbackSecret;
}

function isAdminEnvConfigured(): boolean {
  const envUser = cleanEnvValue(process.env.ADMIN_USERNAME);
  const envPass = cleanEnvValue(process.env.ADMIN_PASSWORD);
  const envHash = cleanEnvValue(process.env.ADMIN_PASSWORD_HASH);
  return envUser.length >= 2 && (envPass.length >= 1 || envHash.startsWith('scrypt:'));
}

function safeEqualText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyScryptHash(password: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signSessionToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: username, exp: expiresAt }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyBearerSession(authHeader: string | string[] | undefined): {
  valid: boolean;
  username: string | null;
} {
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || !raw.startsWith('Bearer ')) {
    return { valid: false, username: null };
  }
  const token = raw.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, username: null };
  }
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  if (!safeEqualText(sigB64, expectedSig)) {
    return { valid: false, username: null };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return { valid: false, username: null };
    }
    return { valid: true, username: parsed.sub };
  } catch {
    return { valid: false, username: null };
  }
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

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= 16384) chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function sendJson(res: ServerResponse, statusCode: number, payload: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: VercelRequestLike, res: ServerResponse) {
  if (req.method === 'GET') {
    const envConfigured = isAdminEnvConfigured();
    const session = verifyBearerSession(req.headers.authorization);
    return sendJson(res, 200, {
      ok: true,
      mode: envConfigured ? 'env' : claimedAdmin ? 'claimed' : 'setup_required',
      needsSetup: !envConfigured && !claimedAdmin,
      authenticated: session.valid,
      username: session.username,
    });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, message: 'Method Not Allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const bucket = failedAttemptBuckets.get(clientIp);
  if (bucket && bucket.resetAt > now && bucket.count >= RATE_MAX_ATTEMPTS) {
    return sendJson(res, 429, {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please wait a few minutes.',
    });
  }

  const rawBody = await readJsonBody(req);
  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? (rawBody as Record<string, unknown>)
      : {};

  const action = body.action === 'setup' ? 'setup' : 'login';
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!USERNAME_PATTERN.test(username) || password.length < 1 || password.length > 128) {
    return sendJson(res, 400, {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Username and password are required.',
    });
  }

  const bumpFail = () => {
    const cur = failedAttemptBuckets.get(clientIp);
    if (!cur || cur.resetAt <= now) {
      failedAttemptBuckets.set(clientIp, { count: 1, resetAt: now + RATE_WINDOW_MS });
    } else {
      cur.count += 1;
    }
  };

  if (isAdminEnvConfigured()) {
    const envUser = cleanEnvValue(process.env.ADMIN_USERNAME);
    const envPass = cleanEnvValue(process.env.ADMIN_PASSWORD);
    const envHash = cleanEnvValue(process.env.ADMIN_PASSWORD_HASH);

    const userMatches = safeEqualText(username, envUser);
    let passMatches = false;
    if (envHash.startsWith('scrypt:')) {
      const [, salt, hex] = envHash.split(':');
      if (salt && hex) passMatches = verifyScryptHash(password, salt, hex);
    } else if (envPass.length > 0) {
      passMatches = safeEqualText(password, envPass);
    }

    if (!userMatches || !passMatches) {
      bumpFail();
      return sendJson(res, 401, {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Sai tên đăng nhập hoặc mật khẩu quản trị.',
      });
    }

    failedAttemptBuckets.delete(clientIp);
    const { token, expiresAt } = signSessionToken(username);
    return sendJson(res, 200, {
      ok: true,
      authenticated: true,
      mode: 'env',
      username,
      token,
      expiresAt,
    });
  }

  if (!claimedAdmin) {
    if (action !== 'setup') {
      return sendJson(res, 409, {
        ok: false,
        needsSetup: true,
        code: 'SETUP_REQUIRED',
        message:
          'Chưa cấu hình biến môi trường Admin. Vui lòng hoàn tất kích hoạt tài khoản lần đầu.',
      });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedAdmin = { username, salt, passwordHash };
    failedAttemptBuckets.delete(clientIp);
    const { token, expiresAt } = signSessionToken(username);
    return sendJson(res, 200, {
      ok: true,
      authenticated: true,
      mode: 'claimed',
      needsSetup: false,
      username,
      token,
      expiresAt,
    });
  }

  if (
    !safeEqualText(username, claimedAdmin.username) ||
    !verifyScryptHash(password, claimedAdmin.salt, claimedAdmin.passwordHash)
  ) {
    bumpFail();
    return sendJson(res, 401, {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Sai tên đăng nhập hoặc mật khẩu quản trị.',
    });
  }

  failedAttemptBuckets.delete(clientIp);
  const { token, expiresAt } = signSessionToken(username);
  return sendJson(res, 200, {
    ok: true,
    authenticated: true,
    mode: 'claimed',
    needsSetup: false,
    username,
    token,
    expiresAt,
  });
}
