import type { z } from "zod";
import type { siteSchema } from "./schema";

const site = {
  name: "E-Cell RVCE",
  motto: "Kindle · Create · Incubate",
  email: "e_cell@rvce.edu.in",
  address: ["RV College of Engineering, RV Vidyanikethan Post", "Mysuru Road, Bengaluru 560059"],
  shortAddress: "RV College of Engineering, Mysuru Road, Bengaluru 560059",
  facultyCoordinator: "Faculty coordinator: Dr. Rajeswara Rao K V S",
  instagramHandle: "@ecell_rvce",
  instagramDm: "https://ig.me/m/ecell_rvce",
  socials: {
    instagram: "https://www.instagram.com/ecell_rvce/",
    linkedin: "https://www.linkedin.com/company/entrepreneurship-cell-rvce/",
    x: "https://twitter.com/ecell_rvce",
    // [Facebook page URL] — not in the design; the link stays hidden until this is filled in.
    facebook: undefined,
    youtube: "https://youtube.com/@e-cellrvce",
  },
  nav: [
    { label: "Home", href: "/" },
    { label: "Events", href: "/events" },
    { label: "Programs", href: "/programs" },
    { label: "Gallery", href: "/gallery" },
    { label: "Resource Kit", href: "/kit" },
    { label: "FAQ", href: "/faq" },
  ],
  joinCta: { label: "Join E-Cell", href: "/join" },
  footerColumns: [
    {
      title: "Programs",
      links: [
        { label: "E-Summit", href: "/#summit" },
        { label: "All programs", href: "/programs" },
        { label: "Events", href: "/events" },
        { label: "Student's Resource Kit", href: "/kit" },
      ],
    },
    {
      title: "E-Cell",
      links: [
        { label: "About", href: "/#journey" },
        { label: "Team", href: "/#team" },
        { label: "Gallery", href: "/gallery" },
        { label: "Apply / Join", href: "/join" },
        { label: "FAQ", href: "/faq" },
      ],
    },
  ],
  copyright: "© 2026 E-Cell RVCE",
  notFound: {
    meta: { title: "Page not found · E-Cell RVCE", description: "This page does not exist on the E-Cell RVCE website." },
    kicker: "ERROR 404",
    title: "Off the map",
    text: "This page doesn't exist — it may have moved when the site was rebuilt.",
    cta: { label: "Back to home", href: "/" },
  },
  credit: "Engineered and developed for E-Cell RVCE by Dev Keerthi P",
} satisfies z.input<typeof siteSchema>;

export default site;
