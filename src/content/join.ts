import type { z } from "zod";
import type { joinSchema } from "./schema";

const verticals = ["Corporate Partnerships", "Events & Operations", "Startup & Innovation", "Media & Tech", "Marketing & PR"];

const join = {
  meta: {
    title: "Apply & join · E-Cell RVCE",
    description: "Become a member, join the E-Cell RVCE core team, pitch your startup or partner with E-Summit ’27.",
  },
  kicker: "EVERY FORM, ONE PLACE",
  title: "Apply & join",
  lead: "Become a member, join the core team, pitch your startup or represent E-Cell at your college. Pick what you're here for.",
  // The first option of every select is the empty placeholder, so `required` works.
  commonFields: [
    { id: "name", label: "Full name", type: "text", placeholder: "[Your name]" },
    { id: "email", label: "RVCE email", type: "email", placeholder: "you@rvce.edu.in", pattern: "[^@\\s]+@rvce\\.edu\\.in", patternMessage: "Use your @rvce.edu.in email" },
    { id: "branch", label: "Branch", type: "select", options: ["Choose your branch", "CSE", "ISE", "ECE", "EEE", "ME", "CV", "AIML", "Other"] },
    { id: "year", label: "Year", type: "select", options: ["Choose your year", "1st year", "2nd year", "3rd year", "4th year", "MBA / M.Tech"] },
  ],
  forms: [
    {
      key: "member", title: "Become a member", kind: "open", status: "Open", useCommonFields: true,
      description: "Get early access to events, the newsletter and the members group.",
      time: "Takes 2 minutes", kicker: "MEMBERSHIP · FREE",
      next: "You will be added to the members group within a week.",
      fields: [{ id: "want", label: "What do you want from E-Cell?", type: "textarea", placeholder: "Meet co-founders, learn to pitch, find an internship…" }],
    },
    {
      key: "core", title: "Join E-Cell", kind: "closed", status: "Closed · reopens [Oct 2027]", useCommonFields: true, showVerticals: true,
      description: "Pick a vertical — Corporate Partnerships, Events & Operations, Startup & Innovation, Media & Tech or Marketing & PR.",
      time: "Recruitment runs once a year", kicker: "RECRUITMENT · 2026 INTAKE COMPLETE",
      next: "Shortlisted applicants are invited to a group discussion, then an interview.",
      steps: [
        { n: "01", title: "Google Form", description: "Fill in your details and choose the vertical you want to join." },
        { n: "02", title: "Group discussion", description: "A topic on recent trends or current affairs — we look at communication, awareness and attentiveness." },
        { n: "03", title: "Interview", description: "Strategic questions and real-life scenarios to see how you think on your feet." },
      ],
      fields: [
        { id: "vert", label: "Vertical", type: "select", options: ["Choose a vertical", ...verticals] },
        { id: "why", label: "Why this vertical?", type: "textarea", placeholder: "A few lines is enough." },
      ],
    },
    {
      key: "pitch", title: "Pitch your startup", kind: "rolling", status: "Rolling", useCommonFields: true,
      description: "Get feedback from the Startup & Innovation team and a path into events like Hult Prize and SCALE Access.",
      time: "Takes 6 minutes", kicker: "FOUNDERS",
      next: "A mentor will review your pitch and reply within 10 days.",
      fields: [
        { id: "sname", label: "Startup name", type: "text", placeholder: "[Startup]" },
        { id: "stage", label: "Stage", type: "select", options: ["Choose a stage", "Idea", "Prototype / MVP", "Early revenue", "Raising"] },
        { id: "deck", label: "Pitch deck link", type: "url", placeholder: "https://" },
        { id: "prob", label: "The problem, in two lines", type: "textarea" },
      ],
    },
    {
      // Not in the design's form list; added because the phase-1 brief asks for a Partner form.
      key: "partner", title: "Partner with us", kind: "open", status: "Open", useCommonFields: false,
      description: "Sponsor E-Summit ’27, collaborate on an event or post an opportunity for students.",
      time: "Takes 3 minutes", kicker: "COMPANIES · STARTUPS · COLLEGES",
      next: "The Corporate Partnerships vertical will reply with the E-Summit ’27 brochure.",
      fields: [
        { id: "org", label: "Organisation", type: "text", placeholder: "[Company or startup]" },
        { id: "name", label: "Your name", type: "text" },
        { id: "email", label: "Work email", type: "email", placeholder: "you@company.com" },
        { id: "interest", label: "Interested in", type: "select", options: ["Choose one", "Sponsoring E-Summit ’27", "Collaborating on an event", "Posting an opportunity", "Something else"] },
        { id: "msg", label: "Tell us a little more", type: "textarea", required: false },
      ],
    },
    {
      key: "ca", title: "Campus Ambassador", kind: "closed", status: "Closed", useCommonFields: false,
      description: "Represent E-Cell RVCE at your college and bring teams to E-Summit.",
      time: "Reopens [MON]", kicker: "FOR OTHER COLLEGES",
      next: "We will email you when applications reopen.",
      fields: [],
    },
  ],
  defaultSteps: [
    { n: "01", title: "Confirmation", description: "An email to your RVCE address the moment you submit." },
    { n: "02", title: "Review", description: "The relevant vertical head reads every application — no bots." },
    { n: "03", title: "You hear back", description: "Within two weeks, whatever the answer." },
  ],
  verticalsTitle: "The five verticals",
  verticals,
  closedText: "Applications are closed right now. Leave your email and we'll tell you the day they reopen.",
  privacyNote: "Only used for E-Cell RVCE. Never shared.",
} satisfies z.input<typeof joinSchema>;

export default join;
