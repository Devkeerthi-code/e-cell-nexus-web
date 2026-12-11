import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePageContent } from "@/content";
import type { FormField, JoinContent } from "@/content/schema";
import { submitForm } from "@/lib/forms";
import { FormGuard } from "@/components/FormGuard";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { TabList } from "@/components/TabList";
import { panelId, tabId } from "@/components/tabIds";

type JoinForm = JoinContent["forms"][number];
type Status = "idle" | "submitting" | "success" | "error";
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const BADGE: Record<JoinForm["kind"], string> = {
  open: "bg-gold text-graphite",
  rolling: "border border-gold text-gold",
  closed: "bg-line-soft text-muted",
};

function messageFor(el: Control, field: FormField): string {
  const v = el.validity;
  if (v.valueMissing) return field.type === "select" ? `Please choose your ${field.label.toLowerCase()}.` : `Please fill in ${field.label.toLowerCase()}.`;
  if (v.patternMismatch) return field.patternMessage ?? `Check the format of ${field.label.toLowerCase()}.`;
  if (v.typeMismatch) return field.type === "url" ? "Enter a full link, starting with https://" : "Enter a valid email address.";
  return el.validationMessage;
}

export default function Join() {
  const page = usePageContent("join");
  usePageMeta(page.meta);
  const [params, setParams] = useSearchParams();
  const requested = params.get("form");
  const current = page.forms.find((f) => f.key === requested) ?? page.forms[0];
  const select = (key: string) => setParams({ form: key }, { replace: true, preventScrollReset: true });
  const steps = current.steps ?? page.defaultSteps;

  return (
    <>
      <PageHeader kicker={page.kicker} title={page.title} lead={page.lead} />

      <section className="mx-auto max-w-page px-6 pt-16">
        <TabList
          label="Choose an application"
          idPrefix="join"
          selected={current.key}
          onSelect={select}
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4"
          tabClassName={(on) =>
            `flex cursor-pointer flex-col items-start rounded-3xl bg-panel p-[26px] text-left text-cream md:min-h-[230px] ${on ? "border-2 border-gold shadow-[0_0_0_4px_rgb(var(--c-gold)/0.15)]" : "border border-line"}`
          }
          tabs={page.forms.map((f) => ({
            key: f.key,
            content: (
              <>
                <span className={`rounded-full px-3 py-[5px] text-xs font-bold ${BADGE[f.kind]}`}>{f.status}</span>
                <span className="mt-3.5 font-display text-[38px] leading-[0.95]">{f.title}</span>
                <span className="mt-2 text-[15px] leading-normal text-muted">{f.description}</span>
                <span className="mt-auto pt-3.5 text-[13px] font-bold text-gold">{f.time}</span>
              </>
            ),
          }))}
        />
      </section>

      <section className="mx-auto flex max-w-page flex-wrap items-start gap-8 px-6 pb-24 pt-10">
        <div role="tabpanel" id={panelId("join")} aria-labelledby={tabId("join", current.key)} className="min-w-0 flex-[999_1_560px] rounded-[28px] border border-line bg-panel p-6 md:p-10">
          <FormPanel key={current.key} form={current} page={page} />
        </div>
        <aside className="flex flex-[1_1_300px] flex-col gap-3.5">
          <h2 className="m-0 font-display text-[34px] font-normal">What happens next</h2>
          <ol className="m-0 list-none p-0">
            {steps.map((st) => (
              <li key={st.n} className="flex gap-4 border-t border-line py-[18px]">
                <span className="font-display text-[32px] leading-none text-gold">{st.n}</span>
                <div>
                  <div className="font-bold">{st.title}</div>
                  <div className="mt-1 text-sm leading-[1.55] text-muted">{st.description}</div>
                </div>
              </li>
            ))}
          </ol>
          {current.showVerticals && (
            <div className="border-t border-line pt-[18px]">
              <h3 className="kicker m-0 text-gold">{page.verticalsTitle.toUpperCase()}</h3>
              <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
                {page.verticals.map((v) => (
                  <li key={v} className="rounded-full border border-line px-3 py-1.5 text-sm">
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link to="/faq" className="mt-2 font-bold">
            Questions? Read the FAQ →
          </Link>
        </aside>
      </section>
    </>
  );
}

function FormPanel({ form, page }: { form: JoinForm; page: JoinContent }) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const closed = form.kind === "closed";
  const fields: FormField[] = closed
    ? [{ id: "email", label: "Email", type: "email", placeholder: "you@college.edu", required: true }]
    : [...(form.useCommonFields ? page.commonFields : []), ...form.fields];
  const fieldId = (f: FormField) => `${form.key}-${f.id}`;

  const validateOne = (el: Control) => {
    const field = fields.find((f) => f.id === el.name);
    if (!field) return;
    setErrors((prev) => {
      const next = { ...prev };
      if (el.checkValidity()) delete next[field.id];
      else next[field.id] = messageFor(el, field);
      return next;
    });
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const found: Record<string, string> = {};
    let firstInvalid: Control | null = null;
    for (const field of fields) {
      const el = formEl.elements.namedItem(field.id) as Control | null;
      if (el && !el.checkValidity()) {
        found[field.id] = messageFor(el, field);
        firstInvalid ??= el;
      }
    }
    setErrors(found);
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const data: Record<string, string> = {};
    new FormData(formEl).forEach((v, k) => {
      data[k] = String(v);
    });
    setStatus("submitting");
    const res = await submitForm(closed ? `${form.key}-notify` : form.key, data);
    if (res.ok) setStatus("success");
    else {
      setSubmitError(res.error);
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div role="status" className="flex flex-col items-start gap-3.5 py-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold">
          <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" className="stroke-graphite" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5L20 7" />
          </svg>
        </div>
        <h2 className="m-0 font-display text-[52px] font-normal leading-[0.95]">{closed ? "You're on the list" : "Application received"}</h2>
        <p className="m-0 max-w-[520px] text-[17px] leading-relaxed text-muted">
          {closed ? "We'll email you the day applications reopen." : `You'll get a confirmation by email. ${form.next}`}
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="btn-sm btn-outline mt-1.5 cursor-pointer bg-transparent">
          Fill another form
        </button>
      </div>
    );
  }

  const busy = status === "submitting";
  const renderField = (f: FormField) => {
    const id = fieldId(f);
    const err = errors[f.id];
    const common = {
      id,
      name: f.id,
      required: f.required,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `${id}-err` : undefined,
      onBlur: (e: { currentTarget: Control }) => errors[f.id] !== undefined && validateOne(e.currentTarget),
      onChange: (e: { currentTarget: Control }) => errors[f.id] !== undefined && validateOne(e.currentTarget),
      className: "field w-full",
    };
    return (
      <div key={f.id} className={`flex flex-col gap-2 ${f.type === "textarea" || closed ? "col-span-full" : ""}`}>
        <label htmlFor={id} className="text-sm font-bold">
          {f.label}
          {!f.required && <span className="font-normal text-dim"> (optional)</span>}
        </label>
        {f.type === "select" ? (
          <select {...common} defaultValue="">
            {(f.options ?? []).map((o, i) => (
              <option key={o} value={i === 0 ? "" : o} disabled={i === 0}>
                {o}
              </option>
            ))}
          </select>
        ) : f.type === "textarea" ? (
          <textarea {...common} rows={4} placeholder={f.placeholder} className="field w-full resize-y" />
        ) : (
          <input {...common} type={f.type} pattern={f.pattern} placeholder={f.placeholder} autoComplete={f.type === "email" ? "email" : f.id === "name" ? "name" : undefined} />
        )}
        {err && (
          <p id={`${id}-err`} className="m-0 text-sm font-medium text-gold-light">
            {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <p className="kicker m-0 text-gold">{form.kicker}</p>
      <h2 className="m-0 mt-2.5 font-display text-[clamp(44px,4.5vw,64px)] font-normal leading-[0.92]">{form.title}</h2>
      {closed && <p className="m-0 mt-6 text-base leading-relaxed text-muted">{page.closedText}</p>}
      <form noValidate onSubmit={onSubmit} aria-busy={busy} className="relative mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-[18px]">
        <FormGuard />
        {fields.map(renderField)}
        <div className="col-span-full mt-1.5 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy} className="btn btn-gold cursor-pointer border-0 text-base disabled:cursor-wait disabled:opacity-70">
            {busy ? "Sending…" : closed ? "Notify me" : "Submit application"}
          </button>
          <span className="text-[13px] text-dim">{page.privacyNote}</span>
        </div>
        {status === "error" && (
          <p role="alert" className="col-span-full m-0 text-sm font-bold text-gold-light">
            {submitError} Nothing was lost — please try again.
          </p>
        )}
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="col-span-full m-0 text-sm text-muted">
            Please fix the {Object.keys(errors).length === 1 ? "highlighted field" : `${Object.keys(errors).length} highlighted fields`} above.
          </p>
        )}
      </form>
    </>
  );
}
