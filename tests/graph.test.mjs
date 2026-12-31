import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { load, run, next, connect, search, routes, touch } from "../src/engine.mjs"; import { say, because, fact, tell, joints } from "../src/words.mjs"; import { WORLD } from "../src/science.mjs"; import { page } from "../build.mjs";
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
test("two people connect by a real chain", () => { const p = connect(g, id("Marie Curie"), id("Isaac Newton")); assert.ok(p.length > 1); assert.equal(p.at(-1).to, id("Isaac Newton")); });
test("answers read as sentences", () => {
  const tell = (who, chain) => because(g, id(who), chain, run(g, { kind: g.items[id(who)].kind, all: [chain] }).find(h => h.i === id(who)).paths[0]);
  assert.match(tell("Nikola Tesla", ["~named_after:unit"]), /^Namesake of the tesla \(.*unit.*\)\.$/);
  assert.match(tell("francium", ["found_by", "student_of"]), /^Discovered by Marguerite Perey, who studied under Marie Curie\.$/);
  assert.match(tell("Marie Curie", ["won"]), /^Won the Nobel Prize in .* in 19\d\d and the Nobel Prize in .* in 19\d\d\.$/);
  for (const [, kind, all] of WORLD.examples) for (const h of run(g, { kind, all }).slice(0, 40)) all.forEach((c, n) => assert.ok(!/undefined|@|\{/.test(because(g, h.i, c, h.paths[n]))));
  assert.match(fact(g, id("Marie Curie"), g.items[id("Marie Curie")].out.find(f => f.p === "spouse")), /^Marie Curie married Pierre Curie/);
});
test("old dates keep the year people use", () => assert.equal(g.items[id("Cicero")].year, -105));
test("search ignores accents", () => assert.ok(search(g, "hendrik schon").slice(0, 1).some(i => i.name === "Jan Hendrik Schön")));
test("a bad link is refused", () => assert.throws(() => load(WORLD, { ...data, links: [[0, 0, 9e9]] }), /points at nothing/));
test("every kind and heading is listed", () => { const at = WORLD.start.flatMap(s => s[1]); assert.deepEqual([...at].sort(), Object.keys(WORLD.kinds).sort()); for (const p of Object.values(WORLD.props)) for (const t of p.group) assert.ok(WORLD.order.includes(t), t); });
test("the page is current", () => assert.equal(readFileSync(new URL("../web/knowledge_graph.html", import.meta.url), "utf8"), page()));
test("another way avoids the first route", () => { const a = id("Higgs boson"), b = id("Isaac Newton"), one = connect(g, a, b), two = connect(g, a, b, new Set(one.slice(1, -1).map(f => f.to))); assert.notDeepEqual(two?.map(f => f.to), one.map(f => f.to)); });
test("search looks in descriptions and can be limited to its matches", () => { const s = search(g, "chemist"); assert.ok(s.length > 100); const among = new Set(s.map(i => i.i)); assert.ok(run(g, { kind: "person", all: [["won"]] }, among).every(h => among.has(h.i))); });
test("chains are mostly not about universities", () => { const F = g.items.filter(i => i.out.length + i.in.length > 4 && !["country", "field", "prize", "org"].includes(i.kind)); let n = 0, dull = 0;
  for (let k = 0; k < 40; k++) { const p = connect(g, F[(k * 7919) % F.length].i, F[(k * 104729 + 13) % F.length].i) || []; n += p.length; dull += p.filter(f => /_at$/.test(f.p) && f.p !== "buried_at").length; } assert.ok(dull / n < 0.15, `${dull} of ${n}`); });
test("a chain reads as one sentence, and every joint starts broad in the same order", () => {
  const a = id("Higgs boson"), t = tell(g, a, connect(g, a, id("Marie Curie"))).map(x => x.i === undefined ? x : g.items[x.i].name).join(""); assert.match(t, /^Higgs boson .*\.$/); assert.ok(!/undefined|@|\{/.test(t), t);
  const order = WORLD.broad.map(b => b[0]); for (const it of g.items.slice(0, 3000)) { const at = joints(g, it.i).map(j => order.indexOf(j[0])); assert.deepEqual(at, [...at].sort((x, y) => x - y)); assert.equal(joints(g, it.i).reduce((n, j) => n + j[1], 0), it.out.length + it.in.length, it.name); }
});
test("every property has a verb, a dullness and a broad heading", () => { const all = WORLD.broad.flatMap(b => b[1]); for (const p in WORLD.props) { assert.ok(WORLD.verb[p], p); assert.ok(all.includes(p), p); if (!WORLD.skip.some(k => ({ field: "works_in", prize: "won" })[k] === p)) assert.ok(WORLD.dull[p], p); } });
test("the four routes arrive, and each is the best at its own thing", () => {
  for (const [x, y] of [["Higgs boson", "Marie Curie"], ["Isaac Newton", "aspirin"], ["Nikola Tesla", "Jan Hendrik Schön"]]) { const a = id(x), b = id(y), R = routes(g, a, b); let at;
    for (const m in WORLD.routes) { at = a; for (const f of R[m]) { assert.ok(g.items[at][f.back ? "in" : "out"].some(e => e.p === f.p && e.to === f.to)); at = f.to; } assert.equal(at, b, m); assert.equal(new Set(R[m].map(f => f.to)).size, R[m].length); assert.ok(R[m].length >= R.shortest.length); }
    assert.ok(touch(g, a, R.widest).wide >= Math.max(...["liveliest", "shortest", "strangest"].map(m => touch(g, a, R[m]).wide))); }
});
test("the page opens on real, connected pairs", () => { for (const [x, y] of WORLD.openers) { const R = routes(g, id(x), id(y)); assert.ok(R && touch(g, id(x), R.widest).wide >= 4, x + " " + y); } });
test("the page's script has no clashing names or syntax errors", async () => { const { writeFileSync, mkdtempSync } = await import("node:fs"), { execFileSync } = await import("node:child_process"), { tmpdir } = await import("node:os"); const f = mkdtempSync(tmpdir() + "/kg-") + "/page.mjs"; writeFileSync(f, page().split('<script type="module">')[1].split("</script>")[0]); execFileSync(process.execPath, ["--check", f]); });
test("descriptions are clean: no broken letters, and none cut in the middle of a word", () => { for (const it of g.items) { assert.ok(!(it.name + it.about).includes("\ufffd"), it.name); assert.ok(it.about.length <= 161, it.name); if (it.about.length > 160) assert.ok(it.about.endsWith("…"), it.about); } });
test("nobody tops the list for a dig full of pots, and diamonds are not elements", () => { const n = {}; for (const i of g.byKind.invention) for (const f of g.items[i].out) if (f.p === "found_by") n[f.to] = (n[f.to] || 0) + 1; assert.ok(Math.max(...Object.values(n)) <= 14); assert.ok(!g.byKind.element.some(i => /diamond/i.test(g.items[i].name))); });
test("astronauts are linked to their flights, in words", () => { const a = id("Neil Armstrong"), f = g.items[a].out.find(f => f.p === "flew_on" && g.items[f.to].name === "Apollo 11"); assert.ok(f); assert.match(fact(g, a, f), /^Neil Armstrong flew on Apollo 11/); });
test("scientists are scientists: no killers or presidents let in by a listed job", () => { const all = new Set(g.byKind.person.map(i => g.items[i].name)); for (const n of ["Harold Shipman", "H. H. Holmes", "Josef Mengele", "Ronald Reagan", "Bruce Lee"]) assert.ok(!all.has(n), n); for (const n of ["Rosalind Franklin", "Ada Lovelace", "Alan Turing", "Mae Jemison", "Grace Hopper", "William Shakespeare"]) assert.ok(all.has(n), n); });
test("no conspiracy theory or racist diagnosis is shown as science", () => { for (const it of g.items) if (it.kind !== "person") assert.ok(!/conspiracy|anti-?semit|scientific racism|pejorative|great replacement/i.test(it.name + " " + it.about), it.name); });
test("known errors in Wikidata stay out, and flights that never left have no crew", () => {
  const all = new Set(g.items.map(i => i.name)); for (const n of ["Kentler experiment", "Jeremy the snail", "dearMoon project", "STS-400", "Mercury-Atlas 10", "Apollo 1"]) assert.ok(!all.has(n), n); for (const n of ["Apollo 11", "Expedition 72", "strontium"]) assert.ok(all.has(n), n);
  for (const it of g.items) if (["Aristotle's biology", "Christofides algorithm"].includes(it.name)) for (const f of it.out) assert.ok(!["Elon Musk", "Anatoly Serdyukov"].includes(g.items[f.to].name), it.name);
});
test("dates allow every link: finders come before finds, and people who met were alive together", () => {
  for (const it of g.items) for (const f of it.out) { const a = it.year, b = g.items[f.to].year; if (a == null || b == null) continue; if (f.p === "found_by" && !["element", "world"].includes(it.kind)) assert.ok(a > b, `${it.name} / ${g.items[f.to].name}`); if (f.p === "worked_with" || f.p === "spouse") assert.ok(Math.abs(a - b) <= 60, `${it.name} / ${g.items[f.to].name}`); if (f.p === "student_of") assert.ok(b - a <= 15, `${it.name} / ${g.items[f.to].name}`); }
});
test("connect finds the cheapest chain, checked against trying every one", () => {
  const dull = { p: 1, q: 1.5, r: 3 }, names = ["p", "q", "r"]; let z = 11; const rnd = n => (z = (z * 48271) % 2147483647) % n;
  for (let round = 0; round < 300; round++) {
    const items = Array.from({ length: 7 }, (_, i) => ({ i, kind: "k", out: [], in: [] })), h = { world: { props: { p: 1, q: 1, r: 1 }, dull, again: 1.2 }, items };
    for (let n = 0; n < 11; n++) { const a = rnd(7), b = rnd(7), p = names[rnd(3)]; if (a !== b) { items[a].out.push({ p, to: b }); items[b].in.push({ p, to: a }); } }
    const cost = path => path.reduce((c, f, n) => c + dull[f.p] + (n && path[n - 1].p === f.p ? 1.2 : 0), 0); let best = Infinity;
    const walk = (at, seen, path) => { if (at === 6) { best = Math.min(best, cost(path)); return; } for (const f of [...items[at].out, ...items[at].in]) if (!seen.includes(f.to)) walk(f.to, [...seen, f.to], [...path, f]); }; walk(0, [0], []);
    const got = connect(h, 0, 6); assert.equal(got ? cost(got).toFixed(6) : "none", best < Infinity ? best.toFixed(6) : "none");
  }
});
