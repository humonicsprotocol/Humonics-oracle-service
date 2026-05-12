import type { IdentityProvider } from './base-provider.js';

export class JumioProvider implements IdentityProvider {
  readonly name = 'jumio';

  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
  ) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    // TODO: Call Jumio biometric liveness API with sessionToken
    // Extract only verified: boolean — discard all PII immediately
    throw new Error('Jumio provider not yet implemented');
  }

  async healthCheck(): Promise<boolean> {
    // TODO: Ping Jumio API status endpoint
    return !!(this.apiKey && this.apiSecret);
  }
}
