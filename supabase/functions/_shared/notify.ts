// Deno only. Pluggable email sender. With RESEND_API_KEY set it sends through Resend (https://resend.com);
// without it, it logs the message so nothing breaks in development. Swap this one function to change provider.
export interface Notice {
  to: string[];
  subject: string;
  text: string;
}

export async function notify(n: Notice): Promise<void> {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("NOTIFY_FROM") ?? "E-Cell RVCE <no-reply@example.com>";
  if (!key || n.to.length === 0) {
    console.log(`[notify stub] to=${n.to.join(",")} subject=${n.subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: n.to, subject: n.subject, text: n.text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
