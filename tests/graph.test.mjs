import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { load, run, next, connect, search } from "../src/engine.mjs"; import { say, because, fact } from "../src/words.mjs"; import { WORLD } from "../src/science.mjs"; import { page } from "../build.mjs";
const data = JSON.parse(readFileSync(new URL("../src/world.json", import.meta.url), "utf8")), g = load(WORLD, data);   // load() is the shape check
const names = (kind, all) => run(g, { kind, all }).map(h => g.items[h.i].name), id = n => g.items.find(i => i.name === n).i;
test("a tiny graph answers exactly", () => {
  const t = load({ kinds: { person: ["person"], thing: ["thing"] }, props: { made: { says: ["made", "was made by"] }, taught: { says: ["taught", "learned from"] } } },
    { kinds: ["person", "thing"], props: ["made", "taught"], items: [[1, 0, "Ann", 1800], [2, 0, "Bo", 1850], [3, 0, "Cy", 1900], [4, 1, "Lamp", 1820], [5, 1, "Clock", 1870]], links: [[0, 0, 3], [1, 0, 4], [0, 1, 1], [1, 1, 2]] });
  const r = (...all) => run(t, { kind: "person", all }).map(h => t.items[h.i].name);
  assert.deepEqual(r(["made"]), ["Ann", "Bo"]); assert.deepEqual(r(["~taught:person", "made"]), ["Bo", "Cy"]); assert.deepEqual(r(["made", "=4"]), ["Bo"]);
  assert.deepEqual(r(["@1800:1899"], ["taught"]), ["Ann", "Bo"]); assert.deepEqual(r(["taught", "@1900:1999"]), ["Bo"]); assert.deepEqual(r(["taught", "~taught:person"]), []);
});
test("the examples answer, and known answers are there", () => {
  for (const [t, kind, all] of WORLD.examples) assert.ok(run(g, { kind, all }).length >= 2, t);
  assert.ok(names("element", WORLD.examples[0][2]).includes("francium")); assert.ok(names("person", WORLD.examples[2][2]).includes("Isaac Newton"));
  assert.deepEqual(names("person", WORLD.examples[5][2]).sort(), ["Jan Hendrik Schön", "Victor Ninov"]);
});
test("nothing offered is a dead end, and all of it can be said in words", () => {
  for (const kind of Object.keys(WORLD.kinds)) { let q = { kind, all: [] };
    for (let depth = 0; depth < 3; depth++) { const o = next(g, q, 0), all = [...o.moves, ...o.spans, ...o.pins.slice(0, 3)];
      if (!o.more) for (const x of o.moves.slice(0, 6)) assert.equal(run(g, { kind, all: [[...(q.all[0] || []), x.step]] }).length, x.n, kind + " count " + x.step);
      for (const x of all) { const chain = [...(q.all[0] || []), x.step]; assert.ok(run(g, { kind, all: [chain] }).length > 0, kind + " " + chain); assert.ok(!/undefined/.test(say(g, x.step).join()), x.step); }
      if (!o.moves.length) break; q = { kind, all: [[...(q.all[0] || []), o.moves[depth % o.moves.length].step]] }; } }
});
test("two people connect by a real chain", () => { const p = connect(g, id("Marie Curie"), id("Isaac Newton"), ["country", "field", "prize"]); assert.ok(p.length > 1); assert.equal(p.at(-1).to, id("Isaac Newton")); });
test("answers read as sentences", () => {
  const tell = (who, chain) => because(g, id(who), chain, run(g, { kind: g.items[id(who)].kind, all: [chain] }).find(h => h.i === id(who)).paths[0]);
  assert.match(tell("Nikola Tesla", ["~named_after:unit"]), /^Namesake of the tesla \(.*unit.*\)\.$/);
  assert.match(tell("francium", ["found_by", "student_of"]), /^Discovered by Marguerite Perey, who studied under Marie Curie\.$/);
  assert.match(tell("Marie Curie", ["won"]), /^Won the Nobel Prize in .* in 19\d\d and the Nobel Prize in .* in 19\d\d\.$/);
  for (const [, kind, all] of WORLD.examples) for (const h of run(g, { kind, all }).slice(0, 40)) all.forEach((c, n) => assert.ok(!/undefined|@|\{/.test(because(g, h.i, c, h.paths[n]))));
  assert.match(fact(g, id("Marie Curie"), g.items[id("Marie Curie")].out.find(f => f.p === "spouse")), /^Marie Curie married Pierre Curie/);
});
test("old dates keep the year people use", () => assert.equal(g.items[id("Cicero")].year, -105));
test("search ignores accents", () => assert.ok(search(g, "schon").slice(0, 4).some(i => i.name === "Jan Hendrik Schön")));
test("a bad link is refused", () => assert.throws(() => load(WORLD, { ...data, links: [[0, 0, 9e9]] }), /points at nothing/));
test("every kind and heading is listed", () => { const at = WORLD.start.flatMap(s => s[1]); assert.deepEqual([...at].sort(), Object.keys(WORLD.kinds).sort()); for (const p of Object.values(WORLD.props)) for (const t of p.group) assert.ok(WORLD.order.includes(t), t); });
test("the page is current", () => assert.equal(readFileSync(new URL("../web/knowledge_graph.html", import.meta.url), "utf8"), page()));
test("another way avoids the first route", () => { const a = id("Higgs boson"), b = id("Isaac Newton"), skip = ["country", "field", "prize"], one = connect(g, a, b, skip), two = connect(g, a, b, skip, new Set(one.slice(1, -1).map(f => f.to))); assert.ok(!two || two.length >= one.length); });
test("search looks in descriptions and can be limited to its matches", () => { const s = search(g, "chemist"); assert.ok(s.length > 100); const among = new Set(s.map(i => i.i)); assert.ok(run(g, { kind: "person", all: [["won"]] }, among).every(h => among.has(h.i))); });
