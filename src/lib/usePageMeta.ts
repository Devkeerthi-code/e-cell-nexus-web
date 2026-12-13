import { useEffect } from "react";
import { useIsPreview } from "@/content";
import type { Media } from "@/content/schema";

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** The largest stored JPEG of a picture, or the E-Cell logo. Never a third-party link. */
export function shareImage(image: Media | undefined, origin: string): string {
  const r = image?.resolved;
  const jpg = r?.srcset && (r.status === "ok" || r.status === "stale") ? r.srcset.jpg.split(",").pop()?.trim().split(" ")[0] : undefined;
  return jpg || `${origin}/ecell-logo.png`;
}

/** Per-page <title>, meta description and Open Graph / Twitter tags. */
export function usePageMeta({ title, description, image }: { title: string; description: string; image?: Media }) {
  const og = shareImage(image, typeof window === "undefined" ? "" : window.location.origin);
  const preview = useIsPreview();
  useEffect(() => {
    if (preview) return; // the operator preview must not retitle the editor
    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", window.location.href);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("property", "og:image", og);
    setMeta("name", "twitter:image", og);
  }, [title, description, og, preview]);
}
