import type { z } from "zod";
import type { faqSchema } from "./schema";

const faq = {
  meta: {
    title: "FAQ · E-Cell RVCE",
    description: "Answers about joining E-Cell RVCE, membership, events, E-Summit ’27, startup support and sponsorship.",
  },
  kicker: "ASK AWAY",
  title: "Questions",
  searchPlaceholder: "Search — e.g. membership, fees, sponsorship",
  categories: ["All", "General", "Membership", "Events", "E-Summit", "Startups", "Sponsors"],
  summitNotice: {
    title: "E-Summit ’27 · Venture Arena · 26–27 Feb 2027",
    text: "The E-Summit website is being built. Passes, schedule and speakers will live there; until then, these answers cover the basics.",
    cta: "Get notified",
  },
  items: [
    { category: "General", question: "What is E-Cell RVCE?", answer: "The student-run Entrepreneurship Cell of RV College of Engineering, Bengaluru. Our motto is Kindle · Create · Incubate: we run talks, workshops, competitions and E-Summit, and help student teams take ideas towards real startups. Faculty coordinator: Dr. Rajeswara Rao K V S." },
    { category: "General", question: "Do I need a startup idea to get involved?", answer: "No. Most people start by attending events or helping run them. Ideas and co-founders tend to show up later." },
    { category: "Membership", question: "Is membership free?", answer: "[To confirm with E-Cell: whether there is a membership fee.] Event fees, if any, are listed on each event’s registration page." },
    { category: "Membership", question: "Which branches and years can join?", answer: "Every branch can apply when recruitment opens. [To confirm with E-Cell: which years are eligible.]" },
    { category: "Membership", question: "How do I join the core team?", answer: "Recruitment opens once a year, usually around October. Fill in the Google Form, then shortlisted students take part in a group discussion and an interview. You apply to one of five verticals: Corporate Partnerships, Events & Operations, Startup & Innovation, Media & Tech, or Marketing & PR." },
    { category: "Events", question: "Can students from other colleges attend?", answer: "Some events are open to all colleges — each event says who can register. E-Summit is open to everyone." },
    { category: "Events", question: "What are E-Cell’s flagship events?", answer: "E-Summit, the Business Marathon, Mock IPL Auction, Embark, TRADEVERSE (stock market competition), Exuberance, the Hult Prize campus round and SCALE Access. E-Cell also runs events at 8th Mile, RVCE’s cultural fest." },
    { category: "Events", question: "Do I get a certificate?", answer: "Workshops, competitions and E-Summit give certificates of participation. Talks usually do not." },
    { category: "E-Summit", question: "When and where is E-Summit ’27?", answer: "26 and 27 February 2027, on the RV College of Engineering campus in Bengaluru. This year’s theme is Venture Arena." },
    { category: "E-Summit", question: "What is E-Summit?", answer: "The flagship entrepreneurship summit of E-Cell RVCE. It brings students, startups, investors and industry leaders from across the country together to pitch ideas, learn from mentors and build connections. Past editions have drawn 10,000+ footfall with 40+ cultural and 30+ technical events." },
    { category: "E-Summit", question: "What events are at E-Summit ’27?", answer: "Business Marathon (teams of 4–5), Mock IPL Auction, TradeVerse, an Overnight Hackathon (24 hours), Startup Saga and a Fashion Show — plus talks and cultural nights." },
    { category: "E-Summit", question: "Who has spoken or performed before?", answer: "Speakers include Raj Shamani, Aman Dhattarwal, Rahul Prasad, Chanchal Badsiwal and Shalini Sankarshana. Performers include KK, Amaal Mallik, Amit Mishra, Vasuki Vaibhav, Prajakta Koli, Lost Stories and Avanti Nagral." },
    { category: "E-Summit", question: "How do I get a pass?", answer: "Passes open on the E-Summit website. Follow @ecell_rvce to hear the moment they go live." },
    { category: "Startups", question: "How do I get mentorship for my idea?", answer: "Apply through “Pitch your startup” on the Join page, or message @ecell_rvce on Instagram. The Startup & Innovation vertical will point you to the right person." },
    { category: "Startups", question: "Does E-Cell invest in startups?", answer: "No. We help teams get ready through programs like SCALE Access and the Hult Prize campus round, and connect strong teams to [incubator / investor partners — to confirm]." },
    { category: "Sponsors", question: "Does E-Summit support social causes?", answer: "Yes. E-Summit involves orphanages and old-age homes, government schools and NGOs, and runs awareness programs during the fest." },
    { category: "Sponsors", question: "How can a company sponsor or partner with E-Cell?", answer: "Email e_cell@rvce.edu.in and the Corporate Partnerships vertical will send you the E-Summit ’27 brochure. Past sponsors include Google, Intel, AWS, Cisco, ASUS, Coca-Cola, Red Bull, Cadbury, HDFC Bank, MG Motor, 3M, Holiday Inn, Radio Mirchi and Unstop." },
  ],
  contact: { title: "Still stuck?", text: "Write to e_cell@rvce.edu.in or message @ecell_rvce on Instagram." },
} satisfies z.input<typeof faqSchema>;

export default faq;
