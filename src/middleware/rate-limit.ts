import { FastifyInstance } from 'fastify';
import fastifyRateLimit from '@fastify/rate-limit';

export async function registerRateLimit(app: FastifyInstance): Promise<void> {
  await app.register(fastifyRateLimit, {
    max: parseInt(process.env.RATE_LIMIT_MAX ?? '10', 10),
    timeWindow: '1 minute',
    // Rate limit only /attest
    keyGenerator: (request) => request.ip,
    errorResponseBuilder: () => ({ error: 'RATE_LIMIT_EXCEEDED' }),
  });
}
