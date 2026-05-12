import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { generateNonce, nonceExpiresAt } from '../attestation/nonce.js';
import { signAttestation } from '../attestation/signer.js';
import type { IdentityProvider } from '../providers/base-provider.js';

const AttestRequestSchema = z.object({
  provider: z.enum(['persona', 'jumio', 'stripe']),
  sessionToken: z.string().min(1),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/, 'Must be a SHA-256 hex string'),
});

export function registerAttestRoute(
  app: FastifyInstance,
  providers: Map<string, IdentityProvider>,
): void {
  app.post('/attest', async (request, reply) => {
    // Validate — never log request body
    const parsed = AttestRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'INVALID_REQUEST' });
    }

    const { provider: providerCode, sessionToken } = parsed.data;
    const provider = providers.get(providerCode);

    if (!provider) {
      return reply.status(400).send({ error: 'UNKNOWN_PROVIDER' });
    }

    // Generate one-time nonce before calling provider
    const nonce = await generateNonce(app.redis);

    let verified: boolean;
    let reason: string | undefined;

    try {
      ({ verified, reason } = await provider.verify(sessionToken));
    } catch {
      // Never expose internal errors — map to PROVIDER_ERROR
      app.log.error({ reqId: request.id }, 'Provider call failed');
      return reply.status(401).send({ error: 'PROVIDER_ERROR' });
    }

    if (!verified) {
      return reply.status(401).send({
        error: reason === 'SESSION_EXPIRED' ? 'SESSION_EXPIRED' : 'VERIFICATION_FAILED',
      });
    }

    const { timestamp, commitment, signature } = signAttestation(nonce, Math.floor(Date.now() / 1000), providerCode);

    const receipt = { nonce, timestamp, providerCode, commitment, signature };

    return reply.status(200).send({
      receipt,
      expiresAt: nonceExpiresAt(),
    });
  });
}
