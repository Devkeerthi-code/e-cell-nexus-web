import type { z } from "zod";
import type { kitSchema } from "./schema";

const kit = {
  meta: {
    title: "Student's Resource Kit · E-Cell RVCE",
    description: "Reading, templates, an opportunity board, mentors and a monthly newsletter from E-Cell RVCE — everything you need to start something.",
  },
  kicker: "BY E-CELL RVCE · FOR EVERY STUDENT",
  title: "Student's",
  accent: "Resource Kit",
  lead: "Everything you need to start something: reading, templates, open opportunities and the mentors who can help.",
  featured: {
    label: "FEATURED · CASE STUDY",
    title: "How Boroline built a brand that outlived generations",
    description: "A short breakdown from the E-Cell RVCE feed of how a simple antiseptic cream became a household name, and what founders can learn from it.",
    meta: "E-Cell RVCE · 10 Aug 2026 · Instagram post",
    url: "https://www.instagram.com/p/Db3ntsCiKQ1/",
  },
  blogs: [
    { category: "CASE STUDY", title: "The brand behind a household antiseptic", url: "https://www.instagram.com/p/Db3ntsCiKQ1/", meta: "Instagram · 10 Aug 2026" },
    { category: "IDEAS", title: "The invention hiding in your office supplies", url: "https://www.instagram.com/p/Db-tk4bE8jZ/", meta: "Instagram · 13 Aug 2026" },
    { category: "IDEAS", title: "Cheaper and simpler: the quiet startup opportunity", url: "https://www.instagram.com/p/Dc9I8rLk9aJ/", meta: "Instagram · 6 Sep 2026" },
    { category: "VOICES", title: "Freshers on what entrepreneurship means", url: "https://www.instagram.com/p/DdRRumWoudU/", meta: "Instagram reel · 14 Sep 2026" },
    { category: "RECAP", title: "TRADEVERSE 2026 with StockGro", url: "https://www.instagram.com/p/DZVA7EsD-Qc/", meta: "Instagram · 8 Jun 2026" },
    { category: "RECAP", title: "Beyond AI Systems, with Dots-In", url: "https://www.instagram.com/p/DZVF4nvjx7J/", meta: "Instagram · 8 Jun 2026" },
  ],
  resourceGroups: [
    { title: "Templates", description: "Copy, fill in, pitch.", items: [{ title: "Pitch deck template", format: "SLIDES" }, { title: "One-page business model", format: "DOC" }, { title: "Simple financial model", format: "SHEET" }, { title: "User interview script", format: "DOC" }] },
    { title: "Guides", description: "The basics, explained by people who have done it.", items: [{ title: "Company registration in India", format: "GUIDE" }, { title: "IP and patents for students", format: "GUIDE" }, { title: "How fundraising rounds work", format: "GUIDE" }, { title: "Startup glossary", format: "PAGE" }] },
    { title: "Recordings", description: "Past talks and workshops.", items: [{ title: "[Founder talk] — full recording", format: "VIDEO" }, { title: "Design thinking workshop", format: "VIDEO" }, { title: "Pitching masterclass", format: "VIDEO" }, { title: "E-Summit 2024 highlights", format: "PLAYLIST" }] },
  ],
  opportunities: [
    { title: "Hult Prize — RVCE campus round", org: "Hult Prize Foundation · run on campus by E-Cell RVCE", type: "Competition", due: "[DD MON]" },
    { title: "[Product intern]", org: "[RVCE startup] · Bengaluru · Paid", type: "Internship", due: "[DD MON]" },
    { title: "[Smart India Hackathon] internal round", org: "[Host]", type: "Hackathon", due: "[DD MON]" },
    { title: "[Student founder grant]", org: "[Government / foundation scheme]", type: "Grant", due: "[DD MON]" },
    { title: "[Incubator] cohort call", org: "[Incubator] · Pre-incubation", type: "Incubator", due: "[DD MON]" },
  ],
  postOpportunityLabel: "Startup? Post an opportunity →",
  oppsEmptyText: "Nothing open in this category right now — follow @ecell_rvce to hear about new calls first.",
  mentors: [
    { name: "[Mentor name]", role: "[Founder, Company]", tags: ["Product", "B2B SaaS", "Fundraising"] },
    { name: "[Mentor name]", role: "[Partner, Fund]", tags: ["Fundraising", "Pitching"] },
    { name: "[Mentor name]", role: "[Engineering lead, Company]", tags: ["Tech stack", "Hiring engineers"] },
    { name: "[Mentor name]", role: "[Lawyer, Firm]", tags: ["Company law", "IP"] },
    { name: "[Mentor name]", role: "[Alumni founder, Startup]", tags: ["D2C", "Marketing", "Ops"] },
    { name: "[Mentor name]", role: "[Faculty, Dept.]", tags: ["Deeptech", "Research to product"] },
  ],
  newsletter: {
    title: "The monthly letter",
    text: "Funding calls, internships, events and one founder story — once a month.",
    success: "You’re on the list. The first issue lands in your inbox when it’s out.",
    issuesTitle: "PAST ISSUES",
    issues: ["First issue — [Month 2027]"],
  },
} satisfies z.input<typeof kitSchema>;

export default kit;
