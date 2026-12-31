// The graph engine: items, links, a property list, a shape check and one query shape. It knows nothing about science.
// Query: {kind, all: [chain, ...]}: items of a kind that satisfy every chain. A chain is a list of steps:
//   "prop" follows a link, "~prop:kind" follows it backward to that kind, "=5" keeps one item (its index), "@1800:1899" keeps a span of years.
// A chain never returns to the item it started from, nor straight back to the one it just left.
export function load(world, data) {
  const kinds = [...data.kinds], items = data.items.map(([q, k, name, year], i) => ({ i, q, kind: kinds[k], name, year, out: [], in: [] }));
  const props = data.props, g = { world, items, pulled: data.pulled, links: 0, byKind: {} };
  const join = (a, p, b, extra = {}) => { if (!world.props[p]) throw new Error("unknown property " + p); if (!items[a] || !items[b]) throw new Error(p + " points at nothing");
    items[a].out.push({ p, to: b, ...extra }); if (!world.props[p].both) items[b].in.push({ p, to: a, ...extra }); g.links++; };
  for (const [a, p, b, year] of data.links) join(a, props[p], b, year ? { year } : {});
  for (const [kind, name, year, p, target, withdrawn, note] of world.extra || []) {
    const i = items.push({ i: items.length, kind, name, year, note, out: [], in: [] }) - 1; join(i, p, items.findIndex(x => x.name === target), withdrawn ? { withdrawn } : {});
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
const links = (g, i, s) => g.items[i][s.back ? "in" : "out"].filter(f => f.p === s.p && (!s.kind || g.items[f.to].kind === s.kind));
const fits = (it, s) => s.pin !== undefined ? it.i === s.pin : it.year != null && it.year >= s.from && it.year <= s.to;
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
export function run(g, q) {
  const good = q.all.map(c => hopeful(g, c)), out = [];
  for (const i of g.byKind[q.kind] || []) {
    const paths = []; for (let c = 0; c < q.all.length; c++) { const p = path(g, i, q.all[c], good[c]); if (!p) break; paths.push(p); }
    if (paths.length === q.all.length) out.push({ i, paths });
  }
  return out;
}
/** What can come next on chain k without a dead end: moves, single items and centuries, each with a rough count of answers it was seen in. */
export function next(g, q, k, limit = { states: 150, work: 1500000 }) {
  const chain = q.all[k] || [], steps = chain.map(parse), moves = new Map(), pins = new Map(), spans = new Map(); let work = 0;
  const lastMove = steps.map(s => !!s.move).lastIndexOf(true), last = steps[steps.length - 1], came = steps[lastMove], tail = steps.slice(lastMove + 1);
  const bump = (m, key, seen) => { if (!seen.has(key)) { seen.add(key); m.set(key, (m.get(key) || 0) + 1); } };
  for (const { i: root } of run(g, q)) {
    let states = [[root, -1]];
    for (const s of steps) {
      if (!s.move) { states = states.filter(([at]) => fits(g.items[at], s)); continue; }
      const seen = new Set(), to = [];
      for (const [at, prev] of states) for (const f of links(g, at, s)) { const key = f.to * 65536 + at; work++; if (f.to !== root && f.to !== prev && !seen.has(key) && to.length < limit.states) { seen.add(key); to.push([f.to, at]); } }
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
    if (work > limit.work) break;
  }
  const list = m => [...m].map(([step, n]) => ({ step, n })).sort((a, b) => b.n - a.n);
  return { moves: list(moves), pins: last ? list(pins) : [], spans: spans.size > 1 ? list(spans).sort((a, b) => parse(a.step).from - parse(b.step).from) : [] };
}
/** The shortest chain between two items, leaving out the kinds in skip, or null. */
export function connect(g, a, b, skip = []) {
  const from = new Map([[a, null]]); let edge = [a];
  while (edge.length && !from.has(b)) {
    const then = [];
    for (const at of edge) for (const [side, back] of [[g.items[at].out, false], [g.items[at].in, true]]) for (const f of side)
      if (!from.has(f.to) && (f.to === b || !skip.includes(g.items[f.to].kind))) { from.set(f.to, { at, f: { ...f, back } }); then.push(f.to); }
    edge = then;
  }
  if (!from.has(b)) return null;
  const out = []; for (let s = from.get(b); s; s = from.get(s.at)) out.unshift(s.f); return out;
}
/** Items whose name matches, best known first. */
export function search(g, text, n = 6, only) {
  const plain = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), t = plain(text.trim()); if (!t) return [];
  const hit = []; for (const it of only ? only.map(i => g.items[i]) : g.items) { const w = plain(it.name), at = w.indexOf(t); if (at >= 0) hit.push([at === 0 ? 0 : w[at - 1] === " " ? 1 : 2, -(it.out.length + it.in.length), it]); }
  return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(h => h[2]);
}
/** A step in plain words: [verb, what it reaches]. Filters have no verb. */
export function say(g, step, many) {
  const s = parse(step), K = g.world.kinds, one = w => (/^[aeio]|^un(?!i)/.test(w) ? "an " : "a ") + w;
  if (s.pin !== undefined) return ["", g.items[s.pin].name];
  if (!s.move) return ["", s.from < 0 ? "before 1500" : `in the ${s.from}s`];
  let verb = g.world.props[s.p].says[s.back ? 1 : 0]; if (many) verb = verb.replace(/^was /, "were ").replace(/^is /, "are ").replace("are a child of", "are children of").replace("are a parent of", "are parents of").replace("are the birthplace", "are birthplaces");
  const reach = s.kind ? [s.kind] : (g.reach ||= {})[s.p] ||= [...new Set(g.items.flatMap(it => it.out.filter(f => f.p === s.p).map(f => g.items[f.to].kind)))];
  return [verb, reach.length === 1 ? one(K[reach[0]][0]) : "something"];
}
