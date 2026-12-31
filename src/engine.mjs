// The graph engine: items, links, a property list, a shape check and one query shape. It knows nothing about science.
// Query: {kind, all: [chain, ...]}: items of a kind that satisfy every chain. A chain is a list of steps:
//   "prop" follows a link, "~prop:kind" follows it backward to that kind, "=5" keeps one item (its index), "@1800:1899" keeps a span of years.
// A chain never returns to the item it started from, nor straight back to the one it just left.
export function load(world, data) {
  const kinds = [...data.kinds], items = data.items.map(([q, k, name, year, about], i) => ({ i, q, kind: kinds[k], name, year, about: about || "", out: [], in: [] }));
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
export function connect(g, a, b, avoid = new Set()) {
  const { dull = {}, again = 0, skip = [] } = g.world, best = new Map(), heap = [[0, a, "", null]], names = Object.keys(g.world.props);
  const push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { heap[0] = x; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  while (heap.length) {
    const [cost, at, came, from] = pop(), key = at * 64 + names.indexOf(came) + 1; if (best.has(key)) continue; best.set(key, 1);
    if (at === b) { const out = []; for (let s = [cost, at, came, from]; s[3]; s = s[3].state) out.unshift(s[3].f); return out; }
    for (const [side, back] of [[g.items[at].out, false], [g.items[at].in, true]]) for (const f of side) {
      if (f.to !== b && (f.to === a || avoid.has(f.to) || skip.includes(g.items[f.to].kind))) continue;
      push([cost + (dull[f.p] ?? 2) + (f.p === came ? again : 0), f.to, f.p, { state: [cost, at, came, from], f: { ...f, back } }]);
    }
  }
  return null;
}
const plain = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Every item whose name or description has all the words, best match first: name before description, then best connected. */
export function search(g, text) {
  const words = plain(text).split(/\s+/).filter(Boolean); if (!words.length) return [];
  g.plain ||= g.items.map(it => [plain(it.name), plain(it.about)]); const hit = [];
  g.items.forEach((it, i) => { const [n, d] = g.plain[i]; if (!words.every(w => n.includes(w) || d.includes(w))) return;
    const at = n.indexOf(words.join(" ")), rank = at === 0 ? 0 : at > 0 && n[at - 1] === " " ? 1 : words.every(w => n.includes(w)) ? 2 : 3; hit.push([rank, -(it.out.length + it.in.length), it]); });
  return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(h => h[2]);
}
