import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { load, search, routes } from "../src/engine.mjs"; import { WORLD } from "../src/science.mjs"; import { tell } from "../src/words.mjs"; import { empty, put, aside, letGo, heights, step, sections, rings, filled, narrow, taken, pieces } from "../src/sentence.mjs";
const g = load(WORLD, JSON.parse(readFileSync(new URL("../src/world.json", import.meta.url)))), id = n => g.items.filter(x => x.name === n).sort((a, b) => b.in.length + b.out.length - a.in.length - a.out.length)[0].i;
const one = (n, more) => ({ ...empty(), item: n, ...more }), items = l => l.map(s => s.item);
test("a pick moves to the next blank, and stays put when nothing is blank", () => {
  let r = put([empty(), empty()], 0, one(5)); assert.deepEqual([items(r.slots), r.on, r.moved], [[5, null], 1, true]);
  r = put(r.slots, 1, one(6)); assert.deepEqual([items(r.slots), r.on, r.moved], [[5, 6], 1, false]);
  assert.equal(put([one(5), empty()], 0, one(7)).on, 1); assert.equal(put([{ ...empty(), cat: 2 }, empty()], 0, one(7)).on, 1);
});
test("unpinning with nothing new gives back the same sentence", () => { for (let n = 0; n < 3; n++) { const was = [one(1), one(2), one(3)], park = aside(was, null, n, n + 1); assert.deepEqual(items(letGo([{ ...was[n], pin: true }, empty()], park)), [1, 2, 3]); } });
test("what was added during a pin stays after it, and replaces what used to follow", () => { const park = aside([one(1), one(2), one(3)], null, 1, 2); assert.deepEqual(items(letGo([one(2, { pin: true }), one(9)], park)), [1, 2, 9]); });
test("a name pinned from inside the story takes its real place", () => { const park = aside([one(1), one(2)], null, 1, 1); assert.deepEqual(items(letGo([one(7, { pin: true }), empty()], park)), [1, 7, 2]); });
test("removing the pinned thing brings the rest back without it", () => { const park = aside([one(1), one(2)], null, 1, 2); assert.deepEqual(items(letGo([one(2, { pin: true }), empty()], park, true)), [1, null]); });
test("a pin on top of a pin keeps everything that was set aside", () => { const first = aside([one(1), one(2)], null, 1, 2), second = aside([one(2, { pin: true }), one(3)], first, 1, 2); const back = letGo([one(3, { pin: true }), empty()], second); assert.deepEqual(items(back), [1, 2, 3]); assert.ok(back.every(s => !s.pin)); });
const cfg = { stops: [0, 1 / 3, 1 / 2, 1], story: 72, line: 46, bar: 72, list: 170, share: 0.3 };
test("the divider hugs a short sentence, shares the screen with a long one, and always keeps some story", () => {
  assert.deepEqual(heights(cfg, { all: 800, head: 100, body: 40 }), [46, 140, 140, 728]); assert.deepEqual(heights(cfg, { all: 800, head: 180, body: 900 }), [46, 267, 400, 728]);
  assert.equal(heights(cfg, { all: 600, head: 250, body: 900 })[1], 322); for (const all of [300, 500, 900]) for (const h of heights(cfg, { all, head: 260, body: 500 })) assert.ok(h <= all - cfg.bar);
});
test("the arrows skip stops that look the same", () => { const h = [46, 140, 140, 728]; assert.equal(step(h, 2, -1), 0); assert.equal(step(h, 1, 1), 3); assert.equal(step(h, 0, -1), 0); assert.equal(step(h, 3, 1), 3); });
test("everyone has a section, and well-known people are in the right ones", () => {
  const S = sections(WORLD, g.items); for (const it of g.items) { assert.ok(S.of[it.i].length); for (const k of S.of[it.i]) { assert.equal(S.base(k), it.kind); assert.ok(S.name(k)); } }
  const has = (n, k) => assert.ok(S.of[id(n)].includes("person/" + k), `${n} ${k}`); has("Isaac Newton", "physicist"); has("Isaac Newton", "mathematician"); has("Marie Curie", "chemist"); has("Charles Darwin", "doctor"); has("Plato", "thinker"); has("Galileo Galilei", "astronomer");
  const rest = g.byKind.person.filter(i => S.of[i][0] === "person/rest").length; assert.ok(rest / g.byKind.person.length < 0.15, rest + " unsorted");
});
test("rings go outward, once each, and never through a field or prize", () => { const from = id("Marie Curie"), all = [...rings(g, from)].flat(); assert.equal(new Set(all).size, all.length); assert.ok(!all.includes(from)); const near = [...rings(g, from)][0]; assert.deepEqual(new Set(near), new Set([...g.items[from].out, ...g.items[from].in].map(f => f.to))); });
test("each route says what it means", () => { assert.deepEqual(Object.keys(WORLD.routes), ["widest", "strangest", "shortest"]); for (const [, why] of Object.values(WORLD.routes)) for (const [, k] of why.matchAll(/\{(\w+)\}/g)) assert.ok(["kinds", "all", "steps", "rare", "links"].includes(k)); });
test("a story never loses its punctuation", () => {
  assert.deepEqual(pieces([{ i: 1 }, ", where ", { i: 2 }, " worked", ". ", { i: 3 }, "."]), [{ i: 1, first: true, mark: "," }, " where ", { i: 2, first: false, mark: "" }, " worked", ". ", { i: 3, first: true, mark: "." }]);
  const names = [...new Set(WORLD.openers.flat())].map(id), plain = l => l.map(x => typeof x === "string" ? x : `<${x.i}>`).join(""), print = l => l.map(x => typeof x === "string" ? x : `<${x.i}>${x.mark}`).join("");
  for (const a of names.slice(0, 6)) for (const b of names.slice(6, 12)) { const R = routes(g, a, b); if (R) for (const m in WORLD.routes) { const told = tell(g, a, R[m]); assert.equal(print(pieces(told)), plain(told)); } }
});
test("narrowing a pinned slot to a category keeps the pin, so letting go still works", () => {
  const s = narrow(one(1, { pin: true }), 2, "theory"); assert.deepEqual(s, { item: null, cat: 2, kind: "theory", pin: true }); assert.ok(filled(s)); assert.equal(narrow(one(4), null, null).item, 4);
  const back = letGo([s, empty()], aside([one(1), one(2)], null, 0, 1)); assert.equal(back[0].cat, 2); assert.equal(back[1].item, 2);
});
test("the list never offers what the sentence or a pin already holds", () => assert.deepEqual(taken([one(1), one(2), empty()], 1, { before: [one(5)], after: [one(6), { ...empty(), cat: 1 }] }), new Set([1, 5, 6])));
test("an exact name is the first search result", () => { for (const n of ["Uranus", "gravity", "Mars", "carbon"]) assert.equal(search(g, n.toLowerCase())[0].name, n); });
test("on a short screen the list still has room", () => { for (const all of [340, 360, 420]) for (const h of heights(cfg, { all, head: 260, body: 500 }).slice(0, 3)) assert.ok(all - cfg.bar - h >= Math.floor(Math.min(cfg.list, cfg.share * all)) || h === cfg.line); });
test("people outside every section are still named", () => assert.equal(sections(WORLD, g.items).name("person/rest"), "other people"));
test("a skipped kind is an end, never a way through", () => {
  const it = kind => ({ kind, out: [], in: [] }), h = { world: { skip: ["prize"] }, items: [it("person"), it("prize"), it("person")] }; h.items[0].out.push({ to: 1 }); h.items[1].in.push({ to: 0 }, { to: 2 }); h.items[2].out.push({ to: 1 });
  assert.deepEqual([...rings(h, 0)].flat(), [1]);
});
