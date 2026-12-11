// Deno only. Content checks shared by save-draft, publish, submit-for-review and approve.
import { HttpError } from "./gateway.ts";
import type { PageId } from "./pages.ts";
import { stripHtml, validateContent, type Issue } from "./validate.ts";

// Plain text only, then the same zod schema the public site uses. Throws 422 with every issue.
export function cleanAndValidate(page: PageId, content: unknown): unknown {
  if (!content || typeof content !== "object" || Array.isArray(content)) throw new HttpError("bad_request", "Content must be an object.");
  const clean = stripHtml(content);
  const result = validateContent(page, clean);
  if (!result.ok) throw new HttpError("invalid_content", `${result.issues.length} things need fixing before this can go live.`, { issues: result.issues });
  return result.data;
}

// Drafts are private work in progress: stored even when incomplete, but always plain text, and the issues are returned.
export function cleanDraft(page: PageId, content: unknown): { clean: unknown; issues: Issue[] } {
  if (!content || typeof content !== "object" || Array.isArray(content)) throw new HttpError("bad_request", "Content must be an object.");
  const clean = stripHtml(content);
  const result = validateContent(page, clean);
  return { clean, issues: result.ok ? [] : result.issues };
}

export function summaryOf(value: unknown, fallback: string): string {
  const s = typeof value === "string" ? stripHtml(value).trim().slice(0, 200) : "";
  return s || fallback;
}
