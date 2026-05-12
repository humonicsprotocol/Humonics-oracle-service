import type { IdentityProvider } from './base-provider.js';

export class PersonaProvider implements IdentityProvider {
  readonly name = 'persona';

  constructor(private readonly apiKey: string) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    // TODO: Call Persona Gov ID API with sessionToken
    // POST https://withpersona.com/api/v1/inquiries/{sessionToken}
    // Extract only verified: boolean — discard all PII immediately
    throw new Error('Persona provider not yet implemented');
  }

  async healthCheck(): Promise<boolean> {
    // TODO: Ping Persona API status endpoint
    return !!this.apiKey;
  }
}
