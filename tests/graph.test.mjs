import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { load, run, next, say } from "../src/engine.mjs"; import { WORLD } from "../src/science.mjs"; import { page } from "../build.mjs";
const g = load(WORLD), names = q => run(g, q).map(h => h.it.name);   // load() is the shape check: it throws on a bad link
test("the examples answer correctly", () => {
  const [e, kids, both, missions, gone] = WORLD.examples.map(x => names(x[1]));
  for (const n of ["Francium", "Lanthanum", "Holmium", "Neodymium", "Protactinium"]) assert.ok(e.includes(n), n);
  assert.ok(!e.includes("Radium"));
  assert.deepEqual(kids, ["Irène Joliot-Curie", "George Paget Thomson", "Lawrence Bragg", "Aage Bohr"]);
  assert.deepEqual(both.sort(), ["Carl Friedrich Gauss", "Isaac Newton", "Michael Faraday", "Nikola Tesla"]);
  assert.deepEqual(missions, ["Galileo", "Cassini–Huygens", "Herschel Space Observatory"]);
  assert.deepEqual(gone, ["Victor Ninov", "Jan Hendrik Schön"]);
});
test("a withdrawn claim never counts as a discovery", () => assert.ok(!names({ type: "person", all: [["~found_by:finding"]] }).includes("Jan Hendrik Schön")));
test("every step offered leaves the number of answers it promises", () => {
  for (const type of Object.keys(WORLD.types)) for (const o of next(g, { type, all: [] }, 0)) assert.equal(run(g, { type, all: [[o.step]] }).length, o.n);
});
test("every example and every offered step can be said in words", () => {
  const steps = WORLD.examples.flatMap(x => x[1].all.flat());
  for (const type of Object.keys(WORLD.types)) steps.push(...next(g, { type, all: [] }, 0).map(o => o.step));
  for (const s of steps) assert.ok(say(g, s).every(w => w && !/undefined/.test(w)), s);
  assert.deepEqual(say(g, "~found_by!"), ["had a withdrawn claim: found", "something"]);
});
test("a bad link is refused", () => assert.throws(() => load({ ...WORLD, raw: { person: "A||student_of: Nobody" } }), /points at nothing/));
test("the page is current", () => assert.equal(readFileSync(new URL("../web/knowledge_graph.html", import.meta.url), "utf8"), page()));
