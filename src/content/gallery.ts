import type { z } from "zod";
import type { gallerySchema } from "./schema";

const gallery = {
  meta: {
    title: "Gallery · E-Cell RVCE",
    description: "The latest from @ecell_rvce on Instagram, plus photo albums from E-Summit and every E-Cell RVCE event.",
  },
  kicker: "MOMENTS",
  title: "Gallery",
  lead: "What actually happens at E-Cell — straight from our Instagram, plus full photo albums from every event.",
  instagram: {
    kicker: "LIVE FROM INSTAGRAM",
    note: "The 8 latest posts from @ecell_rvce. Once connected to Instagram, this refreshes on its own.",
    posts: [
      { kind: "Reel", url: "https://www.instagram.com/p/DgZTmV5TBjB/", caption: "One chapter closes, another begins — passing the baton to the next team.", date: "1 Dec 2026" },
      { kind: "Post", url: "https://www.instagram.com/p/DfPfj59iDSj/", caption: "Presenting the innovators of tomorrow — welcome aboard!", date: "2 Nov 2026" },
      { kind: "Reel", url: "https://www.instagram.com/p/De_2RrUTAS6/", caption: "Ready to turn your ideas into impact? Join E-Cell RVCE.", date: "27 Oct 2026" },
      { kind: "Post", url: "https://www.instagram.com/p/De67YX1z__3/", caption: "Your next chapter starts here — recruitment is open.", date: "25 Oct 2026" },
      { kind: "Reel", url: "https://www.instagram.com/p/DduCq5EzlRp/", caption: "Come with curiosity, leave with a startup. One day, six challenges.", date: "25 Sep 2026" },
      { kind: "Post", url: "https://www.instagram.com/p/DdoqxjLzM7z/", caption: "SCALE Access Startup Accelerator — registrations open.", date: "23 Sep 2026" },
      { kind: "Reel", url: "https://www.instagram.com/p/DdRRumWoudU/", caption: "Meet the freshest minds on campus: what does entrepreneurship mean?", date: "14 Sep 2026" },
      { kind: "Post", url: "https://www.instagram.com/p/Dc9I8rLk9aJ/", caption: "What if the biggest opportunity was making things cheaper and simpler?", date: "6 Sep 2026" },
    ],
  },
  albumsTitle: "Event albums",
  years: ["All", "2026", "2024", "2018"],
  albums: [
    { year: "2026", title: "Passing the baton", date: "DEC 2026", count: "[00]" },
    { year: "2026", title: "Welcoming the new members", date: "NOV 2026", count: "[00]" },
    { year: "2026", title: "SCALE Access Startup Accelerator", date: "29 SEP 2026", count: "[00]" },
    { year: "2026", title: "TRADEVERSE 2026", date: "JUN 2026", count: "[00]" },
    { year: "2024", title: "E-Summit 2024", date: "FEB 2024", count: "[000]" },
    { year: "2018", title: "E-Summit ’18 · Manifesting Millennials", date: "2018", count: "[000]" },
  ],
} satisfies z.input<typeof gallerySchema>;

export default gallery;
