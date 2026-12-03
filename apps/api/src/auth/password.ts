import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// Argon2id parameters follow the OWASP minimum recommendation (m=19 MiB, t=2, p=1).
const MEMORY_KIB = 19456;
const PASSES = 2;
const PARALLELISM = 1;
const TAG_LENGTH = 32;
const SALT_LENGTH = 16;

const argon2Async = promisify(argon2);

function derive(
  password: string,
  salt: Buffer,
  memory: number,
  passes: number,
  parallelism: number,
  tagLength: number,
): Promise<Buffer> {
  return argon2Async('argon2id', {
    message: password,
    nonce: salt,
    memory,
    passes,
    parallelism,
    tagLength,
  });
}

/** Hash a password into a PHC string: $argon2id$v=19$m=..,t=..,p=..$salt$hash */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await derive(
    password,
    salt,
    MEMORY_KIB,
    PASSES,
    PARALLELISM,
    TAG_LENGTH,
  );

  return [
    '',
    'argon2id',
    'v=19',
    `m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}`,
    salt.toString('base64url'),
    hash.toString('base64url'),
  ].join('$');
}

/** Constant-time comparison of a password against a stored PHC string. */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split('$');

  if (parts.length !== 6 || parts[1] !== 'argon2id' || parts[2] !== 'v=19') {
    return false;
  }

  const params = /^m=(\d+),t=(\d+),p=(\d+)$/.exec(parts[3] ?? '');

  if (!params) {
    return false;
  }

  const expected = Buffer.from(parts[5] ?? '', 'base64url');
  const salt = Buffer.from(parts[4] ?? '', 'base64url');
  const actual = await derive(
    password,
    salt,
    Number(params[1]),
    Number(params[2]),
    Number(params[3]),
    expected.length,
  );

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// A valid hash of a random password, used to equalise timing when the email is unknown.
export const DUMMY_PASSWORD_HASH = await hashPassword(
  randomBytes(16).toString('hex'),
);
