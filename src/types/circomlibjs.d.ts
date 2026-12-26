declare module 'circomlibjs' {
  export function buildEddsa(curve?: string): Promise<any>;
  export function buildPoseidon(curve?: string): Promise<any>;
}
