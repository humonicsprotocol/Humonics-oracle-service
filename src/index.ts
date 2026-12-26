import Fastify from 'fastify';
import Redis from 'ioredis';
import { randomUUID } from 'crypto';
import { registerRateLimit } from './middleware/rate-limit.js';
import { registerRequestId } from './middleware/request-id.js';
import { registerAttestRoute } from './routes/attest.js';
import { registerHealthRoute } from './routes/health.js';
import { PersonaProvider } from './providers/persona.js';
import { JumioProvider } from './providers/jumio.js';
import { StripeIdentityProvider } from './providers/stripe-identity.js';
import { Sep12Provider } from './providers/sep12.js';
import type { IdentityProvider } from './providers/base-provider.js';

async function main() {
  // Validate required env vars at startup
  if (!process.env.ORACLE_PRIVATE_KEY) throw new Error('ORACLE_PRIVATE_KEY is required');
  if (!process.env.REDIS_URL) throw new Error('REDIS_URL is required');

  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      // Never log request bodies — only request IDs and status codes
      serializers: {
        req: (req) => ({ method: req.method, url: req.url, id: req.id }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    },
    genReqId: () => randomUUID(),
  });

  // Redis — nonce store + rate limiting only, no user data
  const redis = new Redis(process.env.REDIS_URL);
  app.redis = redis;

  // Middleware
  registerRequestId(app);
  await registerRateLimit(app);

  // Providers
  const providers = new Map<string, IdentityProvider>();
  if (process.env.PERSONA_API_KEY) {
    providers.set('persona', new PersonaProvider(process.env.PERSONA_API_KEY));
  }
  if (process.env.JUMIO_API_KEY && process.env.JUMIO_API_SECRET) {
    providers.set('jumio', new JumioProvider(process.env.JUMIO_API_KEY, process.env.JUMIO_API_SECRET));
  }
  if (process.env.STRIPE_SECRET_KEY) {
    providers.set('stripe', new StripeIdentityProvider(process.env.STRIPE_SECRET_KEY));
  }
  if (process.env.SEP12_KYC_SERVER_URL) {
    providers.set('sep12', new Sep12Provider(process.env.SEP12_KYC_SERVER_URL));
  }

  // Routes
  registerAttestRoute(app, providers);
  registerHealthRoute(app, providers);

  const port = parseInt(process.env.PORT ?? '3000', 10);
  await app.listen({ port, host: '0.0.0.0' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
