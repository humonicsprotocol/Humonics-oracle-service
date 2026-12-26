import Fastify from 'fastify';
import Redis from 'ioredis';
import { registerAttestRoute } from '../src/routes/attest';
import { registerHealthRoute } from '../src/routes/health';
import { MockPersonaProvider, MockStripeProvider } from './mocks/providers';
import type { IdentityProvider } from '../src/providers/base-provider';

jest.mock('ioredis');

// Stub signing so tests don't need a real private key
jest.mock('../src/attestation/signer', () => ({
  signAttestation: async (nonce: string, timestamp: number, providerCode: string) => ({
    nonce,
    timestamp,
    providerCode,
    providerId: 1,
    commitment: '123456',
    signature: { r8x: '1', r8y: '2', s: '3' },
  }),
}));

jest.mock('../src/attestation/nonce', () => ({
  generateNonce: jest.fn().mockResolvedValue('testnonce'),
  nonceExpiresAt: jest.fn().mockReturnValue(9999999999),
  consumeNonce: jest.fn().mockResolvedValue(true),
}));

function buildApp(providers: Map<string, IdentityProvider>) {
  const app = Fastify({ logger: false });
  const redis = new Redis() as jest.Mocked<Redis>;
  (app as any).redis = redis;
  registerAttestRoute(app, providers);
  registerHealthRoute(app, providers);
  return app;
}

describe('POST /attest', () => {
  it('returns a signed receipt for a valid verified request', async () => {
    const providers = new Map<string, IdentityProvider>([
      ['persona', new MockPersonaProvider(true)],
    ]);
    const app = buildApp(providers);

    const res = await app.inject({
      method: 'POST',
      url: '/attest',
      payload: {
        provider: 'persona',
        sessionToken: 'tok_valid',
        contentHash: 'a'.repeat(64),
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.receipt.nonce).toBe('testnonce');
    expect(body.receipt.providerCode).toBe('persona');
    expect(body.receipt.signature).toEqual({ r8x: '1', r8y: '2', s: '3' });
    // Must not contain PII
    expect(JSON.stringify(body)).not.toMatch(/tok_valid/);
  });

  it('returns 401 VERIFICATION_FAILED when provider rejects', async () => {
    const providers = new Map<string, IdentityProvider>([
      ['persona', new MockPersonaProvider(false)],
    ]);
    const app = buildApp(providers);

    const res = await app.inject({
      method: 'POST',
      url: '/attest',
      payload: {
        provider: 'persona',
        sessionToken: 'tok_bad',
        contentHash: 'a'.repeat(64),
      },
    });

    expect(res.statusCode).toBe(401);
    expect(res.json().error).toBe('VERIFICATION_FAILED');
  });

  it('returns 401 PROVIDER_ERROR when provider throws', async () => {
    const brokenProvider: IdentityProvider = {
      name: 'persona',
      verify: async () => { throw new Error('network error'); },
      healthCheck: async () => false,
    };
    const providers = new Map<string, IdentityProvider>([['persona', brokenProvider]]);
    const app = buildApp(providers);

    const res = await app.inject({
      method: 'POST',
      url: '/attest',
      payload: {
        provider: 'persona',
        sessionToken: 'tok_err',
        contentHash: 'a'.repeat(64),
      },
    });

    expect(res.statusCode).toBe(401);
    expect(res.json().error).toBe('PROVIDER_ERROR');
  });

  it('returns 400 for invalid request schema', async () => {
    const app = buildApp(new Map());
    const res = await app.inject({
      method: 'POST',
      url: '/attest',
      payload: { provider: 'unknown', sessionToken: '' },
    });
    expect(res.statusCode).toBe(400);
  });
});

describe('GET /health', () => {
  it('returns ok with provider statuses', async () => {
    const providers = new Map<string, IdentityProvider>([
      ['persona', new MockPersonaProvider()],
      ['stripe', new MockStripeProvider()],
    ]);
    const app = buildApp(providers);

    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.providers.persona).toBe(true);
    expect(body.providers.stripe).toBe(true);
    expect(body.providers.jumio).toBe(false);
  });
});
