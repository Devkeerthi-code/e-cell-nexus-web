import { downloadIcs, googleCalendarUrl, icsFile } from "@/lib/dates";
import { SmartLink } from "@/components/SmartLink";
import { useToast } from "@/components/Toast";
import { cn } from "@/lib/utils";
import { copyText } from "@/lib/clipboard";

/** Phones get the system share sheet; desktops copy the link. */
export function ShareButton({ title, url, className }: { title: string; url: string; className?: string }) {
  const toast = useToast();
  const share = async () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    toast((await copyText(url)) ? { text: "Link copied" } : { text: "Couldn't copy — the link is in the address bar.", tone: "error" });
  };
  return (
    <button type="button" onClick={() => void share()} className={cn("cursor-pointer bg-transparent", className ?? "btn-sm btn-outline")} aria-label={`Share ${title}`}>
      Share
    </button>
  );
}

/** Calendar export (Google link, .ics for Apple and Outlook, both in IST) and sharing for one event. */
export function EventActions({ title, iso, days, location, url, dark }: { title: string; iso?: string; days: number; location: string; url: string; dark?: boolean }) {
  const name = `${title} · E-Cell RVCE`;
  const google = iso ? googleCalendarUrl(name, iso, days, location) : null;
  const ics = iso ? icsFile(name, iso, days, location, url) : null;
  const btn = dark ? "btn-sm btn-outline-dark" : "btn-sm btn-outline";
  return (
    <>
      {google && (
        <SmartLink href={google} className={btn} aria-label={`Add ${title} to Google Calendar`}>
          + Google Calendar
        </SmartLink>
      )}
      {ics && (
        <button type="button" onClick={() => downloadIcs(title, ics)} className={cn(btn, "cursor-pointer bg-transparent")} aria-label={`Download ${title} for Apple Calendar or Outlook`}>
          + Apple / Outlook
        </button>
      )}
      <ShareButton title={title} url={url} className={btn} />
    </>
  );
}
