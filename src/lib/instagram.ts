import { getPageContent } from "@/content";
import type { GalleryContent } from "@/content/schema";

export type InstagramPost = GalleryContent["instagram"]["posts"][number];

/**
 * The latest posts from @ecell_rvce.
 * Phase 1: the static list in the gallery content. Phase 2: an Instagram Graph API fetch, cached server-side,
 * that falls back to this static list.
 */
export async function getInstagramPosts(limit = 8): Promise<InstagramPost[]> {
  const gallery = await getPageContent("gallery");
  return gallery.instagram.posts.slice(0, limit);
}
