import { z } from "zod";

// Text in [square brackets] is a placeholder waiting on E-Cell. Keep the brackets so it is easy to find.
const text = z.string().min(1);
const optionalUrl = z.string().url().optional();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const metaSchema = z.object({ title: text, description: text });
const link = z.object({ label: text, href: text });

export const siteSchema = z.object({
  name: text,
  motto: text,
  email: z.string().email(),
  address: z.array(text),
  shortAddress: text,
  facultyCoordinator: text,
  instagramHandle: text,
  instagramDm: z.string().url(),
  socials: z.object({
    instagram: z.string().url(),
    linkedin: optionalUrl,
    x: optionalUrl,
    facebook: optionalUrl,
    youtube: optionalUrl,
  }),
  nav: z.array(link),
  joinCta: link,
  footerColumns: z.array(z.object({ title: text, links: z.array(link) })),
  copyright: text,
  notFound: z.object({ meta: metaSchema, kicker: text, title: text, text: text, cta: link }),
  credit: z.literal("Engineered and developed for E-Cell RVCE by Dev Keerthi P"),
});

export const homeSchema = z.object({
  meta: metaSchema,
  hero: z.object({
    kicker: text,
    title: text,
    motto: text,
    mission: text,
    primaryCta: link,
    secondaryCta: link,
    ticker: z.array(text).min(1),
  }),
  summit: z.object({
    title: text,
    subtitle: text,
    description: text,
    location: text,
    // Empty string means "Dates announced soon".
    startDate: z.union([isoDate, z.literal("")]),
    days: z.number().int().min(1),
    stats: z.array(z.object({ value: text, label: text })),
    primaryCta: link,
    secondaryCta: link,
  }),
  milestones: z.object({
    kicker: text,
    title: text,
    hint: text,
    items: z
      .array(z.object({ numeral: text, year: text, title: text, description: text }))
      .length(6, "The chronometer dial needs exactly 6 milestones"),
  }),
  startups: z.object({
    kicker: text,
    title: text,
    items: z
      .array(z.object({ name: text, sector: text, stat: text, blurb: text, founded: text, logo: optionalUrl }))
      .min(1),
  }),
  speakers: z.object({
    kicker: text,
    title: text,
    allLink: link,
    items: z.array(z.object({ name: text, role: text, photo: optionalUrl })),
  }),
  team: z.object({
    kicker: text,
    title: text,
    description: text,
    hubTitle: text,
    hubAccent: text,
    hubCaption: text,
    items: z.array(z.object({ name: text, role: text, blurb: text })).min(1),
  }),
  sponsors: z.object({ kicker: text, cardLabel: text, items: z.array(text), cta: link }),
  contact: z.object({ line1: text, line2: text, primaryCta: link, secondaryCta: link }),
});

export const eventKinds = ["Competition", "Hackathon", "Workshop", "Fair", "Show", "Fest"] as const;

export const eventsSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: text,
  flagship: z.object({
    poster: optionalUrl,
    posterLabel: text,
    badge: text,
    title: text,
    subtitle: text,
    description: text,
    facts: z.array(text),
    notifyLabel: text,
    sponsorLabel: text,
  }),
  givingBack: z.object({ kicker: text, items: z.array(z.object({ title: text, description: text })) }),
  list: z.object({ title: text, emptyText: text }),
  items: z.array(
    z.object({
      // Used when there is no ISO date; with a date, upcoming/past is worked out from it.
      when: z.enum(["upcoming", "past"]),
      kind: z.enum(eventKinds),
      day: text,
      month: text,
      iso: isoDate.optional(),
      days: z.number().int().min(1).default(1),
      where: text,
      title: text,
      blurb: text,
      url: optionalUrl,
    }),
  ),
  followBlock: z.object({ title: text, accent: text, text: text }),
});

export const programStatuses = ["Open", "Rolling", "Soon", "Closed"] as const;

export const programsSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: text,
  stagesTitle: text,
  tableTitle: text,
  stages: z.array(
    z.object({
      num: text,
      name: text,
      who: text,
      programs: z.array(
        z.object({
          title: text,
          format: text,
          status: z.enum(programStatuses),
          description: text,
          duration: text,
          next: text,
          who: text,
          fee: text,
          cta: text,
        }),
      ),
    }),
  ),
  helpBlock: z.object({ title: text, text: text, cta: text }),
});

const fieldSchema = z.object({
  id: text,
  label: text,
  type: z.enum(["text", "email", "url", "select", "textarea"]),
  placeholder: z.string().default(""),
  options: z.array(text).optional(),
  required: z.boolean().default(true),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
});
export type FormField = z.infer<typeof fieldSchema>;

export const joinSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: text,
  commonFields: z.array(fieldSchema),
  forms: z.array(
    z.object({
      key: text,
      title: text,
      kind: z.enum(["open", "rolling", "closed"]),
      status: text,
      description: text,
      time: text,
      kicker: text,
      next: text,
      useCommonFields: z.boolean(),
      fields: z.array(fieldSchema),
      steps: z.array(z.object({ n: text, title: text, description: text })).optional(),
      showVerticals: z.boolean().default(false),
    }),
  ).min(1),
  defaultSteps: z.array(z.object({ n: text, title: text, description: text })),
  verticalsTitle: text,
  verticals: z.array(text),
  closedText: text,
  privacyNote: text,
});

export const gallerySchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: text,
  instagram: z.object({
    kicker: text,
    note: text,
    posts: z.array(z.object({ kind: z.enum(["Reel", "Post"]), url: z.string().url(), caption: text, date: text, image: optionalUrl })),
  }),
  albumsTitle: text,
  years: z.array(text),
  albums: z.array(
    z.object({
      year: text,
      title: text,
      date: text,
      count: text,
      url: optionalUrl,
      cover: optionalUrl,
      photos: z.array(z.string().url()).default([]),
    }),
  ),
});

export const opportunityTypes = ["Competition", "Internship", "Hackathon", "Grant", "Incubator"] as const;

export const kitSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  accent: text,
  lead: text,
  featured: z
    .object({ label: text, title: text, description: text, meta: text, url: z.string().url(), image: optionalUrl })
    .optional(),
  blogs: z.array(z.object({ category: text, title: text, url: z.string().url(), meta: text })),
  resourceGroups: z.array(
    z.object({ title: text, description: text, items: z.array(z.object({ title: text, format: text })) }),
  ),
  opportunities: z.array(
    z.object({ title: text, org: text, type: z.enum(opportunityTypes), due: text, url: optionalUrl }),
  ),
  postOpportunityLabel: text,
  oppsEmptyText: text,
  mentors: z.array(z.object({ name: text, role: text, tags: z.array(text), photo: optionalUrl })),
  newsletter: z.object({ title: text, text: text, success: text, issuesTitle: text, issues: z.array(text) }),
});

export const faqSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  searchPlaceholder: text,
  categories: z.array(text),
  summitNotice: z.object({ title: text, text: text, cta: text }),
  items: z.array(z.object({ category: text, question: text, answer: text })),
  contact: z.object({ title: text, text: text }),
});

export type SiteContent = z.infer<typeof siteSchema>;
export type HomeContent = z.infer<typeof homeSchema>;
export type EventsContent = z.infer<typeof eventsSchema>;
export type ProgramsContent = z.infer<typeof programsSchema>;
export type JoinContent = z.infer<typeof joinSchema>;
export type GalleryContent = z.infer<typeof gallerySchema>;
export type KitContent = z.infer<typeof kitSchema>;
export type FaqContent = z.infer<typeof faqSchema>;
