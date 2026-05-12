import { FastifyInstance } from 'fastify';
import type { IdentityProvider } from '../providers/base-provider.js';

export function registerHealthRoute(
  app: FastifyInstance,
  providers: Map<string, IdentityProvider>,
): void {
  app.get('/health', async (_request, reply) => {
    const checks = await Promise.allSettled([
      providers.get('persona')?.healthCheck() ?? Promise.resolve(false),
      providers.get('jumio')?.healthCheck() ?? Promise.resolve(false),
      providers.get('stripe')?.healthCheck() ?? Promise.resolve(false),
    ]);

    const [persona, jumio, stripe] = checks.map(
      (r) => r.status === 'fulfilled' && r.value === true,
    );

    return reply.status(200).send({
      status: 'ok',
      providers: { persona, jumio, stripe },
    });
  });
}
