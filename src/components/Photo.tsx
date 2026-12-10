import { cn } from "@/lib/utils";

type Props = {
  src?: string;
  alt: string;
  /** Shown in the placeholder until a real photo exists, e.g. "[Cover]". */
  placeholder: string;
  /** Must fix the box size or aspect ratio (e.g. "aspect-square") so nothing shifts when the image loads. */
  className: string;
};

/** A lazy-loaded image in a fixed-ratio box, or a labelled placeholder of the same size when there is no photo yet. */
export function Photo({ src, alt, placeholder, className }: Props) {
  if (src) {
    return <img src={src} alt={alt} loading="lazy" decoding="async" className={cn("block object-cover", className)} />;
  }
  return (
    <div role="img" aria-label={alt} className={cn("flex items-center justify-center bg-raised text-[13px] text-dim", className)}>
      <span aria-hidden="true">{placeholder}</span>
    </div>
  );
}
