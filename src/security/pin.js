import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = Object.freeze({
  N: 32768,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024
});
const HASH_PATTERN = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([a-f0-9]{32})\$([a-f0-9]{128})$/i;

export function validatePin(pin) {
  return typeof pin === 'string' && /^\d{6,12}$/.test(pin);
}

export function isValidPinHash(encoded) {
  if (typeof encoded !== 'string' || encoded.length > 512) return false;
  const match = HASH_PATTERN.exec(encoded);
  if (!match) return false;

  const N = Number(match[1]);
  const r = Number(match[2]);
  const p = Number(match[3]);
  return Number.isSafeInteger(N)
    && N >= 16384
    && N <= 65536
    && (N & (N - 1)) === 0
    && Number.isSafeInteger(r)
    && r === 8
    && Number.isSafeInteger(p)
    && p === 1;
}

export async function hashPin(pin) {
  if (!validatePin(pin)) {
    throw new TypeError('PIN must contain 6 to 12 digits.');
  }

  const salt = randomBytes(16);
  const derivedKey = await scrypt(pin, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${SCRYPT_OPTIONS.N}$${SCRYPT_OPTIONS.r}$${SCRYPT_OPTIONS.p}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

export async function verifyPin(pin, encoded) {
  if (!validatePin(pin) || !isValidPinHash(encoded)) return false;

  const [, n, r, p, saltHex, expectedHex] = HASH_PATTERN.exec(encoded);
  const actual = await scrypt(pin, Buffer.from(saltHex, 'hex'), KEY_LENGTH, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024
  });
  const expected = Buffer.from(expectedHex, 'hex');

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function lockoutDelayMs(failedAttempts) {
  if (failedAttempts < 5) return 0;
  if (failedAttempts === 5) return 30_000;
  if (failedAttempts === 6) return 60_000;
  if (failedAttempts === 7) return 2 * 60_000;
  if (failedAttempts === 8) return 5 * 60_000;
  if (failedAttempts === 9) return 10 * 60_000;
  return 15 * 60_000;
}
