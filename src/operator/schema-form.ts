import { z } from "zod";
import { IMAGE_KEYS } from "../../supabase/functions/_shared/content-schema.ts";

// Turns a page's zod schema into a description the editor renders as a form. No per-page form code.
export type FormNode =
  | { kind: "object"; fields: FieldDef[]; optional: boolean }
  | { kind: "list"; item: FormNode; min: number; max: number | null; optional: boolean }
  | { kind: "text" | "long" | "url" | "email"; max: number | null; optional: boolean }
  | { kind: "date"; optional: boolean; allowEmpty: boolean }
  | { kind: "number"; min: number | null; max: number | null; optional: boolean }
  | { kind: "select"; options: string[]; optional: boolean }
  | { kind: "boolean"; optional: boolean }
  | { kind: "image"; optional: boolean }
  | { kind: "fixed"; value: unknown; optional: boolean };

export interface FieldDef {
  key: string;
  label: string;
  node: FormNode;
}

const LONG_AT = 300;

const LABELS: Record<string, string> = {
  href: "Link",
  url: "Link",
  cta: "Button label",
  primaryCta: "Main button",
  secondaryCta: "Second button",
  allLink: "“All” link",
  joinCta: "Join button",
  kicker: "Small line above",
  iso: "Date",
  days: "Number of days",
  startDate: "Starts on",
  meta: "Search & sharing",
  q: "Question",
  a: "Answer",
  numeral: "Numeral",
  from: "Show from",
  until: "Show until",
  ticker: "Announcement bar",
};

export function humanize(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function stringChecks(t: z.ZodString) {
  const checks = t._def.checks;
  const max = checks.find((c) => c.kind === "max") as { value: number } | undefined;
  return {
    max: max?.value ?? null,
    url: checks.some((c) => c.kind === "url"),
    email: checks.some((c) => c.kind === "email"),
    date: checks.some((c) => c.kind === "regex" && String((c as { regex: RegExp }).regex) === String(/^\d{4}-\d{2}-\d{2}$/)),
  };
}

export function describe(schema: z.ZodTypeAny, key = "", optional = false): FormNode {
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable) return describe(schema.unwrap(), key, true);
  if (schema instanceof z.ZodDefault) return describe(schema._def.innerType, key, optional);
  if (schema instanceof z.ZodEffects) return describe(schema._def.schema, key, optional);

  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, z.ZodTypeAny>;
    const keys = Object.keys(shape);
    const fields: FieldDef[] = [];
    for (const k of keys) {
      // `<image>Alt` is edited together with its image.
      if (k.endsWith("Alt") && (IMAGE_KEYS as readonly string[]).includes(k.slice(0, -3)) && keys.includes(k.slice(0, -3))) continue;
      const node = (IMAGE_KEYS as readonly string[]).includes(k) && keys.includes(`${k}Alt`) ? ({ kind: "image", optional: true } as const) : describe(shape[k], k);
      fields.push({ key: k, label: humanize(k), node });
    }
    return { kind: "object", fields, optional };
  }
  if (schema instanceof z.ZodArray) {
    const d = schema._def;
    const exact = d.exactLength?.value ?? null;
    return { kind: "list", item: describe(d.type), min: exact ?? d.minLength?.value ?? 0, max: exact ?? d.maxLength?.value ?? null, optional };
  }
  if (schema instanceof z.ZodString) {
    const c = stringChecks(schema);
    if (c.date) return { kind: "date", optional, allowEmpty: false };
    if (c.url) return { kind: "url", max: c.max, optional };
    if (c.email) return { kind: "email", max: c.max, optional };
    return { kind: c.max !== null && c.max >= LONG_AT ? "long" : "text", max: c.max, optional };
  }
  if (schema instanceof z.ZodUnion) {
    // isoDate | "" — a date that may be left empty
    const opts = schema._def.options as z.ZodTypeAny[];
    const date = opts.find((o) => o instanceof z.ZodString && stringChecks(o).date);
    if (date && opts.some((o) => o instanceof z.ZodLiteral && o.value === "")) return { kind: "date", optional, allowEmpty: true };
    return describe(opts[0], key, optional);
  }
  if (schema instanceof z.ZodNumber) {
    const checks = schema._def.checks;
    const min = checks.find((c) => c.kind === "min") as { value: number } | undefined;
    const max = checks.find((c) => c.kind === "max") as { value: number } | undefined;
    return { kind: "number", min: min?.value ?? null, max: max?.value ?? null, optional };
  }
  if (schema instanceof z.ZodEnum) return { kind: "select", options: [...(schema.options as string[])], optional };
  if (schema instanceof z.ZodBoolean) return { kind: "boolean", optional };
  if (schema instanceof z.ZodLiteral) return { kind: "fixed", value: schema.value, optional };
  return { kind: "text", max: null, optional };
}

// A new, empty list item (or field) that has the right shape.
export function blankFor(node: FormNode): unknown {
  switch (node.kind) {
    case "object": {
      const out: Record<string, unknown> = {};
      for (const f of node.fields) if (!f.node.optional) out[f.key] = blankFor(f.node);
      return out;
    }
    case "list":
      return Array.from({ length: node.min }, () => blankFor(node.item));
    case "number":
      return node.min ?? 0;
    case "select":
      return node.options[0];
    case "boolean":
      return false;
    case "fixed":
      return node.value;
    case "image":
      return undefined;
    default:
      return "";
  }
}

const TITLE_KEYS = ["title", "name", "question", "label", "text", "year", "value", "id", "key"];

export function itemTitle(item: unknown): string {
  if (typeof item === "string") return item.trim();
  if (item && typeof item === "object") {
    for (const k of TITLE_KEYS) {
      const v = (item as Record<string, unknown>)[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return "";
}

export function singular(key: string): string {
  if (key.endsWith("ies")) return `${key.slice(0, -3)}y`;
  if (key.endsWith("s") && !key.endsWith("ss")) return key.slice(0, -1);
  return key;
}

type Json = unknown;
// Immutable set at a path.
export function setIn(root: Json, path: (string | number)[], value: Json): Json {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = root.slice();
    copy[head as number] = setIn(copy[head as number], rest, value);
    return copy;
  }
  const obj = (root && typeof root === "object" ? root : {}) as Record<string, Json>;
  const next = { ...obj };
  const child = setIn(obj[head as string], rest, value);
  if (child === undefined) delete next[head as string];
  else next[head as string] = child;
  return next;
}

export function getIn(root: Json, path: (string | number)[]): Json {
  let cur = root;
  for (const p of path) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string | number, Json>)[p];
  }
  return cur;
}
