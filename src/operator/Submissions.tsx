import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { client } from "./api";
import { OperatorBadge } from "./ui";
import { toCsv } from "./csv";

interface Row {
  id: string;
  form: string;
  data: Record<string, string>;
  created_at: string;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** Conveners: read and export what visitors sent through the Join forms and the newsletter. */
export default function Submissions() {
  const [rows, setRows] = useState<Row[]>([]);
  const [subs, setSubs] = useState<{ email: string; created_at: string }[]>([]);
  const [form, setForm] = useState<string>("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let db: ReturnType<typeof client>;
    try {
      db = client();
    } catch (e) {
      return setErr(e instanceof Error ? e.message : "Not connected.");
    }
    void Promise.all([
      db.from("form_submissions").select("id,form,data,created_at").order("created_at", { ascending: false }).limit(2000),
      db.from("newsletter_subscribers").select("email,created_at").order("created_at", { ascending: false }).limit(5000),
    ]).then(([f, n]) => {
      if (f.error || n.error) return setErr("Couldn't load submissions.");
      setRows(f.data as Row[]);
      setSubs(n.data ?? []);
    }, () => setErr("Couldn't load submissions. Check your connection."));
  }, []);

  const forms = useMemo(() => [...new Set(rows.map((r) => r.form))].sort(), [rows]);
  const shown = rows.filter((r) => r.form === (form || forms[0]));
  const columns = useMemo(() => [...new Set(shown.flatMap((r) => Object.keys(r.data)))], [shown]);
  const current = form || forms[0] || "";

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <Link to="/operator" className="font-display text-[26px] leading-none tracking-[0.04em] no-underline">
          E-CELL <span className="text-gold">RVCE</span>
        </Link>
        <OperatorBadge>CONVENERS ONLY</OperatorBadge>
        <nav className="ml-auto flex gap-4 text-sm">
          <Link to="/operator">← Editor</Link>
          <Link to="/operator/security">Operators &amp; security</Link>
        </nav>
      </header>
      <main id="main" className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 py-10">
        <h1 className="m-0 font-display text-[64px] font-normal leading-none">Form submissions</h1>
        {err && <p role="alert" className="text-danger">{err}</p>}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {forms.length === 0 && <p className="m-0 text-muted">No submissions yet.</p>}
            {forms.map((f) => (
              <button key={f} type="button" aria-pressed={f === current} onClick={() => setForm(f)} className={`btn-sm cursor-pointer ${f === current ? "btn-gold border-0" : "btn-outline bg-transparent"}`}>
                {f} ({rows.filter((r) => r.form === f).length})
              </button>
            ))}
            {shown.length > 0 && (
              <button
                type="button"
                onClick={() => download(`${current}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(shown.map((r) => ({ submitted: r.created_at, ...r.data })), ["submitted", ...columns]))}
                className="btn-sm btn-outline ml-auto cursor-pointer bg-transparent"
              >
                Export CSV
              </button>
            )}
          </div>
          {shown.length > 0 && (
            <div className="overflow-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {["Submitted", ...columns].map((c) => (
                      <th key={c} scope="col" className="border-b border-line px-3 py-2 font-bold">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="whitespace-nowrap border-b border-line-soft px-3 py-2 text-muted">{new Date(r.created_at).toLocaleString("en-GB")}</td>
                      {columns.map((c) => (
                        <td key={c} className="max-w-[320px] whitespace-pre-wrap border-b border-line-soft px-3 py-2">
                          {r.data[c] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="m-0 font-display text-[40px] font-normal">Newsletter ({subs.length})</h2>
            {subs.length > 0 && (
              <button type="button" onClick={() => download("newsletter.csv", toCsv(subs.map((s) => ({ email: s.email, subscribed: s.created_at })), ["email", "subscribed"]))} className="btn-sm btn-outline cursor-pointer bg-transparent">
                Export CSV
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
