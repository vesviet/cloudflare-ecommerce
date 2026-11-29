import { describe, it, expect } from 'vitest';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
} from '@ecommerce/database';

describe('Database Auth Password Hashing (Versioned PBKDF2)', () => {
  it('hashes and verifies versioned pbkdf2$sha256$100000 format', async () => {
    const hashed = await hashPassword('SoberPass!2026');
    expect(hashed.startsWith(`pbkdf2$sha256$${DEFAULT_PBKDF2_ITERATIONS}$`)).toBe(true);
    expect(await verifyPassword('SoberPass!2026', hashed)).toBe(true);
    expect(await verifyPassword('WrongPass', hashed)).toBe(false);
    expect(needsPasswordRehash(hashed)).toBe(false);
  });

  it('verifies legacy salt:hash format and flags it for lazy rehash', async () => {
    const encoder = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', encoder.encode('Legacy123!'), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      key,
      256
    );
    const legacy = `${btoa(String.fromCharCode(...salt))}:${btoa(String.fromCharCode(...new Uint8Array(bits)))}`;

    expect(await verifyPassword('Legacy123!', legacy)).toBe(true);
    expect(await verifyPassword('Nope', legacy)).toBe(false);
    expect(needsPasswordRehash(legacy)).toBe(true);
  });

  it('flags lower-iteration versioned hashes for rehash and handles malformed input safely', async () => {
    const weak = await hashPassword('Pass123!', 50000);
    expect(weak.startsWith('pbkdf2$sha256$50000$')).toBe(true);
    expect(await verifyPassword('Pass123!', weak)).toBe(true);
    expect(needsPasswordRehash(weak)).toBe(true);
    expect(await verifyPassword('anything', 'not-a-valid-hash')).toBe(false);
  });
});
