import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { usePageContent } from "@/content";
import { opportunityTypes, type KitContent } from "@/content/schema";
import { submitForm } from "@/lib/forms";
import { FormGuard } from "@/components/FormGuard";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { SmartImage } from "@/components/SmartImage";
import { SmartLink } from "@/components/SmartLink";
import { TabList } from "@/components/TabList";
import { panelId, tabId } from "@/components/tabIds";

type TabKey = "blogs" | "resources" | "opps" | "mentors" | "news";
const OPP_FILTERS = ["All", ...opportunityTypes] as const;

export default function Kit() {
  const page = usePageContent("kit");
  const site = usePageContent("site");
  usePageMeta(page.meta);
  const [tab, setTab] = useState<TabKey>("blogs");

  const resourceCount = page.resourceGroups.reduce((n, g) => n + g.items.length, 0);
  const tabs: { key: TabKey; label: string; count: string }[] = [
    { key: "blogs", label: "Blogs", count: String(page.blogs.length + (page.featured ? 1 : 0)) },
    { key: "resources", label: "Resources", count: `${resourceCount} soon` },
    { key: "opps", label: "Opportunity board", count: `${page.opportunities.length} listed` },
    { key: "mentors", label: "Mentors", count: String(page.mentors.length) },
    { key: "news", label: "Newsletter", count: page.newsletter.issues.length ? `${page.newsletter.issues.length} issue${page.newsletter.issues.length === 1 ? "" : "s"}` : "" },
  ];

  return (
    <>
      <PageHeader
        kicker={page.kicker}
        title={
          <>
            {page.title} <span className="text-gold">{page.accent}</span>
          </>
        }
        lead={page.lead}
        after={
          <TabList
            label="Resource Kit sections"
            idPrefix="kit"
            selected={tab}
            onSelect={(k) => setTab(k as TabKey)}
            className="no-scrollbar mx-auto -mt-10 flex max-w-page gap-1 overflow-x-auto px-6 pb-4"
            tabClassName={(on) =>
              `flex-none cursor-pointer whitespace-nowrap border-0 border-b-[3px] bg-transparent px-5 py-4 text-[15px] font-bold ${on ? "border-gold text-cream" : "border-transparent text-muted"}`
            }
            tabs={tabs.map((t) => ({
              key: t.key,
              content: (
                <>
                  {t.label}
                  {t.count && <span className="ml-2 text-xs text-dim">{t.count}</span>}
                </>
              ),
            }))}
          />
        }
      />

      <div role="tabpanel" id={panelId("kit")} aria-labelledby={tabId("kit", tab)} className="mx-auto max-w-page px-6 pb-24 pt-14">
        {tab === "blogs" && <Blogs page={page} />}
        {tab === "resources" && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-6">
            {page.resourceGroups.map((g) => (
              <div key={g.title} className="card p-7">
                <h2 className="m-0 font-display text-4xl font-normal">{g.title}</h2>
                <p className="m-0 mt-1.5 text-sm text-muted">{g.description}</p>
                <ul className="m-0 mt-[18px] list-none p-0">
                  {g.items.map((it) => (
                    <li key={it.title} className="flex items-center justify-between gap-3 border-t border-line-soft py-3.5">
                      <span className="font-medium">{it.title}</span>
                      <span className="flex-none rounded-full border border-line px-2.5 py-1 text-[11px] font-bold text-dim">{it.format} · SOON</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {tab === "opps" && <Opportunities page={page} handle={site.instagramHandle} instagram={site.socials.instagram} />}
        {tab === "mentors" && (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-[18px] p-0">
            {page.mentors.map((m, i) => (
              <li key={i} className="card flex flex-col gap-3 p-6">
                <div className="flex items-center gap-3.5">
                  <SmartImage media={m.media} variant="avatar" alt={m.media?.alt || ""} fallback={{ kind: "person", name: m.name }} sizes="56px" className="!w-14 flex-none border border-gold" />
                  <div className="min-w-0">
                    <h2 className="m-0 break-words font-display text-[28px] font-normal leading-none">{m.name}</h2>
                    <div className="mt-0.5 text-sm text-muted">{m.role}</div>
                  </div>
                </div>
                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                  {m.tags.map((t) => (
                    <li key={t} className="rounded-full border border-line px-2.5 py-1 text-xs">
                      {t}
                    </li>
                  ))}
                </ul>
                <Link to="/join?form=pitch" className="btn-sm btn-gold mt-auto self-start">
                  Request a session
                </Link>
              </li>
            ))}
          </ul>
        )}
        {tab === "news" && <Newsletter page={page} />}
      </div>
    </>
  );
}

type PageProps = { page: KitContent };

function Blogs({ page }: PageProps) {
  const f = page.featured;
  if (!f && page.blogs.length === 0) return <p className="m-0 text-muted">No posts yet.</p>;
  return (
    <>
      {f && (
        <article className="flex flex-wrap items-center gap-8 rounded-[28px] border border-line bg-panel p-7">
          <div className="min-w-0 flex-[1_1_380px]">
            <SmartImage media={f.media} variant="cover" fallback={{ kind: "poster", title: f.title, date: f.meta }} sizes="(min-width: 1024px) 560px, 90vw" className="rounded-[18px]" />
          </div>
          <div className="min-w-0 flex-[1_1_380px]">
            <span className="text-xs font-bold tracking-[0.12em] text-gold">{f.label}</span>
            <h2 className="m-0 mt-2.5 font-display text-[clamp(40px,4vw,56px)] font-normal leading-[0.95]">{f.title}</h2>
            <p className="m-0 mt-3 text-base leading-relaxed text-muted">{f.description}</p>
            <div className="mt-3.5 text-sm text-dim">{f.meta}</div>
            <SmartLink href={f.url} className="btn-sm btn-cream mt-5">
              Read on Instagram
            </SmartLink>
          </div>
        </article>
      )}
      <ul className="m-0 mt-6 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[18px] p-0">
        {page.blogs.map((b) => (
          <li key={b.url} className="flex">
            <SmartLink href={b.url} className="flex w-full flex-col gap-2.5 overflow-hidden rounded-[22px] border border-line bg-panel p-6 no-underline">
              {b.media && b.media.source.kind !== "none" && (
                <SmartImage media={b.media} variant="cover" insideLink alt="" fallback={{ kind: "poster", title: b.title, date: b.category }} sizes="(min-width: 768px) 30vw, 90vw" className="-mx-6 -mt-6 mb-1.5 !w-[calc(100%+3rem)]" />
              )}
              <span className="text-xs font-bold tracking-[0.12em] text-gold">{b.category}</span>
              <span className="font-display text-[30px] leading-none">{b.title}</span>
              <span className="mt-auto text-sm text-dim">{b.meta}</span>
            </SmartLink>
          </li>
        ))}
      </ul>
    </>
  );
}

function Opportunities({ page, handle, instagram }: PageProps & { handle: string; instagram: string }) {
  const [filter, setFilter] = useState<(typeof OPP_FILTERS)[number]>("All");
  const list = page.opportunities.filter((o) => filter === "All" || o.type === filter);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filter opportunities" className="flex flex-wrap gap-2">
          {OPP_FILTERS.map((t) => (
            <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)} className="chip">
              {t}
            </button>
          ))}
        </div>
        <Link to="/join?form=partner" className="font-bold">
          {page.postOpportunityLabel}
        </Link>
      </div>
      <ul className="m-0 mt-6 list-none border-t border-line p-0">
        {list.map((o) => (
          <li key={o.title} className="flex flex-wrap items-center gap-x-7 gap-y-3.5 border-b border-line py-[22px]">
            <div className="min-w-0 flex-[2_1_320px]">
              <h2 className="m-0 break-words font-display text-[30px] font-normal leading-none">{o.title}</h2>
              <div className="mt-1 text-sm text-muted">{o.org}</div>
            </div>
            <span className="flex-none rounded-full border border-line bg-panel px-3 py-[5px] text-xs font-bold">{o.type}</span>
            <div className="flex-[1_1_140px]">
              <div className="text-[11px] font-bold tracking-[0.12em] text-dim">DEADLINE</div>
              <div className="mt-0.5 font-bold text-gold">{o.due}</div>
            </div>
            {o.url ? (
              <SmartLink href={o.url} className="btn-sm btn-cream">
                Apply
              </SmartLink>
            ) : (
              <span className="text-[13px] text-dim">Link on announcement</span>
            )}
          </li>
        ))}
      </ul>
      {list.length === 0 && (
        <p role="status" className="m-0 py-7 text-muted">
          {page.oppsEmptyText} <SmartLink href={instagram}>Follow {handle}</SmartLink>
        </p>
      )}
    </>
  );
}

function Newsletter({ page }: PageProps) {
  const id = useId();
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const n = page.newsletter;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data: Record<string, string> = {};
    new FormData(e.currentTarget).forEach((v, k) => {
      data[k] = String(v);
    });
    setStatus("submitting");
    const res = await submitForm("newsletter", data);
    if (res.ok) setStatus("success");
    else {
      setError(res.error);
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-wrap gap-10">
      <div className="on-gold flex-[1_1_360px] rounded-[28px] bg-gold p-6 text-graphite md:p-9">
        <h2 className="m-0 font-display text-[56px] font-normal leading-[0.92]">{n.title}</h2>
        <p className="m-0 mt-2.5 text-base leading-relaxed">{n.text}</p>
        {status === "success" ? (
          <p role="status" className="m-0 mt-5 font-bold">
            {n.success}
          </p>
        ) : (
          <form onSubmit={onSubmit} className="relative mt-5 flex flex-wrap gap-2.5">
            <FormGuard />
            <label htmlFor={`${id}-email`} className="sr-only">
              Email
            </label>
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@rvce.edu.in"
              className="min-w-0 flex-[1_1_200px] rounded-full border-0 bg-cream px-[18px] py-[15px] text-base text-graphite placeholder:text-graphite/60"
            />
            <button type="submit" disabled={status === "submitting"} className="btn btn-dark cursor-pointer border-0 disabled:opacity-70">
              {status === "submitting" ? "Subscribing…" : "Subscribe"}
            </button>
            {status === "error" && (
              <p role="alert" className="m-0 w-full font-bold">
                {error} Please try again.
              </p>
            )}
          </form>
        )}
      </div>
      <div className="flex-[1_1_360px]">
        <h3 className="kicker m-0 text-muted">{n.issuesTitle}</h3>
        {n.issues.length > 0 ? (
          <ul className="m-0 mt-3 list-none p-0">
            {n.issues.map((iss) => (
              <li key={iss} className="flex justify-between border-t border-line py-4">
                <span className="font-medium">{iss}</span>
                <span className="font-bold text-dim">Soon</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 mt-3 text-muted">No issues yet — the first one is on its way.</p>
        )}
      </div>
    </div>
  );
}
