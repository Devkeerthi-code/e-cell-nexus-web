import { admin, json, publicFunction, requireCronSecret } from "../_shared/gateway.ts";
import { notify } from "../_shared/notify.ts";

const SUBJECTS: Record<string, (p: Record<string, string>) => string> = {
  signin: (p) => `Operator sign-in: ${p.name} (${p.email})`,
  "signin.blocked": (p) => `Blocked sign-in attempt: ${p.email} (${p.reason})`,
  "mfa.locked": (p) => `5 wrong 2-step codes for ${p.email} — locked for 15 minutes`,
  "review.submitted": (p) => `${p.by} sent ${p.page} for review`,
  "review.rejected": (p) => `Your ${p.page} changes were sent back`,
  "access.requested": (p) => `Approval needed: ${p.email}`,
  "editing.frozen": (p) => `Editing frozen by ${p.by}`,
  "editing.unfrozen": (p) => `Editing unfrozen by ${p.by}`,
  "lock.taken_over": (p) => `${p.by} took over editing ${p.page}`,
  "chain.broken": (p) => `ALERT: version history check failed for ${p.page}`,
};

// Runs every minute (pg_cron). Sends queued notifications to the conveners.
publicFunction(async (req) => {
  await requireCronSecret(req);
  const { data: conveners } = await admin.from("operators").select("email").eq("role", "convener").eq("status", "active");
  const to = (Deno.env.get("NOTIFY_TO") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const recipients = to.length ? to : (conveners ?? []).map((c) => c.email);
  const { data: queue } = await admin.from("notifications").select("*").is("sent_at", null).order("id").limit(50);
  let sent = 0;
  for (const n of queue ?? []) {
    const subject = (SUBJECTS[n.kind] ?? (() => `E-Cell operator notice: ${n.kind}`))(n.payload ?? {});
    try {
      await notify({ to: recipients, subject, text: `${subject}\n\n${JSON.stringify(n.payload, null, 2)}\n\nSee the security log in operator mode.` });
      await admin.from("notifications").update({ sent_at: new Date().toISOString() }).eq("id", n.id);
      sent++;
    } catch (e) {
      await admin.from("notifications").update({ error: String(e).slice(0, 500) }).eq("id", n.id);
    }
  }
  return json(req, { sent });
});
