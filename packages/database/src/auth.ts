import * as jose from 'jose';

// Cloudflare Workers Web Crypto caps PBKDF2 iterations at 100,000.
export const DEFAULT_PBKDF2_ITERATIONS = 100000;

async function derivePbkdf2Bits(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const hashBuffer = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );

  return new Uint8Array(hashBuffer);
}

/** Hashes password using versioned PBKDF2-SHA256 format (`pbkdf2$sha256$<iter>$<salt>$<hash>`). */
export async function hashPassword(
  password: string,
  iterations: number = DEFAULT_PBKDF2_ITERATIONS
): Promise<string> {
  const safeIterations = Math.max(10000, Math.min(DEFAULT_PBKDF2_ITERATIONS, Math.floor(iterations)));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const actualHash = await derivePbkdf2Bits(password, salt, safeIterations);

  const saltBase64 = btoa(String.fromCharCode(...salt));
  const hashBase64 = btoa(String.fromCharCode(...actualHash));

  return `pbkdf2$sha256$${safeIterations}$${saltBase64}$${hashBase64}`;
}

/** Verifies versioned (`pbkdf2$sha256$...`) and legacy (`salt:hash`) PBKDF2 password hashes. */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || typeof storedHash !== 'string') return false;

  try {
    let iterations = DEFAULT_PBKDF2_ITERATIONS;
    let saltBase64: string;
    let hashBase64: string;

    if (storedHash.startsWith('pbkdf2$')) {
      const parts = storedHash.split('$');
      if (parts.length !== 5 || parts[1] !== 'sha256') return false;
      iterations = Number(parts[2]);
      saltBase64 = parts[3];
      hashBase64 = parts[4];
      if (!Number.isFinite(iterations) || iterations < 1 || iterations > DEFAULT_PBKDF2_ITERATIONS) {
        return false;
      }
    } else {
      const parts = storedHash.split(':');
      if (parts.length !== 2) return false;
      [saltBase64, hashBase64] = parts;
    }

    if (!saltBase64 || !hashBase64) return false;

    const salt = new Uint8Array(atob(saltBase64).split('').map(c => c.charCodeAt(0)));
    const expectedHash = new Uint8Array(atob(hashBase64).split('').map(c => c.charCodeAt(0)));
    const actualHash = await derivePbkdf2Bits(password, salt, iterations);

    if (actualHash.length !== expectedHash.length) return false;
    let mismatch = 0;
    for (let i = 0; i < actualHash.length; i++) {
      mismatch |= actualHash[i] ^ expectedHash[i];
    }
    return mismatch === 0;
  } catch {
    return false;
  }
}

/** Returns true when storedHash uses legacy format or lower PBKDF2 iteration count. */
export function needsPasswordRehash(
  storedHash: string,
  targetIterations: number = DEFAULT_PBKDF2_ITERATIONS
): boolean {
  if (!storedHash || typeof storedHash !== 'string') return true;
  if (!storedHash.startsWith('pbkdf2$sha256$')) return true;
  const parts = storedHash.split('$');
  if (parts.length !== 5) return true;
  const iter = Number(parts[2]);
  return !Number.isFinite(iter) || iter < targetIterations;
}

// Helper to sign JWT. `expiresIn` defaults to the session lifetime (7d);
// short-lived scoped tokens (password-reset, order-receipt) pass e.g. '1h'.
export async function signJWT(payload: any, secret: string, expiresIn: string = '7d'): Promise<string> {
  const encoder = new TextEncoder();
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(encoder.encode(secret));
}

// Helper to verify JWT
export async function verifyJWT(token: string, secret: string): Promise<any> {
  const encoder = new TextEncoder();
  const { payload } = await jose.jwtVerify(token, encoder.encode(secret));
  return payload;
}
