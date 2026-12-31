// The graph engine: items, links, a property list, a shape check and one query shape. It knows nothing about science.
// Query: {kind, all: [chain, ...]}: items of a kind that satisfy every chain. A chain is a list of steps:
//   "prop" follows a link, "~prop:kind" follows it backward to that kind, "=5" keeps one item (its index), "@1800:1899" keeps a span of years.
// A chain never returns to the item it started from, nor straight back to the one it just left.
export function load(world, data) {
  const kinds = [...data.kinds], items = data.items.map(([q, k, name, year, about, fame], i) => ({ i, q, kind: kinds[k], name, year, about: about || "", fame: fame || 0, out: [], in: [] }));
  const props = data.props, g = { world, items, pulled: data.pulled, links: 0, byKind: {} };
  const join = (a, p, b, extra = {}) => { if (!world.props[p]) throw new Error("unknown property " + p); if (!items[a] || !items[b]) throw new Error(p + " points at nothing");
    items[a].out.push({ p, to: b, ...extra }); if (!world.props[p].both) items[b].in.push({ p, to: a, ...extra }); g.links++; };
  for (const [a, p, b, year] of data.links) join(a, props[p], b, year ? { year } : {});
  for (const [kind, name, year, p, target, withdrawn, note] of world.extra || []) {
    const i = items.push({ i: items.length, kind, name, year, note, about: "", out: [], in: [] }) - 1; join(i, p, items.findIndex(x => x.name === target), withdrawn ? { withdrawn } : {});
  }
  for (const it of items) { if (!world.kinds[it.kind]) throw new Error("unknown kind " + it.kind); (g.byKind[it.kind] ||= []).push(it.i); }
  return g;
}
const cache = new Map();
export function parse(step) {
  if (cache.has(step)) return cache.get(step);
  let m, s;
  if ((m = /^=(\d+)$/.exec(step))) s = { pin: Number(m[1]) };
  else if ((m = /^@(-?\d+):(-?\d+)$/.exec(step))) s = { from: Number(m[1]), to: Number(m[2]) };
  else if ((m = /^(~?)([a-z_]+)(?::([a-z]+))?$/.exec(step))) s = { back: !!m[1], p: m[2], kind: m[3], move: true };
  else throw new Error("bad step " + step);
  cache.set(step, s); return s;
}
export const links = (g, i, s) => g.items[i][s.back ? "in" : "out"].filter(f => f.p === s.p && (!s.kind || g.items[f.to].kind === s.kind));
export const fits = (it, s) => s.pin !== undefined ? it.i === s.pin : it.year != null && it.year >= s.from && it.year <= s.to;
/** For each step, the items from which the rest of the chain can still be finished. It ignores the no-return rule, so it only rules out. */
function hopeful(g, chain) {
  const good = [null]; let need = null;
  for (let k = chain.length - 1; k >= 0; k--) {
    const s = parse(chain[k]), ok = new Uint8Array(g.items.length);
    for (const it of g.items) ok[it.i] = s.move ? +links(g, it.i, s).some(f => !need || need[f.to]) : +(fits(it, s) && (!need || need[it.i]));
    good.unshift(ok); need = ok;
  }
  return good;
}
/** The links that satisfy a chain from an item, or null. */
function path(g, root, chain, good, at = root, prev = -1, k = 0) {
  if (k === chain.length) return [];
  if (!good[k][at]) return null;
  const s = parse(chain[k]);
  if (!s.move) return path(g, root, chain, good, at, prev, k + 1);
  for (const f of links(g, at, s)) {
    if (f.to === root || f.to === prev) continue;
    const rest = path(g, root, chain, good, f.to, at, k + 1); if (rest) return [{ ...f, back: s.back }, ...rest];
  }
  return null;
}
/** among: only these items (a Set), or all of the kind. */
export function run(g, q, among) {
  const good = q.all.map(c => hopeful(g, c)), out = [];
  for (const i of g.byKind[q.kind] || []) {
    if (among && !among.has(i)) continue;
    const paths = []; for (let c = 0; c < q.all.length; c++) { const p = path(g, i, q.all[c], good[c]); if (!p) break; paths.push(p); }
    if (paths.length === q.all.length) out.push({ i, paths });
  }
  return out;
}
/** What can come next on chain k without a dead end: moves, single items and centuries, each with how many answers it leaves. more: the graph was too big to finish, so counts are "at least". */
export function next(g, q, k, among, limit = { states: 400, work: 3000000 }) {
  const chain = q.all[k] || [], steps = chain.map(parse), moves = new Map(), pins = new Map(), spans = new Map(); let work = 0, more = false;
  const lastMove = steps.map(s => !!s.move).lastIndexOf(true), last = steps[steps.length - 1], came = steps[lastMove], tail = steps.slice(lastMove + 1);
  const bump = (m, key, seen) => { if (!seen.has(key)) { seen.add(key); m.set(key, (m.get(key) || 0) + 1); } };
  for (const { i: root } of run(g, q, among)) {
    let states = [[root, -1]];
    for (const s of steps) {
      if (!s.move) { states = states.filter(([at]) => fits(g.items[at], s)); continue; }
      const seen = new Set(), to = [];
      for (const [at, prev] of states) for (const f of links(g, at, s)) { const key = f.to * 65536 + at; work++; if (f.to !== root && f.to !== prev && !seen.has(key)) { if (to.length >= limit.states) { more = true; break; } seen.add(key); to.push([f.to, at]); } }
      states = to;
    }
    const seen = new Set();
    for (const [at, prev] of states) {
      const it = g.items[at];
      if (!tail.some(s => s.pin !== undefined)) { if (at !== root) bump(pins, "=" + at, seen); if (it.year != null && !tail.length) { const c = it.year < 1500 ? "@-9999:1499" : `@${Math.floor(it.year / 100) * 100}:${Math.floor(it.year / 100) * 100 + 99}`; bump(spans, c, seen); } }
      for (const [side, back] of [[it.out, false], [it.in, true]]) for (const f of side) {
        work++; if (f.to === root || f.to === prev) continue;
        if (came && came.p === f.p && came.back !== back && g.world.props[f.p].hub) continue;
        bump(moves, back ? `~${f.p}:${g.items[f.to].kind}` : f.p, seen);
      }
    }
    if (work > limit.work) { more = true; break; }
  }
  const list = m => [...m].map(([step, n]) => ({ step, n })).sort((a, b) => b.n - a.n);
  return { more, moves: list(moves), pins: last ? list(pins) : [], spans: spans.size > 1 ? list(spans).sort((a, b) => parse(a.step).from - parse(b.step).from) : [] };
}
/** The liveliest chain between two items, or null: each link costs what world.dull says, and more if it repeats the one before. Leaves out world.skip kinds and the items in avoid. */
export function connect(g, a, b, avoid = new Set(), flat = false) {
  const { skip = [] } = g.world, dull = flat ? {} : g.world.dull || {}, again = flat ? 0 : g.world.again || 0, best = new Uint8Array(g.items.length * 64), first = new Float64Array(g.items.length).fill(Infinity), heap = [[0, a, "", null]], names = Object.fromEntries(Object.keys(g.world.props).map((p, n) => [p, n + 1])), shut = g.items.map(it => skip.includes(it.kind));
  const push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { heap[0] = x; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  while (heap.length) {
    const [cost, at, came, from] = pop(), key = at * 64 + (names[came] || 0); if (best[key]) continue; best[key] = 1; if (cost < first[at]) first[at] = cost;
    if (at === b) { const out = []; for (let s = [cost, at, came, from]; s[3]; s = s[3].state) out.unshift({ ...s[3].f, back: s[3].back }); return out; }
    const state = [cost, at, came, from]; for (const [side, back] of [[g.items[at].out, false], [g.items[at].in, true]]) for (const f of side) {
      if (f.to !== b && (f.to === a || avoid.has(f.to) || shut[f.to])) continue;
      const next = cost + (dull[f.p] ?? 2) + (f.p === came ? again : 0); if (next > first[f.to] + again) continue;   // however it goes on, an earlier way here does better
      push([next, f.to, f.p, { state, f, back }]);
    }
  }
  return null;
}
/** What a chain touches: categories (in order, one per stop), distinct categories, link types and centuries, and its first and last year. */
export function touch(g, a, path) {
  const cat = i => g.world.start.findIndex(x => x[1].includes(g.items[i].kind)), stops = [a, ...path.map(f => f.to)], years = stops.map(i => g.items[i].year).filter(y => y != null);
  return { cats: stops.map(cat), wide: new Set(stops.map(cat)).size, links: new Set(path.map(f => f.p)).size, ages: new Set(years.map(y => Math.floor(y / 100))).size, from: Math.min(...years), to: Math.max(...years) };
}
/** Four ways from a to b: shortest; liveliest (connect); widest, scored by world.wide on what it touches; strangest, whose kinds of link are the rarest here.
 * The last two grow many chains at once and keep the best scoring, never one that can no longer arrive in time. */
export function routes(g, a, b, { beam = 260, extra = 4, most = 9, fan = 50 } = {}) {
  const shortest = connect(g, a, b, undefined, true); if (!shortest) return null;
  const W = g.world, skip = W.skip || [], sides = i => [[g.items[i].out, false], [g.items[i].in, true]], far = new Int16Array(g.items.length).fill(-1), shut = g.items.map(it => skip.includes(it.kind)); far[b] = 0; let edge = [b];
  while (edge.length) { const then = []; for (const at of edge) { if (at !== b && shut[at]) continue; for (const [side] of sides(at)) for (const f of side) if (far[f.to] < 0) { far[f.to] = far[at] + 1; then.push(f.to); } } edge = then; }
  if (!g.rare) { const n = {}; g.sort = (at, f) => (f.back ? g.items[f.to].kind + f.p + g.items[at].kind : g.items[at].kind + f.p + g.items[f.to].kind); for (const it of g.items) for (const f of it.out) { const k = g.sort(it.i, f); n[k] = (n[k] || 0) + 1; } g.rare = n; g.cat = g.items.map(it => W.start.findIndex(x => x[1].includes(it.kind))); }
  // How unusual each link is, worked out once per link and direction.
  if (!g.odd) { g.odd = new Map(); for (const it of g.items) for (const side of [it.out, it.in]) for (const f of side) g.odd.set(f, Math.log(g.links / g.rare[g.sort(it.i, side === it.in ? { ...f, back: true } : f)])); }
  const props = Object.fromEntries(Object.keys(W.props).map((p, n) => [p, 1 << n])), L = Math.min(most, Math.max(shortest.length + extra, 6)), bits = n => { let c = 0; for (; n; n &= n - 1) c++; return c; };
  g.age ||= g.items.map(({ year: y }) => y == null ? 0 : 1 << Math.max(0, Math.min(24, Math.floor(y / 100) + 4))); const age = i => g.age[i], was = (s, i) => { for (; s; s = s.from) if (s.at === i) return true; return false; };
  const grow = score => {
    let live = [{ at: a, from: null, f: null, back: false, n: 0, cats: 1 << g.cat[a], links: 0, ages: age(a), odd: 0 }], best = null;
    for (let d = 1; d <= L && live.length; d++) {
      const then = [];
      for (const s of live) for (const [side, back] of sides(s.at)) {
        const ok = side.filter(f => far[f.to] >= 0 && far[f.to] <= L - d && (f.to === b || !shut[f.to]) && !was(s, f.to)), step = Math.max(1, ok.length / fan);
        for (let x = 0; x < ok.length; x += step) { const f = ok[Math.floor(x)], n = { at: f.to, from: s, f, back, n: s.n + 1, cats: s.cats | 1 << g.cat[f.to], links: s.links | props[f.p], ages: s.ages | age(f.to), odd: s.odd + g.odd.get(f), score: 0 };
          n.score = score(n, bits); if (f.to === b) { if (!best || n.score > best.score) best = n; } else then.push(n); }
      }
      const per = new Map(), mix = new Map(); live = then.sort((x, y) => y.score - x.score).filter(n => { const c = per.get(n.at) || 0; if (c >= 2) return false; const m = n.cats, k = mix.get(m) || 0; if (k >= 45) return false; per.set(n.at, c + 1); mix.set(m, k + 1); return true; }).slice(0, beam);
    }
    if (!best) return shortest; const out = []; for (let s = best; s.from; s = s.from) out.unshift({ ...s.f, back: s.back }); return out;
  };
  // Most colors: every (item, colors so far) pair is reached once, by its shortest chain, so no colorful detour is dropped early.
  const colorful = () => {
    const was = new Map([[a * 64 + (1 << g.cat[a]), null]]); let live = [...was.keys()], best = null, most = 0;
    const back1 = (key, to) => { for (let k = key; k != null; k = was.get(k)?.key) if (Math.floor(k / 64) === to) return true; return false; };
    for (let d = 1; d <= L && live.length; d++) { const then = [];
      for (const key of live) { const at = Math.floor(key / 64), mask = key % 64; if (at === b) continue;
        for (const [side, back] of sides(at)) for (const e of side) { if (far[e.to] < 0 || far[e.to] > L - d || (e.to !== b && shut[e.to])) continue;
          const to = e.to * 64 + (mask | 1 << g.cat[e.to]); if (was.has(to) || back1(key, e.to)) continue; was.set(to, { key, f: e, back }); then.push(to); if (e.to === b && bits(to % 64) > most) { most = bits(to % 64); best = to; } } }
      live = then; }
    if (best == null) return shortest; const out = []; for (let s = was.get(best); s; s = was.get(s.key)) out.unshift({ ...s.f, back: s.back }); return out;
  };
  const w = W.wide || { cats: 4, links: 2, ages: 1, step: 1.2 };
  const strangest = grow(n => n.odd - 3.2 * n.n), liveliest = connect(g, a, b), worth = p => { const t = touch(g, a, p); return w.cats * t.wide + w.links * t.links + w.ages * t.ages - w.step * p.length; };
  const widest = [grow((n, c) => w.cats * c(n.cats) + w.links * c(n.links) + w.ages * c(n.ages) - w.step * n.n), colorful(), strangest, liveliest, shortest].sort((x, y) => worth(y) - worth(x))[0];
  return { widest, strangest, liveliest, shortest };
}
const plain = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Every item whose name or description has all the words, best match first: name before description, then best connected. */
export function search(g, text) {
  const words = plain(text).split(/\s+/).filter(Boolean); if (!words.length) return [];
  g.plain ||= g.items.map(it => [plain(it.name), plain(it.about)]); const hit = [];
  g.items.forEach((it, i) => { const [n, d] = g.plain[i]; if (!words.every(w => n.includes(w) || d.includes(w))) return;
    const at = n.indexOf(words.join(" ")), rank = at === 0 && n.length === words.join(" ").length ? -1 : at === 0 ? 0 : at > 0 && n[at - 1] === " " ? 1 : words.every(w => n.includes(w)) ? 2 : 3; hit.push([rank, -(it.out.length + it.in.length), it]); });
  return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || b[2].fame - a[2].fame).map(h => h[2]);
}
