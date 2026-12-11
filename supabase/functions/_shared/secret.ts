// Checks "Bearer <secret>" in constant time. Refuses secrets under 32 characters, so a weak one fails closed.
export async function secretMatches(header: string | null, secret: string | undefined): Promise<boolean> {
  if (!secret || secret.length < 32 || !header) return false;
  // Hashing both sides first gives equal lengths, so the loop's timing reveals nothing about the secret.
  const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([digest(header), digest(`Bearer ${secret}`)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
