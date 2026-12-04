import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const CLAIM_STORE_PATH = path.resolve('/tmp', '.icarai-imoveis-admin-claim.json');

interface ClaimRecord {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

let memoryClaim: ClaimRecord | null = null;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return crypto
      .createHmac('sha256', process.env.BLOB_READ_WRITE_TOKEN)
      .update('icarai-imoveis-admin-session-v1')
      .digest('hex');
  }
  return EPHEMERAL_SESSION_SECRET;
}

function loadClaim(): ClaimRecord | null {
  if (memoryClaim) return memoryClaim;
  try {
    if (fs.existsSync(CLAIM_STORE_PATH)) {
      const raw = fs.readFileSync(CLAIM_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as ClaimRecord;
      if (parsed && parsed.email && parsed.salt && parsed.hash) {
        memoryClaim = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function saveClaim(record: ClaimRecord): void {
  memoryClaim = record;
  try {
    fs.writeFileSync(CLAIM_STORE_PATH, JSON.stringify(record), { mode: 0o600 });
  } catch {
    // Ignore write errors
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
}

export function getAuthStatus(): {
  configured: boolean;
  needsClaim: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
} {
  if (isEnvAdminConfigured()) {
    return { configured: true, needsClaim: false, mode: 'env' };
  }
  const claimed = loadClaim();
  if (claimed) {
    return { configured: true, needsClaim: false, mode: 'claimed' };
  }
  return { configured: false, needsClaim: true, mode: 'unclaimed' };
}

export function claimAdminCredentials(emailInput: string, passwordInput: string): {
  ok: boolean;
  error?: string;
  token?: string;
  email?: string;
} {
  if (isEnvAdminConfigured()) {
    return { ok: false, error: 'Credenciais administrativas já estão configuradas no ambiente.' };
  }
  if (loadClaim()) {
    return { ok: false, error: 'O acesso administrativo inicial já foi reivindicado.' };
  }
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@') || email.length > 160) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }
  if (!passwordInput || passwordInput.length < 6 || passwordInput.length > 128) {
    return { ok: false, error: 'A senha deve ter entre 6 e 128 caracteres.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(passwordInput, salt);
  saveClaim({
    email,
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  });

  const token = issueAdminToken(email);
  return { ok: true, token, email };
}

export function verifyAdminCredentials(emailInput: string, passwordInput: string): {
  ok: boolean;
  error?: string;
  token?: string;
  email?: string;
} {
  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) {
    return { ok: false, error: 'Informe e-mail e senha.' };
  }

  if (isEnvAdminConfigured()) {
    const expectedEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const expectedPass = process.env.ADMIN_PASSWORD || '';
    const emailMatch = safeEqualText(email, expectedEmail);
    const passMatch = safeEqualText(passwordInput, expectedPass);
    if (!emailMatch || !passMatch) {
      return { ok: false, error: 'E-mail ou senha inválidos.' };
    }
    return { ok: true, token: issueAdminToken(expectedEmail), email: expectedEmail };
  }

  const claimed = loadClaim();
  if (!claimed) {
    return { ok: false, error: 'Configure as credenciais de primeiro acesso antes de entrar.' };
  }

  const emailMatch = safeEqualText(email, claimed.email);
  const candidateHash = hashPassword(passwordInput, claimed.salt);
  const passMatch = safeEqualText(candidateHash, claimed.hash);

  if (!emailMatch || !passMatch) {
    return { ok: false, error: 'E-mail ou senha inválidos.' };
  }

  return { ok: true, token: issueAdminToken(claimed.email), email: claimed.email };
}

export function issueAdminToken(email: string): string {
  const payload = {
    sub: email,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(authHeader: string | undefined): { valid: boolean; email?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  if (!safeEqualText(sig, expectedSig)) {
    return { valid: false };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (!payload.sub || payload.role !== 'admin' || !payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }
    return { valid: true, email: payload.sub };
  } catch {
    return { valid: false };
  }
}

const ALLOWED_FIREBASE_ADMIN_EMAILS = new Set(['nonhu2490@gmail.com', 'admin@x.com']);

export async function verifyFirebaseAdminHeader(firebaseToken: string | undefined): Promise<{ valid: boolean; email?: string }> {
  if (!firebaseToken || !firebaseConfig?.apiKey) {
    return { valid: false };
  }
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: firebaseToken }),
      }
    );
    if (!res.ok) return { valid: false };
    const data = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.email || !user.emailVerified) return { valid: false };
    if (!ALLOWED_FIREBASE_ADMIN_EMAILS.has(user.email.toLowerCase())) {
      return { valid: false };
    }
    return { valid: true, email: user.email.toLowerCase() };
  } catch {
    return { valid: false };
  }
}

export async function authorizeAdminRequest(headers: {
  authorization?: string;
  firebaseToken?: string;
}): Promise<{ valid: boolean; email?: string }> {
  const bearerResult = verifyAdminToken(headers.authorization);
  if (bearerResult.valid) return bearerResult;
  return verifyFirebaseAdminHeader(headers.firebaseToken);
}
