import Redis from 'ioredis';
import { generateNonce, consumeNonce } from '../src/attestation/nonce';

// Mock ioredis
jest.mock('ioredis');

describe('nonce', () => {
  let redis: jest.Mocked<Redis>;

  beforeEach(() => {
    redis = new Redis() as jest.Mocked<Redis>;
  });

  it('generates a nonce and stores it in Redis with TTL', async () => {
    redis.set = jest.fn().mockResolvedValue('OK');
    const nonce = await generateNonce(redis);
    expect(nonce).toMatch(/^[a-f0-9]{64}$/);
    expect(redis.set).toHaveBeenCalledWith(
      `oracle:nonce:${nonce}`,
      '1',
      'EX',
      300,
    );
  });

  it('consumes a valid nonce (returns true)', async () => {
    redis.del = jest.fn().mockResolvedValue(1);
    const result = await consumeNonce(redis, 'abc123');
    expect(result).toBe(true);
  });

  it('rejects a replayed or expired nonce (returns false)', async () => {
    redis.del = jest.fn().mockResolvedValue(0);
    const result = await consumeNonce(redis, 'abc123');
    expect(result).toBe(false);
  });
});
