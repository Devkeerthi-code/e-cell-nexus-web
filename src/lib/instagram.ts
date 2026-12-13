import { getPageContent } from "@/content";
import { gallerySchema, type GalleryContent } from "@/content/schema";
import { supabase } from "@/lib/supabase";

export type InstagramPost = GalleryContent["instagram"]["posts"][number];

/**
 * The latest posts from @ecell_rvce, from the instagram-feed function (Graph API, cached 30 minutes
 * server-side). Falls back to the static list in the gallery content on any error.
 */
export async function getInstagramPosts(limit = 8): Promise<InstagramPost[]> {
  const fallback = async () => (await getPageContent("gallery")).instagram.posts.slice(0, limit);
  if (!supabase) return fallback();
  try {
    const { data } = await supabase.functions.invoke<{ posts: unknown }>("instagram-feed", { method: "GET" });
    // Same schema as the gallery content: every picture points at our own bucket, never Instagram's CDN.
    const posts = gallerySchema.shape.instagram.shape.posts.safeParse(data?.posts);
    return posts.success && posts.data.length ? posts.data.slice(0, limit) : fallback();
  } catch {
    return fallback();
  }
}
