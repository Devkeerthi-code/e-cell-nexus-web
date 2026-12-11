import type { z } from "zod";
import {
  eventsSchema,
  faqSchema,
  gallerySchema,
  homeSchema,
  joinSchema,
  kitSchema,
  programsSchema,
  siteSchema,
} from "./content-schema.ts";

// Page ids are also the operator scope ids. Keep in step with `public.pages` in the migration.
export const pageSchemas = {
  home: homeSchema,
  programs: programsSchema,
  events: eventsSchema,
  gallery: gallerySchema,
  kit: kitSchema,
  faq: faqSchema,
  join: joinSchema,
  site: siteSchema,
} as const;

export type PageId = keyof typeof pageSchemas;
export type PageContentOf<P extends PageId> = z.infer<(typeof pageSchemas)[P]>;

export const PAGE_IDS = Object.keys(pageSchemas) as PageId[];

export const PAGE_NAMES: Record<PageId, string> = {
  home: "Home",
  programs: "Programs",
  events: "Events",
  gallery: "Gallery",
  kit: "Resource Kit",
  faq: "FAQ",
  join: "Apply / Join",
  site: "Site-wide",
};

export function isPageId(value: unknown): value is PageId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(pageSchemas, value);
}

export type Role = "convener" | "editor";
export type OperatorStatus = "invited" | "active" | "disabled";

export interface OperatorScope {
  role: Role;
  scopes: readonly string[];
  status: OperatorStatus;
}

// Conveners edit every page; editors only the pages in their scopes. Disabled or invited operators edit nothing.
export function canEditPage(op: OperatorScope | null | undefined, page: string): boolean {
  if (!op || op.status !== "active" || !isPageId(page)) return false;
  return op.role === "convener" || op.scopes.includes(page);
}

export function scopeLabel(op: Pick<OperatorScope, "role" | "scopes">): string {
  if (op.role === "convener") return "Every page";
  const names = op.scopes.filter(isPageId).map((p) => PAGE_NAMES[p]);
  return names.length ? names.join(", ") : "No pages yet";
}
