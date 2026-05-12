// Abstract provider interface — all providers must implement this.
// verify() returns ONLY a boolean result — never PII.
export interface IdentityProvider {
  name: string;
  verify(sessionToken: string): Promise<{ verified: boolean; reason?: string }>;
  healthCheck(): Promise<boolean>;
}
