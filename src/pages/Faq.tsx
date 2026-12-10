import { useId, useState } from "react";
import { usePageContent } from "@/content";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { SmartLink } from "@/components/SmartLink";

export default function Faq() {
  const faq = usePageContent("faq");
  const site = usePageContent("site");
  usePageMeta(faq.meta);
  const id = useId();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<number | null>(0);

  const q = query.trim().toLowerCase();
  const items = faq.items
    .map((f, i) => ({ ...f, i }))
    .filter((f) => (cat === "All" || f.category === cat) && (!q || `${f.question} ${f.answer}`.toLowerCase().includes(q)));
  // While searching, show every matching answer.
  const isOpen = (i: number) => q.length > 1 || open === i;

  return (
    <>
      <PageHeader kicker={faq.kicker} title={faq.title} center>
        <div className="relative mx-auto mt-8 max-w-[620px]">
          <label htmlFor={`${id}-q`} className="sr-only">
            Search questions
          </label>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="absolute left-[22px] top-1/2 -mt-2.5 text-dim">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            id={`${id}-q`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={faq.searchPlaceholder}
            className="w-full rounded-full border border-line bg-panel py-[18px] pl-[54px] pr-[22px] text-base text-cream placeholder:text-dim"
          />
        </div>
      </PageHeader>

      <section className="mx-auto max-w-[900px] px-6 pt-12">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap justify-center gap-2">
          {faq.categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => {
                setCat(c);
                setOpen(null);
              }}
              className="chip"
            >
              {c}
            </button>
          ))}
        </div>

        {(cat === "All" || cat === "E-Summit") && (
          <div className="on-gold mt-7 flex flex-wrap items-center justify-between gap-3.5 rounded-[22px] bg-gold px-[26px] py-[22px] text-graphite">
            <div>
              <div className="font-display text-[30px] leading-none">{faq.summitNotice.title}</div>
              <div className="mt-1 text-[15px]">{faq.summitNotice.text}</div>
            </div>
            <SmartLink href={site.socials.instagram} className="btn-sm btn-dark">
              {faq.summitNotice.cta}
            </SmartLink>
          </div>
        )}

        <div className="mt-7 flex flex-col gap-2.5">
          {items.map((f) => {
            const expanded = isOpen(f.i);
            return (
              <div key={f.i} className="rounded-[20px] border border-line bg-panel">
                <h2 className="m-0 text-[17px]">
                  <button
                    type="button"
                    id={`${id}-q${f.i}`}
                    aria-expanded={expanded}
                    aria-controls={`${id}-a${f.i}`}
                    onClick={() => setOpen(open === f.i ? null : f.i)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3.5 border-0 bg-transparent px-6 py-[22px] text-left font-bold text-cream"
                  >
                    <span>
                      <span className="mb-1.5 block text-[11px] tracking-[0.14em] text-gold">{f.category.toUpperCase()}</span>
                      {f.question}
                    </span>
                    <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full border border-line text-gold">
                      {expanded ? "−" : "+"}
                    </span>
                  </button>
                </h2>
                <div id={`${id}-a${f.i}`} role="region" aria-labelledby={`${id}-q${f.i}`} hidden={!expanded}>
                  <p className="m-0 px-6 pb-[22px] text-base leading-[1.65] text-muted">{f.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
        {items.length === 0 && (
          <p role="status" className="m-0 mt-7 text-center text-base text-muted">
            {q ? `No questions match “${query.trim()}”. Ask us directly below.` : "No questions in this topic yet. Ask us directly below."}
          </p>
        )}
      </section>

      <section className="mx-auto max-w-[900px] px-6 pb-24 pt-[72px]">
        <div className="card flex flex-wrap items-center justify-between gap-5 rounded-[28px] p-6 md:p-9">
          <div>
            <h2 className="m-0 font-display text-[44px] font-normal leading-[0.95]">{faq.contact.title}</h2>
            <p className="m-0 mt-2 text-muted">{faq.contact.text}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={`mailto:${site.email}`} className="btn btn-cream">
              Email us
            </a>
            <SmartLink href={site.socials.instagram} className="btn btn-outline">
              DM on Instagram
            </SmartLink>
          </div>
        </div>
      </section>
    </>
  );
}
