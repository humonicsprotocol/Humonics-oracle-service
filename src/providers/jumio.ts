import type { IdentityProvider } from './base-provider.js';

/**
 * Jumio biometric liveness / identity verification provider.
 * Verifies a workflow execution status via Jumio REST API using Basic Auth
 * and immediately discards all PII.
 */
export class JumioProvider implements IdentityProvider {
  readonly name = 'jumio';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly baseUrl = 'https://api.jumio.com',
  ) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    const auth = Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64');
    const url = `${this.baseUrl.replace(/\/+$/, '')}/api/v1/workflow-executions/${encodeURIComponent(sessionToken)}/status`;

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'User-Agent': 'HumonicsOracle/0.1.0',
      },
    });

    if (res.status === 401 || res.status === 403) {
      return { verified: false, reason: 'SESSION_EXPIRED' };
    }
    if (!res.ok) {
      throw new Error(`Jumio API returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      workflowExecution?: { status?: string };
      decision?: { type?: string };
    };
    // Discard all PII/document fields — inspect only decision/status
    const verified =
      data.workflowExecution?.status === 'PROCESSED' &&
      data.decision?.type === 'PASSED';
    return verified ? { verified: true } : { verified: false, reason: 'VERIFICATION_FAILED' };
  }

  async healthCheck(): Promise<boolean> {
    return !!(this.apiKey && this.apiSecret);
  }
}
