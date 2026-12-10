import type { z } from "zod";
import type { homeSchema } from "./schema";

const home = {
  meta: {
    title: "E-Cell RVCE · Kindle. Create. Incubate.",
    description:
      "The Entrepreneurship Cell of RV College of Engineering, Bengaluru. Home of E-Summit ’27 · Venture Arena, 26–27 February 2027.",
  },
  hero: {
    kicker: "THE ENTREPRENEURSHIP CELL OF RV COLLEGE OF ENGINEERING",
    title: "E-CELL RVCE",
    motto: "Kindle. Create. Incubate.",
    mission:
      "The Entrepreneurship Cell of RV College of Engineering — fostering the spirit of entrepreneurship and developing the next generation of innovators, entrepreneurs and changemakers.",
    primaryCta: { label: "E-Summit ’27", href: "#summit" },
    secondaryCta: { label: "Our journey →", href: "#journey" },
    ticker: ["IDEATE", "PITCH", "BUILD", "LAUNCH", "SCALE"],
  },
  summit: {
    title: "E-Summit ’27",
    subtitle: "Venture Arena",
    description:
      "The flagship entrepreneurship summit of E-Cell RVCE. Students, startups, investors and industry leaders from across the country come together to pitch ideas, learn from mentors and build real connections.",
    location: "RVCE CAMPUS",
    startDate: "2027-02-26",
    days: 2,
    stats: [
      { value: "40+", label: "Cultural events" },
      { value: "30+", label: "Technical events" },
      { value: "10,000+", label: "Footfall" },
    ],
    primaryCta: { label: "See the events", href: "/events" },
    secondaryCta: { label: "Past editions", href: "/gallery" },
  },
  milestones: {
    kicker: "MILESTONES",
    title: "A chronometer of everything we have built",
    hint: "Drag the dial, use the arrow keys, or keep scrolling — it locks onto each milestone.",
    items: [
      { numeral: "I", year: "[Year]", title: "E-Cell RVCE is founded", description: "[Who started the cell, in which year, with which faculty mentor.]" },
      { numeral: "II", year: "2018", title: "E-Summit ’18 · Manifesting Millennials", description: "E-Summit grows into one of Bengaluru’s best-known college fests, mixing techno-entrepreneurial competitions with cultural nights." },
      { numeral: "III", year: "2022", title: "E-Summit 2022", description: "Raj Shamani and Aman Dhattarwal on stage, 10,000+ footfall, and 40+ cultural and 30+ technical events." },
      { numeral: "IV", year: "2024", title: "E-Summit 2024", description: "Another 10,000+ footfall, with Nikhil D’Souza performing and 70+ events across two tracks." },
      { numeral: "V", year: "2026", title: "TRADEVERSE, SCALE Access & a new team", description: "A virtual-trading league with StockGro, a one-day startup accelerator with SCALE Access Network, and in December a new core team takes the baton." },
      { numeral: "VI", year: "2027", title: "E-Summit ’27 · Venture Arena", description: "26–27 February 2027 at RVCE: Business Marathon, Mock IPL Auction, TradeVerse, an overnight hackathon, Startup Saga and a fashion show." },
    ],
  },
  startups: {
    kicker: "VENTURES",
    title: "Incubated at RVCE",
    items: [
      { name: "[Startup one]", sector: "Fintech", stat: "₹[0]Cr", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
      { name: "[Startup two]", sector: "Health", stat: "[00]K users", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
      { name: "[Startup three]", sector: "Climate", stat: "₹[0]Cr", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
      { name: "[Startup four]", sector: "Edtech", stat: "[00] schools", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
      { name: "[Startup five]", sector: "Deeptech", stat: "[0] patents", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
      { name: "[Startup six]", sector: "Mobility", stat: "₹[0]Cr", blurb: "[One line on the problem it solves and for whom.]", founded: "Batch [20XX]" },
    ],
  },
  speakers: {
    kicker: "ON OUR STAGE",
    title: "Past speakers & performers",
    allLink: { label: "All events →", href: "/events" },
    items: [
      { name: "Raj Shamani", role: "Founder, Figuring Out" },
      { name: "KK", role: "Singer" },
      { name: "Aman Dhattarwal", role: "Founder, Apni Kaksha" },
      { name: "Prajakta Koli", role: "Creator and actor" },
      { name: "Rahul Prasad", role: "Karmaveer Puraskaar Jyoti awardee" },
      { name: "Amaal Mallik", role: "Composer and singer" },
      { name: "Chanchal Badsiwal", role: "Founder, Eka Yoga · TEDx speaker" },
      { name: "Lost Stories", role: "DJ duo" },
      { name: "Deepak Ramakrishna", role: "Co-founder, Suspire.in" },
      { name: "Amit Mishra", role: "Singer" },
      { name: "Rohaan Goswami", role: "Entrepreneur, designer · TEDx speaker" },
      { name: "Vasuki Vaibhav", role: "Singer and composer" },
      { name: "Vijay Prateik", role: "Founder & CEO, Demitasse Energies" },
      { name: "Nikhil D’Souza", role: "Singer" },
      { name: "Aditya Kuchibotla", role: "VP, Berkadia Services India" },
      { name: "Sanchit Hegde", role: "Singer" },
      { name: "Rohit Kashyap", role: "Founder & CEO, Maytree School" },
      { name: "Sunidhi Ganesh", role: "Singer" },
      { name: "Aarihant Aaryan", role: "Ex-founder & CEO, Business Score" },
      { name: "Niharika NM", role: "Creator" },
      { name: "Siddayya Swamy", role: "Founder & CEO, Photoshooto" },
      { name: "Avanti Nagral", role: "Singer" },
      { name: "Shalini Sankarshana", role: "Managing Director, Planview" },
      { name: "Tarini Shah", role: "Singer" },
    ],
  },
  team: {
    kicker: "THE VERTICALS",
    title: "Five verticals, one orbit",
    description:
      "The core team and the five verticals that run E-Cell. Hover to bring the orbit to rest. Drag to spin it — it coasts, then eases back to its slow turn.",
    hubTitle: "E-CELL",
    hubAccent: "RVCE",
    hubCaption: "5 VERTICALS + CORE",
    items: [
      { name: "Core team", role: "CO-CONVENERS", blurb: "Leads the club and every decision" },
      { name: "Corporate Partnerships", role: "SPONSORS · COLLABS", blurb: "Brings in partners and funding" },
      { name: "Events & Operations", role: "ON THE GROUND", blurb: "Runs every event end to end" },
      { name: "Startup & Innovation", role: "FOUNDERS", blurb: "Supports student startups" },
      { name: "Media & Tech", role: "DESIGN · WEB · VIDEO", blurb: "Builds what you see and click" },
      { name: "Marketing & PR", role: "REACH", blurb: "Gets the word out" },
    ],
  },
  sponsors: {
    kicker: "PAST SPONSORS",
    cardLabel: "PAST SPONSOR",
    items: [
      "Google", "Intel", "AWS", "Cisco", "ASUS", "Coca-Cola", "Red Bull", "Monster Energy", "Cadbury", "HDFC Bank",
      "MG Motor", "3M", "Godrej", "Holiday Inn", "Radio Mirchi", "Vijayavani", "ixigo", "EaseMyTrip", "Unstop", "StockGro",
      "Campus", "Epigamia", "Sleepy Owl", "Unibic", "Royal Brothers", "Bluelearn", "InsightsIAS", "createXP", "Markoknow",
    ],
    cta: { label: "Sponsor E-Summit ’27", href: "mailto:e_cell@rvce.edu.in?subject=Sponsoring%20E-Summit%20%E2%80%9927" },
  },
  contact: {
    line1: "Got an idea?",
    line2: "Let's build it.",
    primaryCta: { label: "Become a member", href: "/join" },
    secondaryCta: { label: "Student’s Resource Kit", href: "/kit" },
  },
} satisfies z.input<typeof homeSchema>;

export default home;
