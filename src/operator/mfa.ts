import { supabase } from "@/lib/supabase";
import { OpError } from "./api";

/** The verified TOTP factor's id, enrolling none. */
export async function totpFactorId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.mfa.listFactors();
  return data?.totp.find((f) => f.status === "verified")?.id ?? null;
}

/** Verifies a 6-digit code; maps the MFA hook's messages ("wrong_code:…", "locked:…") to OpError. */
export async function verifyCode(factorId: string, code: string): Promise<void> {
  const { error } = await supabase!.auth.mfa.challengeAndVerify({ factorId, code });
  if (!error) return;
  const [kind, ...rest] = error.message.split(":");
  if (kind === "locked") throw new OpError("locked", rest.join(":"));
  if (kind === "wrong_code") throw new OpError("wrong_code", rest.join(":"));
  throw new OpError("wrong_code", "That code didn’t match.");
}
