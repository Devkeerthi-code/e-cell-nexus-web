import { useEffect } from "react";
import { useIsPreview } from "@/content";

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Per-page <title>, meta description and Open Graph / Twitter tags. */
export function usePageMeta({ title, description }: { title: string; description: string }) {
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
  }, [title, description, preview]);
}
