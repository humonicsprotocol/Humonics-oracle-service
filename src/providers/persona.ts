import type { IdentityProvider } from './base-provider.js';

export class PersonaProvider implements IdentityProvider {
  readonly name = 'persona';

  constructor(private readonly apiKey: string) {}

  async verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }> {
    const res = await fetch(
      `https://withpersona.com/api/v1/inquiries/${encodeURIComponent(sessionToken)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Persona-Version': '2023-01-05',
          Accept: 'application/json',
        },
      },
    );

    if (res.status === 401 || res.status === 403) {
      return { verified: false, reason: 'SESSION_EXPIRED' };
    }
    if (!res.ok) {
      throw new Error(`Persona API returned HTTP ${res.status}`);
    }

    const payload = (await res.json()) as { data?: { attributes?: { status?: string } } };
    const status = payload.data?.attributes?.status;
    // Discard all inquiry attributes/PII — return boolean only
    const verified = status === 'approved' || status === 'completed';
    return verified ? { verified: true } : { verified: false, reason: 'VERIFICATION_FAILED' };
  }

  async healthCheck(): Promise<boolean> {
    return !!this.apiKey;
  }
}
