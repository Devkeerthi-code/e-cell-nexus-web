export type SubmitResult = { ok: true } | { ok: false; error: string };

/**
 * Sends one form submission. `form` is the form key (member, core, pitch, partner, ca, newsletter).
 * shortcut: phase-1 stub that always succeeds after a short delay; phase 2 writes to the database and returns real errors.
 */
export async function submitForm(form: string, data: Record<string, string>): Promise<SubmitResult> {
  if (!form || Object.keys(data).length === 0) return { ok: false, error: "Nothing to send." };
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { ok: true };
}
