import { useState } from "react";
import { Link } from "react-router-dom";
import { usePageContent } from "@/content";
import type { ProgramsContent } from "@/content/schema";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { SmartLink } from "@/components/SmartLink";
import { TabList } from "@/components/TabList";
import { panelId, tabId } from "@/components/tabIds";

type Status = ProgramsContent["stages"][number]["programs"][number]["status"];
const BADGE: Record<Status, string> = {
  Open: "bg-gold text-graphite",
  Rolling: "border border-gold text-gold",
  Soon: "bg-cream text-graphite",
  Closed: "bg-line-soft text-muted",
};
const LABEL: Record<Status, string> = { Open: "Open", Rolling: "Rolling", Soon: "Opens soon", Closed: "Closed" };

function Badge({ status }: { status: Status }) {
  return <span className={`whitespace-nowrap rounded-full px-3 py-[5px] text-xs font-bold ${BADGE[status]}`}>{LABEL[status]}</span>;
}

// Pitch / apply / talk actions lead to the forms; everything else to the events list.
const ctaHref = (cta: string) => (/pitch|apply|talk/i.test(cta) ? "/join" : "/events");

export default function Programs() {
  const page = usePageContent("programs");
  const site = usePageContent("site");
  usePageMeta(page.meta);
  const [stage, setStage] = useState(page.stages[0]?.num ?? "");
  const current = page.stages.find((s) => s.num === stage) ?? page.stages[0];

  return (
    <>
      <PageHeader kicker={page.kicker} title={page.title} lead={page.lead} />

      <section className="mx-auto max-w-page px-6 pt-[72px]">
        <h2 className="m-0 font-display text-[clamp(48px,5vw,72px)] font-normal leading-[0.95]">{page.stagesTitle}</h2>
        <TabList
          label="Founder stage"
          idPrefix="stage"
          selected={current?.num ?? ""}
          onSelect={setStage}
          className="no-scrollbar mt-10 flex overflow-x-auto border-t border-line md:grid md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]"
          tabClassName={(on) =>
            `flex min-w-[150px] flex-none cursor-pointer flex-col items-start gap-1.5 border-0 border-b-[3px] bg-transparent px-[22px] pb-6 pt-[26px] text-left ${on ? "border-gold text-cream" : "border-line text-dim"}`
          }
          tabs={page.stages.map((s) => ({
            key: s.num,
            content: (
              <>
                <span className="font-display text-xl tracking-[0.06em]">{s.num}</span>
                <span className="font-display text-[44px] leading-none">{s.name}</span>
                <span className="text-[15px] text-muted">{s.who}</span>
              </>
            ),
          }))}
        />
        {current && (
          <div
            role="tabpanel"
            id={panelId("stage")}
            aria-labelledby={tabId("stage", current.num)}
            className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-[18px]"
          >
            {current.programs.map((p) => (
              <article key={p.title} className="card flex flex-col gap-3.5 p-[30px]">
                <div className="flex items-center justify-between gap-2.5">
                  <span className="text-xs font-bold tracking-[0.12em] text-gold">{p.format}</span>
                  <Badge status={p.status} />
                </div>
                <h3 className="m-0 break-words font-display text-[40px] font-normal leading-[0.95]">{p.title}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-muted">{p.description}</p>
                <dl className="m-0 mt-1.5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  {[
                    ["DURATION", p.duration],
                    ["NEXT INTAKE", p.next],
                    ["WHO", p.who],
                    ["FEE", p.fee],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[11px] font-bold tracking-[0.12em] text-dim">{k}</dt>
                      <dd className="m-0 mt-1 text-[15px]">{v}</dd>
                    </div>
                  ))}
                </dl>
                <Link to={ctaHref(p.cta)} className="btn-sm btn-cream mt-auto self-start">
                  {p.cta}
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-page px-6 pt-24">
        <h2 className="m-0 font-display text-[clamp(48px,5vw,72px)] font-normal leading-[0.95]">{page.tableTitle}</h2>
        <div tabIndex={0} role="region" aria-label={page.tableTitle} className="mt-8 overflow-x-auto rounded-[20px] border border-line">
          <table className="w-full min-w-[720px] border-collapse text-[15px]">
            <thead>
              <tr className="text-left text-xs tracking-[0.12em] text-dim">
                {["PROGRAM", "STAGE", "DURATION", "NEXT INTAKE", "STATUS"].map((h) => (
                  <th key={h} scope="col" className="px-[22px] py-[18px] font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.stages.flatMap((s) =>
                s.programs.map((p) => (
                  <tr key={`${s.num}-${p.title}`} className="border-t border-line-soft">
                    <th scope="row" className="px-[22px] py-4 text-left font-bold">
                      {p.title}
                    </th>
                    <td className="px-[22px] py-4 text-muted">{s.name}</td>
                    <td className="px-[22px] py-4 text-muted">{p.duration}</td>
                    <td className="px-[22px] py-4 text-muted">{p.next}</td>
                    <td className="px-[22px] py-4">
                      <Badge status={p.status} />
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-page px-6 pb-24 pt-24">
        <div className="on-gold flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-gold p-6 text-graphite md:px-10 md:py-11">
          <div className="max-w-[560px]">
            <h2 className="m-0 font-display text-[clamp(40px,4.5vw,64px)] font-normal leading-[0.92]">{page.helpBlock.title}</h2>
            <p className="m-0 mt-2.5 text-[17px]">{page.helpBlock.text}</p>
          </div>
          <SmartLink href={site.instagramDm} className="btn btn-dark">
            {page.helpBlock.cta}
          </SmartLink>
        </div>
      </section>
    </>
  );
}
