import type { z } from "zod";
import type { eventsSchema } from "./schema";

const summit = { when: "upcoming", day: "26–27", month: "FEB 2027", iso: "2027-02-26", days: 2, where: "E-Summit ’27 · RVCE Campus" } as const;

const events = {
  meta: {
    title: "Events · E-Cell RVCE",
    description: "Talks, workshops, competitions and E-Summit ’27 at RV College of Engineering. Filter upcoming and past E-Cell RVCE events.",
  },
  kicker: "WHAT'S ON",
  title: "Events",
  lead: "Talks, workshops, competitions and cohorts — open to every branch and year. Register in one click and add it straight to your calendar.",
  flagship: {
    posterLabel: "[E-Summit ’27 poster]",
    badge: "FLAGSHIP · 26–27 FEB 2027",
    title: "E-Summit ’27",
    subtitle: "Venture Arena",
    description:
      "The flagship entrepreneurship summit of E-Cell RVCE: students from many colleges pitch ideas, learn from mentors and meet startups, investors and industry leaders. Full details will live on the E-Summit website, launching soon.",
    facts: ["26–27 Feb 2027", "RVCE Campus", "10,000+ footfall", "40+ cultural · 30+ technical events"],
    notifyLabel: "Get notified on Instagram",
    sponsorLabel: "Sponsor E-Summit ’27",
  },
  givingBack: {
    kicker: "GIVING BACK AT E-SUMMIT",
    items: [
      { title: "Orphanages & old-age homes", description: "A stage for children and the elderly to share art, dance and stories." },
      { title: "Awareness programs", description: "Sessions that put real social issues in front of thousands of students." },
      { title: "Government schools", description: "Students from government schools perform and take part in the fest." },
      { title: "NGO partners", description: "NGO stalls, talks and fundraisers that turn the fest into a platform for change." },
    ],
  },
  list: { title: "All events", emptyText: "Nothing in this category yet — follow @ecell_rvce for announcements." },
  items: [
    { ...summit, kind: "Competition", title: "Business Marathon", blurb: "The flagship event. Teams of 4–5 tackle problems in global development and design sustainable solutions, guided by experts in planning and ideation." },
    { ...summit, kind: "Competition", title: "Mock IPL Auction", blurb: "Clear a cricket quiz to earn your place, then bid on players with a virtual budget and build a team on their skill points." },
    { ...summit, kind: "Competition", title: "TradeVerse", blurb: "Real-time market simulations, solo or in teams: execute strategic trades and grow a portfolio, guided by industry experts." },
    { ...summit, kind: "Hackathon", title: "Overnight Hackathon", blurb: "Build software or a prototype in 24 hours, solo or as a team. Learn, network and ship under pressure." },
    { ...summit, kind: "Competition", title: "Startup Saga", blurb: "Pitch an innovative business idea, network with industry leaders and get real entrepreneurial feedback." },
    { ...summit, kind: "Show", title: "Fashion Show", blurb: "An evening of style, couture and sustainable design, with music and lights." },
    { when: "upcoming", kind: "Competition", day: "[DD]", month: "[MON] 2027", title: "Hult Prize · campus round", where: "[Venue] · [Time]", blurb: "Pitch a sustainable, high-impact idea to seasoned entrepreneurs. Winners go on to the global Hult Prize." },
    { when: "upcoming", kind: "Fair", day: "[DD]", month: "[MON] 2027", title: "Embark", where: "[Venue] · [Time]", blurb: "Startup fair, negotiation rounds and barter exchanges — learn to pitch and strike a deal." },
    { when: "past", kind: "Workshop", day: "29", month: "SEP 2026", title: "SCALE Access Startup Accelerator", where: "Chemical Seminar Hall · 9:00–3:30", blurb: "With SCALE Access Network: six challenges in one day, from problem to 60-second pitch. Teams of 4–5." },
    { when: "past", kind: "Competition", day: "[DD]", month: "JUN 2026", title: "TRADEVERSE 2026", where: "Biotech Seminar Hall", blurb: "A trading league with ₹10 lakh of virtual capital, prize money and a feature by StockGro." },
    { when: "past", kind: "Workshop", day: "[DD]", month: "JUN 2026", title: "Beyond AI Systems", where: "With Dots-In", blurb: "What comes after generative AI — a hands-on workshop." },
    { when: "past", kind: "Fest", day: "—", month: "2024", title: "E-Summit 2024", where: "RVCE Campus", blurb: "10,000+ footfall with 40+ cultural and 30+ technical events." },
    { when: "past", kind: "Fest", day: "—", month: "2022", title: "E-Summit 2022", where: "RVCE Campus", blurb: "Raj Shamani and Aman Dhattarwal headlined; 10,000+ footfall." },
  ],
  followBlock: { title: "Never miss an", accent: "event", text: "Every event is announced on @ecell_rvce first — dates, venues and registration links." },
} satisfies z.input<typeof eventsSchema>;

export default events;
