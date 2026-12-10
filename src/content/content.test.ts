import { test } from "node:test";
import assert from "node:assert/strict";
import { eventsSchema, faqSchema, gallerySchema, homeSchema, joinSchema, kitSchema, programsSchema, siteSchema } from "./schema.ts";
import site from "./site.ts";
import home from "./home.ts";
import events from "./events.ts";
import programs from "./programs.ts";
import join from "./join.ts";
import gallery from "./gallery.ts";
import kit from "./kit.ts";
import faq from "./faq.ts";

test("every content file matches its schema", () => {
  siteSchema.parse(site);
  homeSchema.parse(home);
  eventsSchema.parse(events);
  programsSchema.parse(programs);
  joinSchema.parse(join);
  gallerySchema.parse(gallery);
  kitSchema.parse(kit);
  faqSchema.parse(faq);
});

test("the milestone dial rejects anything but 6 stops", () => {
  const five = { ...home, milestones: { ...home.milestones, items: home.milestones.items.slice(0, 5) } };
  assert.equal(homeSchema.safeParse(five).success, false);
});

test("content counts the design promises", () => {
  assert.equal(home.speakers.items.length, 24);
  assert.equal(home.sponsors.items.length, 29);
  assert.equal(home.team.items.length, 6);
  assert.equal(gallery.instagram.posts.length, 8);
});

test("every select has a placeholder (first option, rendered with value '') plus real options", () => {
  const parsed = joinSchema.parse(join);
  for (const f of [...parsed.commonFields, ...parsed.forms.flatMap((form) => form.fields)]) {
    if (f.type === "select") assert.ok(f.options && f.options.length > 1, `${f.id} needs a placeholder and options`);
  }
});
