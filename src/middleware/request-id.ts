import { FastifyInstance } from 'fastify';
import { v4 as uuidv4 } from 'uuid';

export function registerRequestId(app: FastifyInstance): void {
  app.addHook('onRequest', async (request) => {
    // Use existing request ID header or generate one
    if (!request.id) {
      (request as any).id = uuidv4();
    }
  });
}
