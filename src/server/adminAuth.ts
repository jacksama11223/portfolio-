import crypto from 'node:crypto';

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

export function isAdminEnvConfigured(): boolean {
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

export function verifyBearerSession(authHeader: string | string[] | undefined): {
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

function checkRateLimit(clientIp: string): boolean {
  const now = Date.now();
  const entry = failedAttemptBuckets.get(clientIp);
  if (!entry || entry.resetAt <= now) {
    return false;
  }
  return entry.count >= RATE_MAX_ATTEMPTS;
}

function recordFailedAttempt(clientIp: string): void {
  const now = Date.now();
  const entry = failedAttemptBuckets.get(clientIp);
  if (!entry || entry.resetAt <= now) {
    failedAttemptBuckets.set(clientIp, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearRateLimit(clientIp: string): void {
  failedAttemptBuckets.delete(clientIp);
}

export function getAdminAuthStatus(authHeader: string | string[] | undefined) {
  const envConfigured = isAdminEnvConfigured();
  const session = verifyBearerSession(authHeader);
  return {
    ok: true,
    mode: envConfigured ? 'env' : claimedAdmin ? 'claimed' : 'setup_required',
    needsSetup: !envConfigured && !claimedAdmin,
    authenticated: session.valid,
    username: session.username,
  };
}

export function processAdminAuthPost(
  rawBody: unknown,
  clientIp: string
): { statusCode: number; payload: Record<string, unknown> } {
  if (checkRateLimit(clientIp)) {
    return {
      statusCode: 429,
      payload: {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please wait a few minutes.',
      },
    };
  }

  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? (rawBody as Record<string, unknown>)
      : {};

  const action = body.action === 'setup' ? 'setup' : 'login';
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!USERNAME_PATTERN.test(username) || password.length < 1 || password.length > 128) {
    return {
      statusCode: 400,
      payload: {
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Username and password are required.',
      },
    };
  }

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
      recordFailedAttempt(clientIp);
      return {
        statusCode: 401,
        payload: {
          ok: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Sai tên đăng nhập hoặc mật khẩu quản trị.',
        },
      };
    }

    clearRateLimit(clientIp);
    const { token, expiresAt } = signSessionToken(username);
    return {
      statusCode: 200,
      payload: {
        ok: true,
        authenticated: true,
        mode: 'env',
        username,
        token,
        expiresAt,
      },
    };
  }

  if (!claimedAdmin) {
    if (action !== 'setup') {
      return {
        statusCode: 409,
        payload: {
          ok: false,
          needsSetup: true,
          code: 'SETUP_REQUIRED',
          message:
            'Chưa cấu hình biến môi trường Admin. Vui lòng hoàn tất kích hoạt tài khoản lần đầu.',
        },
      };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedAdmin = { username, salt, passwordHash };
    clearRateLimit(clientIp);
    const { token, expiresAt } = signSessionToken(username);
    return {
      statusCode: 200,
      payload: {
        ok: true,
        authenticated: true,
        mode: 'claimed',
        needsSetup: false,
        username,
        token,
        expiresAt,
      },
    };
  }

  const matchesClaimedUser = safeEqualText(username, claimedAdmin.username);
  const matchesClaimedPass = verifyScryptHash(
    password,
    claimedAdmin.salt,
    claimedAdmin.passwordHash
  );
  if (!matchesClaimedUser || !matchesClaimedPass) {
    recordFailedAttempt(clientIp);
    return {
      statusCode: 401,
      payload: {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Sai tên đăng nhập hoặc mật khẩu quản trị.',
      },
    };
  }

  clearRateLimit(clientIp);
  const { token, expiresAt } = signSessionToken(username);
  return {
    statusCode: 200,
    payload: {
      ok: true,
      authenticated: true,
      mode: 'claimed',
      needsSetup: false,
      username,
      token,
      expiresAt,
    },
  };
}

export function resetClaimedAdminForTestOnly(): void {
  claimedAdmin = null;
  failedAttemptBuckets.clear();
}
