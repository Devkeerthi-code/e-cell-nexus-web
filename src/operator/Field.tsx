import { useId, useState, type ReactNode } from "react";
import { blankFor, getIn, humanize, itemTitle, setIn, singular, type FormNode } from "./schema-form";
import { pathKey, type Path } from "../../supabase/functions/_shared/validate.ts";
import { callFn, OpError } from "./api";
import { useToast } from "./ui";

export interface FormCtx {
  root: unknown;
  onChange: (next: unknown) => void;
  issues: Map<string, string>;
  warnings: Map<string, string>;
  /** Paths the user has touched; issues show for these (or for everything after a publish attempt). */
  touched: Set<string>;
  touch: (key: string) => void;
  showAll: boolean;
  readOnly: boolean;
  page: string;
}

const NOUNS: Record<string, string> = { items: "item", faqs: "question", qa: "question", stops: "stop", links: "link", nav: "link" };

/** Renders one field of a generated form (recursive for objects and lists). */
export function Field({ ctx, node, path, label }: { ctx: FormCtx; node: FormNode; path: Path; label: string }) {
  const key = pathKey(path);
  const value = getIn(ctx.root, path);
  const set = (v: unknown) => ctx.onChange(setIn(ctx.root, path, v));
  const issue = ctx.showAll || ctx.touched.has(key) ? ctx.issues.get(key) : undefined;
  const warning = ctx.warnings.get(key);
  const id = useId();

  if (node.kind === "fixed") return null;

  if (node.kind === "object") {
    if (node.optional && value === undefined) {
      return (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line p-4">
          <span className="font-bold">{label}</span>
          {!ctx.readOnly && (
            <button type="button" onClick={() => set(blankFor({ ...node, optional: false }))} className="btn-sm btn-outline cursor-pointer bg-transparent">
              + Add {label.toLowerCase()}
            </button>
          )}
        </div>
      );
    }
    return (
      <fieldset className="m-0 flex flex-col gap-4 rounded-2xl border border-line p-4">
        <legend className="px-1.5 text-sm font-bold">{label}</legend>
        {node.fields.map((f) => (
          <Field key={f.key} ctx={ctx} node={f.node} path={[...path, f.key]} label={f.label} />
        ))}
        {node.optional && !ctx.readOnly && (
          <button type="button" onClick={() => set(undefined)} className="cursor-pointer self-start border-0 bg-transparent p-0 text-sm text-danger underline">
            Remove {label.toLowerCase()}
          </button>
        )}
        {issue && <Msg id={`${id}-err`} tone="error">{issue}</Msg>}
      </fieldset>
    );
  }

  if (node.kind === "list") return <ListField ctx={ctx} node={node} path={path} label={label} />;

  if (node.kind === "image") return <ImageField ctx={ctx} path={path} label={label} />;

  const describedBy = [issue && `${id}-err`, warning && `${id}-warn`].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    disabled: ctx.readOnly,
    "aria-invalid": issue ? true : undefined,
    "aria-describedby": describedBy,
    onBlur: () => ctx.touch(key),
    className: "field w-full",
  };

  let control: ReactNode;
  switch (node.kind) {
    case "text":
    case "long":
    case "url":
    case "email": {
      const s = typeof value === "string" ? value : "";
      const props = {
        ...common,
        value: s,
        onChange: (e: { target: { value: string } }) => set(e.target.value),
        placeholder: node.kind === "url" ? "https://" : undefined,
      };
      control = (
        <>
          {node.kind === "long" ? <textarea {...props} rows={4} className="field w-full resize-y" /> : <input {...props} type={node.kind === "email" ? "email" : node.kind === "url" ? "url" : "text"} />}
          {node.max !== null && (
            <span className={`self-end text-xs ${s.length > node.max ? "text-danger" : "text-dim"}`}>
              {s.length} / {node.max}
            </span>
          )}
        </>
      );
      break;
    }
    case "date":
      control = <input {...common} type="date" value={typeof value === "string" ? value : ""} onChange={(e) => set(e.target.value)} />;
      break;
    case "number":
      control = (
        <input
          {...common}
          type="number"
          min={node.min ?? undefined}
          max={node.max ?? undefined}
          value={typeof value === "number" ? value : ""}
          onChange={(e) => set(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      );
      break;
    case "select":
      control = (
        <select {...common} value={typeof value === "string" ? value : ""} onChange={(e) => set(e.target.value)}>
          {node.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    case "boolean":
      return (
        <label className="flex items-center gap-2.5 text-sm font-bold">
          <input type="checkbox" disabled={ctx.readOnly} checked={value === true} onChange={(e) => set(e.target.checked)} />
          {label}
        </label>
      );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {node.optional && <span className="font-normal text-dim"> (optional)</span>}
      </label>
      {control}
      {issue && <Msg id={`${id}-err`} tone="error">{issue}</Msg>}
      {warning && <Msg id={`${id}-warn`} tone="warn">{warning}</Msg>}
    </div>
  );
}

function Msg({ id, tone, children }: { id: string; tone: "error" | "warn"; children: ReactNode }) {
  return (
    <p id={id} className={`m-0 text-sm font-medium ${tone === "error" ? "text-danger" : "text-gold-light"}`}>
      {children}
    </p>
  );
}

function ListField({ ctx, node, path, label }: { ctx: FormCtx; node: Extract<FormNode, { kind: "list" }>; path: Path; label: string }) {
  const toast = useToast();
  const items = (getIn(ctx.root, path) as unknown[] | undefined) ?? [];
  const key = pathKey(path);
  const last = path[path.length - 1];
  const noun = NOUNS[String(last)] ?? humanize(singular(String(last))).toLowerCase();
  const fixed = node.max !== null && node.min === node.max;
  const full = node.max !== null && items.length >= node.max;
  const issue = ctx.showAll || ctx.touched.has(key) ? ctx.issues.get(key) : undefined;
  const set = (next: unknown[]) => ctx.onChange(setIn(ctx.root, path, next));
  const [open, setOpen] = useState<number | null>(null);

  const move = (i: number, d: -1 | 1) => {
    const next = items.slice();
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set(next);
    setOpen(i + d);
  };
  const remove = (i: number) => {
    const before = ctx.root;
    const title = itemTitle(items[i]);
    set(items.filter((_, j) => j !== i));
    ctx.touch(key);
    toast({ text: `Deleted ${title ? `“${title.slice(0, 40)}”` : `${noun} ${i + 1}`}`, undo: () => ctx.onChange(before) });
  };

  return (
    <fieldset className="m-0 flex flex-col gap-2.5 rounded-2xl border border-line p-4">
      <legend className="px-1.5 text-sm font-bold">{label}</legend>
      {fixed && String(path[0]) === "milestones" && <p className="m-0 text-sm text-muted">The dial has exactly six stops — edit them, you can't add or remove any.</p>}
      {items.map((item, i) => {
        const title = itemTitle(item) || `${humanize(noun)} ${i + 1}`;
        const expanded = open === i || node.item.kind !== "object";
        return (
          <div key={i} className="rounded-xl border border-line-soft bg-ghost">
            <div className="flex items-center gap-2 px-3 py-2">
              {node.item.kind === "object" ? (
                <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : i)} className="flex-1 cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-cream">
                  {title}
                </button>
              ) : (
                <div className="flex-1">
                  <Field ctx={ctx} node={node.item} path={[...path, i]} label={`${humanize(noun)} ${i + 1}`} />
                </div>
              )}
              {!ctx.readOnly && (
                <span className="flex gap-1">
                  <IconBtn label={`Move ${title} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</IconBtn>
                  <IconBtn label={`Move ${title} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</IconBtn>
                  {!fixed && (
                    <IconBtn label={`Delete ${title}`} disabled={items.length <= node.min} onClick={() => remove(i)}>
                      ×
                    </IconBtn>
                  )}
                </span>
              )}
            </div>
            {expanded && node.item.kind === "object" && (
              <div className="border-t border-line-soft p-3">
                <Field ctx={ctx} node={node.item} path={[...path, i]} label={title} />
              </div>
            )}
          </div>
        );
      })}
      {!fixed && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!ctx.readOnly && (
            <button
              type="button"
              disabled={full}
              onClick={() => {
                set([...items, blankFor(node.item)]);
                setOpen(items.length);
              }}
              className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-50"
            >
              + Add {noun}
            </button>
          )}
          {node.max !== null && (
            <span className={`text-xs ${full ? "text-gold-light" : "text-dim"}`}>
              {full ? `Limit reached — ${node.max} is the most this section can show.` : `${items.length} of ${node.max} used`}
            </span>
          )}
        </div>
      )}
      {issue && <p className="m-0 text-sm font-medium text-danger">{issue}</p>}
    </fieldset>
  );
}

function IconBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="h-8 w-8 cursor-pointer rounded-full border border-line bg-transparent text-cream disabled:opacity-30">
      {children}
    </button>
  );
}

function ImageField({ ctx, path, label }: { ctx: FormCtx; path: Path; label: string }) {
  const id = useId();
  const parent = path.slice(0, -1);
  const imgKey = String(path[path.length - 1]);
  const altPath = [...parent, `${imgKey}Alt`];
  const url = getIn(ctx.root, path) as string | undefined;
  const alt = (getIn(ctx.root, altPath) as string | undefined) ?? "";
  const [altDraft, setAltDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const altIssue = ctx.issues.get(pathKey(altPath));

  const upload = async (file: File) => {
    setErr("");
    if (!altDraft.trim() && !alt.trim()) return setErr("Describe the image first — alt text is required.");
    if (file.size > 5 * 1024 * 1024) return setErr(`“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB — the limit is 5 MB.`);
    const form = new FormData();
    form.append("file", file);
    form.append("alt", altDraft.trim() || alt);
    form.append("page", ctx.page);
    setBusy(true);
    try {
      const res = await callFn<{ url: string; alt: string }>("upload-image", form);
      ctx.onChange(setIn(setIn(ctx.root, path, res.url), altPath, res.alt));
      setAltDraft("");
    } catch (e) {
      setErr(e instanceof OpError ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {url && <img src={url} alt={alt} className="max-h-32 w-auto self-start rounded-lg" />}
      <label htmlFor={`${id}-alt`} className="text-xs text-muted">
        Alt text — what the image shows, for screen readers
      </label>
      <input
        id={`${id}-alt`}
        className="field w-full"
        disabled={ctx.readOnly}
        value={url ? alt : altDraft}
        onChange={(e) => (url ? ctx.onChange(setIn(ctx.root, altPath, e.target.value)) : setAltDraft(e.target.value))}
      />
      {!ctx.readOnly && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-sm btn-outline cursor-pointer">
            {busy ? "Uploading…" : url ? "Replace image" : "Upload image"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          </label>
          {url && (
            <button type="button" onClick={() => ctx.onChange(setIn(setIn(ctx.root, path, undefined), altPath, undefined))} className="cursor-pointer border-0 bg-transparent text-sm text-danger underline">
              Remove
            </button>
          )}
          <span className="text-xs text-dim">JPG, PNG or WebP, up to 5 MB. Location data is removed.</span>
        </div>
      )}
      {(err || altIssue) && <p className="m-0 text-sm font-medium text-danger">{err || altIssue}</p>}
    </div>
  );
}
