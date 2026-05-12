import { randomBytes } from 'crypto';
import type { Redis } from 'ioredis';

const NONCE_TTL_SECONDS = 300; // 5 minutes
const NONCE_PREFIX = 'oracle:nonce:';

export async function generateNonce(redis: Redis): Promise<string> {
  const nonce = randomBytes(32).toString('hex');
  await redis.set(`${NONCE_PREFIX}${nonce}`, '1', 'EX', NONCE_TTL_SECONDS);
  return nonce;
}

/** Validates and consumes a nonce atomically. Returns false if invalid/expired/replayed. */
export async function consumeNonce(redis: Redis, nonce: string): Promise<boolean> {
  const deleted = await redis.del(`${NONCE_PREFIX}${nonce}`);
  return deleted === 1;
}

export function nonceExpiresAt(): number {
  return Math.floor(Date.now() / 1000) + NONCE_TTL_SECONDS;
}
