import type { ZodIssue } from "zod";
import { IMAGE_KEYS } from "./content-schema.ts";
import { pageSchemas, type PageId } from "./pages.ts";

export type Path = (string | number)[];
export interface Issue {
  path: Path;
  message: string;
}

export const pathKey = (path: Path): string => path.join(".");

const TAG = /<[^>]+>/;
const TAGS = /<[^>]*>/g;

// Text is stored as plain text and never rendered as HTML. Removes tags and leftover angle brackets everywhere.
export function stripHtml<T>(value: T): T {
  if (typeof value === "string") return value.replace(TAGS, "").replace(/[<>]/g, "") as T;
  if (Array.isArray(value)) return value.map((v) => stripHtml(v)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = stripHtml(v);
    return out as T;
  }
  return value;
}

function valueAt(root: unknown, path: Path): unknown {
  let cur: unknown = root;
  for (const p of path) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string | number, unknown>)[p];
  }
  return cur;
}

// Same wording as checkField() in the approved operator design.
export function friendlyMessage(issue: ZodIssue, root: unknown): string {
  const value = valueAt(root, issue.path);
  switch (issue.code) {
    case "invalid_type":
      if (issue.received === "undefined" || issue.received === "null") return "This can’t be empty.";
      if (issue.expected === "integer") return "Use a whole number.";
      if (issue.expected === "number") return "Enter a number.";
      return "This value isn’t the right kind.";
    case "too_small":
      if (issue.type === "string") return "This can’t be empty.";
      if (issue.type === "array") return issue.exact ? `Exactly ${issue.minimum} are needed.` : `At least ${issue.minimum} ${Number(issue.minimum) === 1 ? "is" : "are"} needed.`;
      if (issue.type === "number") return `Choose a whole number from ${issue.minimum} or more.`;
      return issue.message;
    case "too_big":
      if (issue.type === "string") return `Too long — ${typeof value === "string" ? value.length : "?"} of ${issue.maximum} characters.`;
      if (issue.type === "array") return issue.exact ? `Exactly ${issue.maximum} are needed.` : `${issue.maximum} at most keeps the page fast.`;
      if (issue.type === "number") return `Choose a whole number up to ${issue.maximum}.`;
      return issue.message;
    case "invalid_string":
      if (issue.validation === "url" || (typeof issue.validation === "object" && "startsWith" in issue.validation)) return "Use a full link that starts with https://";
      if (issue.validation === "email") return "That doesn’t look like an email address.";
      if (issue.validation === "regex") return issue.message === "Use YYYY-MM-DD" ? "Pick a date." : issue.message;
      return issue.message;
    case "invalid_enum_value":
      return "Choose one of the options.";
    case "invalid_union":
      return "Pick a date, or leave it empty.";
    case "invalid_literal":
      return "This line can’t be changed.";
    default:
      return issue.message;
  }
}

function altIssues(value: unknown, path: Path, out: Issue[]): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => altIssues(v, [...path, i], out));
    return;
  }
  if (!value || typeof value !== "object") return;
  const obj = value as Record<string, unknown>;
  for (const key of IMAGE_KEYS) {
    const src = obj[key];
    const altText = obj[`${key}Alt`];
    if (typeof src === "string" && src.trim() && !(typeof altText === "string" && altText.trim())) {
      out.push({ path: [...path, `${key}Alt`], message: "Add alt text so screen readers can describe this image." });
    }
  }
  for (const [k, v] of Object.entries(obj)) altIssues(v, [...path, k], out);
}

export type ValidationResult<P extends PageId> =
  | { ok: true; data: import("zod").infer<(typeof pageSchemas)[P]>; issues: [] }
  | { ok: false; issues: Issue[] };

// Runs in the editor (inline errors) and in every Edge Function that writes content.
export function validateContent<P extends PageId>(page: P, content: unknown): ValidationResult<P> {
  const issues: Issue[] = [];
  const parsed = pageSchemas[page].safeParse(content);
  if (!parsed.success) for (const i of parsed.error.issues) issues.push({ path: i.path, message: friendlyMessage(i, content) });
  altIssues(content, [], issues);
  if (issues.length || !parsed.success) return { ok: false, issues };
  return { ok: true, data: parsed.data as import("zod").infer<(typeof pageSchemas)[P]>, issues: [] };
}

// Warnings never block publishing.
export function contentWarnings(page: PageId, content: unknown, today: string): Issue[] {
  const out: Issue[] = [];
  const walk = (v: unknown, path: Path) => {
    if (typeof v === "string") {
      if (TAG.test(v)) out.push({ path, message: "HTML and code are stripped out when published — only plain text goes live." });
      else if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v < today) {
        const auto = page === "events" && path[0] === "items";
        out.push({ path, message: auto ? "This date has passed — it will move to the past list automatically." : "This date has passed." });
      }
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i]));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, [...path, k]);
  };
  walk(content, []);
  return out;
}
