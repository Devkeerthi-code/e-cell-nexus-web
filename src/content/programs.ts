import type { z } from "zod";
import type { programsSchema } from "./schema";

const programs = {
  meta: {
    title: "Programs · E-Cell RVCE",
    description: "From your first workshop to the E-Summit stage: E-Cell RVCE programs for every founder stage — Explore, Ideate, Build and Showcase.",
  },
  kicker: "BUILT FOR EVERY STAGE",
  title: "Programs",
  lead: "From your first workshop to pitching on the E-Summit stage — the events E-Cell RVCE runs every year, sorted by where you are.",
  stagesTitle: "Where are you right now?",
  tableTitle: "All programs at a glance",
  stages: [
    {
      num: "01", name: "Explore", who: "New to startups",
      programs: [
        { title: "Workshops & speaker sessions", format: "LEARN", status: "Rolling", description: "Hands-on sessions with partners — like Beyond AI Systems with Dots-In — and founders who have done it.", duration: "2–3 hours", next: "Through the year", who: "Everyone", fee: "TBA", cta: "See upcoming events" },
        { title: "Mock IPL Auction", format: "STRATEGY GAME", status: "Soon", description: "Clear a cricket quiz, then bid on players with a virtual budget and build a team on their skill points.", duration: "1 day", next: "26–27 FEB 2027", who: "Teams", fee: "TBA", cta: "Register" },
        { title: "TRADEVERSE", format: "TRADING LEAGUE", status: "Soon", description: "Real-time market simulations, solo or in teams: execute trades and grow a portfolio, guided by industry experts.", duration: "1 day", next: "26–27 FEB 2027", who: "Everyone", fee: "TBA", cta: "Get notified" },
      ],
    },
    {
      num: "02", name: "Ideate", who: "Have an idea",
      programs: [
        { title: "Business Marathon", format: "OVERNIGHT SPRINT", status: "Soon", description: "The flagship event: teams tackle problems in global development and design sustainable solutions, guided by experts in planning and ideation.", duration: "Overnight", next: "26–27 FEB 2027", who: "Teams of 4–5", fee: "TBA", cta: "Register a team" },
        { title: "SCALE Access Startup Accelerator", format: "ONE-DAY ACCELERATOR", status: "Soon", description: "With SCALE Access Network: six challenges from problem to a 60-second pitch. No idea needed.", duration: "1 day", next: "Next edition TBA", who: "Teams of 4–5", fee: "TBA", cta: "Get notified" },
        { title: "Embark", format: "STARTUP FAIR", status: "Soon", description: "Startup fair, negotiation rounds and barter exchanges — showcase an idea and strike deals.", duration: "1 day", next: "[DD MON]", who: "Everyone", fee: "TBA", cta: "Register" },
      ],
    },
    {
      num: "03", name: "Build", who: "Have a solution",
      programs: [
        { title: "Hult Prize · campus round", format: "GLOBAL COMPETITION", status: "Soon", description: "Pitch a sustainable, high-impact venture to seasoned judges. Winners go on to the global Hult Prize.", duration: "[Weeks]", next: "[MON 2027]", who: "Teams", fee: "TBA", cta: "Apply" },
        { title: "Overnight Hackathon", format: "24-HOUR BUILD", status: "Soon", description: "Build software or a prototype in 24 hours, solo or in a team. Learn, network and ship under pressure.", duration: "24 hours", next: "26–27 FEB 2027", who: "Solo or teams", fee: "TBA", cta: "Get notified" },
        { title: "Exuberance", format: "BUSINESS SIMULATION", status: "Soon", description: "Pitch products, analyse markets and plan for growth and survival in real-world business scenarios.", duration: "1 day", next: "[DD MON]", who: "Teams", fee: "TBA", cta: "Register" },
        { title: "Startup & Innovation desk", format: "SUPPORT", status: "Rolling", description: "The Startup & Innovation vertical helps with idea validation, mentors and a path to funding.", duration: "Ongoing", next: "Rolling", who: "Founders", fee: "TBA", cta: "Pitch your startup" },
      ],
    },
    {
      num: "04", name: "Showcase", who: "Ready for a stage",
      programs: [
        { title: "E-Summit ’27 · Venture Arena", format: "FLAGSHIP SUMMIT", status: "Soon", description: "Students, startups, investors and industry leaders from across the country. 10,000+ footfall, 40+ cultural and 30+ technical events.", duration: "2 days", next: "26–27 FEB 2027", who: "Everyone", fee: "TBA", cta: "Get notified" },
        { title: "Startup Saga", format: "PITCH COMPETITION", status: "Soon", description: "Pitch an innovative business idea, network with industry leaders and get real entrepreneurial feedback.", duration: "1 day", next: "26–27 FEB 2027", who: "Student founders", fee: "TBA", cta: "Get notified" },
        { title: "8th Mile", format: "RVCE FEST", status: "Soon", description: "RVCE’s techno-cultural fest. E-Cell drives sponsorships, funding and marketing.", duration: "[Days]", next: "[MON 2027]", who: "Everyone", fee: "TBA", cta: "Learn more" },
        { title: "[Incubation / investor partner]", format: "PATHWAY", status: "Soon", description: "[Name the incubator or investor network E-Cell refers strong teams to.]", duration: "—", next: "—", who: "Committed teams", fee: "TBA", cta: "Talk to us" },
      ],
    },
  ],
  helpBlock: {
    title: "Not sure which one fits?",
    text: "Message E-Cell RVCE on Instagram and the Startup & Innovation team will point you to the right one.",
    cta: "Message us on Instagram",
  },
} satisfies z.input<typeof programsSchema>;

export default programs;
