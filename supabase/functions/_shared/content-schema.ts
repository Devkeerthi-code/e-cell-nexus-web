import { z } from "zod";

// One source of truth for every page's content. The public site, the operator editor (forms are generated
// from these schemas) and the Edge Functions (server-side validation) all import this file.
// Text in [square brackets] is a placeholder waiting on E-Cell. Keep the brackets so it is easy to find.

export const LIMITS = { short: 200, long: 1200 } as const;

const text = z.string().trim().min(1).max(LIMITS.short);
// Paragraphs: the editor shows these as multi-line fields.
const long = z.string().trim().min(1).max(LIMITS.long);
export const httpsUrl = z.string().trim().url().startsWith("https://", "Use a full link that starts with https://");
const optionalUrl = httpsUrl.optional();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

// ---- Pictures --------------------------------------------------------------------------------------------
// Every picture on the site is one `media` value. Operators pick the source; the server resolves it into
// files in our own `media` bucket and fills `resolved` (never typed by hand, and overwritten on every save).
export const INSTAGRAM_POST = /^https:\/\/(?:www\.)?(?:instagram\.com|instagr\.am)\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,40})\/?(?:[?#].*)?$/;
export const DRIVE_ALBUM = /^https:\/\/(?:drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=)([A-Za-z0-9_-]{10,80})|photos\.google\.com\/(?:u\/\d+\/)?(?:share|album)\/[A-Za-z0-9_-]+|photos\.app\.goo\.gl\/[A-Za-z0-9]+)/;
// Upload asset ids are storage paths written by upload-image: content/<page>/<uuid>.<ext>
export const ASSET_ID = /^content\/[a-z]+\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/;
const assetId = z.string().regex(ASSET_ID, "Upload the image again.");

export const mediaSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("upload"), assetId }),
  z.object({ kind: z.literal("instagram"), url: z.string().trim().regex(INSTAGRAM_POST, "Use a link to an Instagram post or reel.") }),
  z.object({ kind: z.literal("drive-album"), url: z.string().trim().regex(DRIVE_ALBUM, "Use a Google Drive folder or Google Photos album link."), coverAssetId: assetId.optional() }),
  z.object({ kind: z.literal("logo"), assetId }),
  z.object({ kind: z.literal("none") }),
]);

export const mediaStatuses = ["ok", "stale", "gone", "error"] as const;
export const resolvedMediaSchema = z.object({
  // srcset strings ("<url> 320w, <url> 640w") pointing only at our own bucket. Absent when only an embed is possible.
  srcset: z.object({ avif: z.string(), webp: z.string(), jpg: z.string() }).optional(),
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
  blurDataURL: z.string().max(2000).default(""),
  dominantColor: z.string().regex(/^#[0-9a-f]{6}$/i).default("#141414"),
  kind: z.enum(["image", "video-poster", "carousel", "embed"]),
  videoUrl: z.string().optional(),
  caption: z.string().max(2200).optional(),
  postedAt: z.string().optional(),
  permalink: z.string().optional(),
  count: z.number().int().min(0).optional(),
  suggestedAlt: z.string().max(LIMITS.short).default(""),
  focal: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).optional(),
  resolvedAt: z.string(),
  sourceHash: z.string().regex(/^[0-9a-f]{64}$/),
  status: z.enum(mediaStatuses),
  // Short machine reason for operators (e.g. "not_public", "token_expired"). Never shown to visitors.
  reason: z.string().max(80).optional(),
});

export const mediaSchema = z.object({
  source: mediaSourceSchema,
  alt: z.string().trim().max(LIMITS.short).default(""),
  focal: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).optional(),
  // Logos only: show the logo in its own colours instead of monochrome cream.
  brandColor: z.boolean().optional(),
  resolved: resolvedMediaSchema.optional(),
});
const media = mediaSchema.optional();

export type MediaSource = z.infer<typeof mediaSourceSchema>;
export type ResolvedMedia = z.infer<typeof resolvedMediaSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type MediaStatus = (typeof mediaStatuses)[number];

// `image` is the page's Open Graph picture (shared links).
export const metaSchema = z.object({ title: text, description: long, image: media });
const link = z.object({ label: text, href: text });

export const siteSchema = z.object({
  name: text,
  motto: text,
  email: z.string().trim().email(),
  address: z.array(text).min(1),
  shortAddress: text,
  facultyCoordinator: text,
  instagramHandle: text,
  instagramDm: httpsUrl,
  socials: z.object({
    instagram: httpsUrl,
    linkedin: optionalUrl,
    x: optionalUrl,
    facebook: optionalUrl,
    youtube: optionalUrl,
  }),
  // Announcement bar above the nav, shown only between `from` and `until` (inclusive).
  ticker: z
    .object({ text: z.string().trim().min(1).max(90), url: optionalUrl, from: isoDate, until: isoDate })
    .refine((t) => t.until >= t.from, { path: ["until"], message: "“Show until” must be after “Show from”." })
    .optional(),
  nav: z.array(link).min(2).max(8),
  joinCta: link,
  footerColumns: z.array(z.object({ title: text, links: z.array(link) })),
  copyright: text,
  notFound: z.object({ meta: metaSchema, kicker: text, title: text, text: long, cta: link }),
  credit: z.literal("Engineered and developed for E-Cell RVCE by Dev Keerthi P"),
});

export const homeSchema = z.object({
  meta: metaSchema,
  hero: z.object({
    kicker: text,
    title: text,
    motto: text,
    mission: long,
    primaryCta: link,
    secondaryCta: link,
    ticker: z.array(text).min(1).max(20),
  }),
  summit: z.object({
    title: text,
    subtitle: text,
    description: long,
    location: text,
    // Empty string means "Dates announced soon".
    startDate: z.union([isoDate, z.literal("")]),
    days: z.number().int().min(1).max(14),
    stats: z.array(z.object({ value: text, label: text })).max(6),
    primaryCta: link,
    secondaryCta: link,
  }),
  milestones: z.object({
    kicker: text,
    title: text,
    hint: long,
    items: z
      .array(z.object({ numeral: text, year: text, title: text, description: long, media }))
      .length(6, "The chronometer dial needs exactly 6 milestones"),
  }),
  startups: z.object({
    kicker: text,
    title: text,
    // The label over each card's `founded` line, e.g. FOUNDED for startups or NEXT for programmes.
    metaLabel: text.default("FOUNDED"),
    items: z
      .array(z.object({ name: text, sector: text, stat: text, blurb: long, founded: text, media }))
      .min(1)
      .max(12),
  }),
  speakers: z.object({
    kicker: text,
    title: text,
    allLink: link,
    items: z.array(z.object({ name: text, role: text, media })).max(40),
  }),
  team: z.object({
    kicker: text,
    title: text,
    description: long,
    hubTitle: text,
    hubAccent: text,
    hubCaption: text,
    items: z.array(z.object({ name: text, role: text, blurb: long, media })).min(1).max(10),
  }),
  sponsors: z.object({ kicker: text, cardLabel: text, items: z.array(z.object({ name: text, url: optionalUrl, media })).max(60), cta: link }),
  contact: z.object({ line1: text, line2: text, primaryCta: link, secondaryCta: link }),
});

export const eventKinds = ["Competition", "Hackathon", "Workshop", "Fair", "Show", "Fest"] as const;

export const eventsSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: long,
  flagship: z.object({
    media,
    posterLabel: text,
    badge: text,
    title: text,
    subtitle: text,
    description: long,
    facts: z.array(text).max(8),
    notifyLabel: text,
    sponsorLabel: text,
  }),
  givingBack: z.object({ kicker: text, items: z.array(z.object({ title: text, description: long })).max(6) }),
  list: z.object({ title: text, emptyText: long }),
  items: z
    .array(
      z.object({
        // Used when there is no ISO date; with a date, upcoming/past is worked out from it.
        when: z.enum(["upcoming", "past"]),
        kind: z.enum(eventKinds),
        day: text,
        month: text,
        iso: isoDate.optional(),
        days: z.number().int().min(1).max(14).default(1),
        where: text,
        title: text,
        blurb: long,
        url: optionalUrl,
        media,
      }),
    )
    .max(60),
  followBlock: z.object({ title: text, accent: text, text: long }),
});

export const programStatuses = ["Open", "Rolling", "Soon", "Closed"] as const;

export const programsSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: long,
  stagesTitle: text,
  tableTitle: text,
  stages: z
    .array(
      z.object({
        num: text,
        name: text,
        who: text,
        programs: z
          .array(
            z.object({
              title: text,
              format: text,
              status: z.enum(programStatuses),
              description: long,
              duration: text,
              next: text,
              who: text,
              fee: text,
              cta: text,
              media,
            }),
          )
          .max(12),
      }),
    )
    .min(1)
    .max(6),
  helpBlock: z.object({ title: text, text: long, cta: text }),
});

const fieldSchema = z.object({
  id: text,
  label: text,
  type: z.enum(["text", "email", "url", "select", "textarea"]),
  placeholder: z.string().max(LIMITS.short).default(""),
  options: z.array(text).optional(),
  required: z.boolean().default(true),
  pattern: z.string().max(LIMITS.short).optional(),
  patternMessage: z.string().max(LIMITS.short).optional(),
});
export type FormField = z.infer<typeof fieldSchema>;

export const joinSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: long,
  commonFields: z.array(fieldSchema).max(12),
  forms: z
    .array(
      z.object({
        key: text,
        title: text,
        kind: z.enum(["open", "rolling", "closed"]),
        status: text,
        description: long,
        time: text,
        kicker: text,
        next: text,
        useCommonFields: z.boolean(),
        fields: z.array(fieldSchema).max(12),
        steps: z.array(z.object({ n: text, title: text, description: long })).optional(),
        showVerticals: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(8),
  defaultSteps: z.array(z.object({ n: text, title: text, description: long })),
  verticalsTitle: text,
  verticals: z.array(text),
  closedText: long,
  privacyNote: long,
});

export const gallerySchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  lead: long,
  instagram: z.object({
    kicker: text,
    note: long,
    posts: z
      .array(z.object({ kind: z.enum(["Reel", "Post"]), url: httpsUrl, caption: long, date: text, media }))
      .max(12),
  }),
  albumsTitle: text,
  years: z.array(text),
  albums: z
    .array(
      z.object({
        year: text,
        title: text,
        date: text,
        count: text,
        url: optionalUrl,
        media,
        photos: z.array(mediaSchema).max(60).default([]),
      }),
    )
    .max(40),
});

export const opportunityTypes = ["Competition", "Internship", "Hackathon", "Grant", "Incubator"] as const;

export const kitSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  accent: text,
  lead: long,
  featured: z
    .object({ label: text, title: text, description: long, meta: text, url: httpsUrl, media })
    .optional(),
  blogs: z.array(z.object({ category: text, title: text, url: httpsUrl, meta: text, media })).max(50),
  resourceGroups: z.array(
    z.object({ title: text, description: long, items: z.array(z.object({ title: text, format: text })) }),
  ),
  opportunities: z
    .array(z.object({ title: text, org: text, type: z.enum(opportunityTypes), due: text, url: optionalUrl }))
    .max(50),
  postOpportunityLabel: text,
  oppsEmptyText: long,
  mentors: z.array(z.object({ name: text, role: text, tags: z.array(text).max(8), media })).max(30),
  newsletter: z.object({ title: text, text: long, success: long, issuesTitle: text, issues: z.array(text) }),
});

export const faqSchema = z.object({
  meta: metaSchema,
  kicker: text,
  title: text,
  searchPlaceholder: text,
  categories: z.array(text).min(1),
  summitNotice: z.object({ title: text, text: long, cta: text }),
  items: z.array(z.object({ category: text, question: text, answer: long })).min(1).max(80),
  contact: z.object({ title: text, text: long }),
});

export type SiteContent = z.infer<typeof siteSchema>;
export type HomeContent = z.infer<typeof homeSchema>;
export type EventsContent = z.infer<typeof eventsSchema>;
export type ProgramsContent = z.infer<typeof programsSchema>;
export type JoinContent = z.infer<typeof joinSchema>;
export type GalleryContent = z.infer<typeof gallerySchema>;
export type KitContent = z.infer<typeof kitSchema>;
export type FaqContent = z.infer<typeof faqSchema>;
