import { test } from "node:test";
import assert from "node:assert/strict";
import { pageSchemas } from "../../supabase/functions/_shared/pages.ts";
import { blankFor, describe, getIn, itemTitle, setIn, type FormNode } from "./schema-form.ts";

const field = (node: FormNode, ...keys: string[]): FormNode => {
  let cur = node;
  for (const k of keys) {
    if (cur.kind === "list") cur = cur.item;
    if (cur.kind !== "object") throw new Error(`not an object at ${k}`);
    const f = cur.fields.find((x) => x.key === k);
    if (!f) throw new Error(`no field ${k}`);
    cur = f.node;
  }
  return cur;
};

test("forms are generated from the schemas", () => {
  const home = describe(pageSchemas.home);
  assert.deepEqual(field(home, "milestones", "items"), { ...field(home, "milestones", "items"), kind: "list", min: 6, max: 6 });
  assert.equal(field(home, "hero", "mission").kind, "long");
  assert.equal(field(home, "hero", "title").kind, "text");
  assert.deepEqual(field(home, "summit", "startDate"), { kind: "date", optional: false, allowEmpty: true });
  assert.deepEqual(field(home, "summit", "days"), { kind: "number", min: 1, max: 14, optional: false });
  assert.equal(field(home, "speakers", "items", "media").kind, "media");
  assert.equal(field(home, "meta", "image").kind, "media");
  const photos = field(describe(pageSchemas.gallery), "albums", "photos");
  assert.ok(photos.kind === "list" && photos.item.kind === "media", "album photos are a list of pictures");

  const site = describe(pageSchemas.site);
  assert.equal(field(site, "email").kind, "email");
  assert.equal(field(site, "instagramDm").kind, "url");
  assert.equal(field(site, "ticker").optional, true);
  assert.equal(field(site, "ticker", "from").kind, "date");
  assert.equal(field(site, "credit").kind, "fixed");

  const events = describe(pageSchemas.events);
  assert.deepEqual(field(events, "items", "kind"), { kind: "select", options: ["Competition", "Hackathon", "Workshop", "Fair", "Show", "Fest"], optional: false });
});

test("blank items have the right shape; immutable path helpers", () => {
  const faq = describe(pageSchemas.faq);
  const items = field(faq, "items");
  assert.ok(items.kind === "list");
  assert.deepEqual(blankFor(items.item), { category: "", question: "", answer: "" });
  const root = { a: [{ b: 1 }] };
  const next = setIn(root, ["a", 0, "b"], 2);
  assert.deepEqual(next, { a: [{ b: 2 }] });
  assert.deepEqual(root, { a: [{ b: 1 }] });
  assert.equal(getIn(next, ["a", 0, "b"]), 2);
  assert.deepEqual(setIn({ x: "1", y: 2 }, ["x"], undefined), { y: 2 });
  assert.equal(itemTitle({ question: "What is E-Cell?" }), "What is E-Cell?");
});
