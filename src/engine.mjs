// The graph engine: items, statements, a property list, a shape check and one query shape. Knows nothing about science.
// Item: {id, type, name, year, facts: [{p, to, year?, withdrawn?}]}. IDs are the engine's own; names are only labels.
// Query: {type, all: [chain, ...]}: items of a type that satisfy every chain. A chain is a list of steps:
//   "prop" follows a link, "~prop:type" follows it backward to that type, "=id" pins the item reached, "!" at the end asks for withdrawn claims.
export function load(world) {
  const items = [], byName = {};
  for (const [type, text] of Object.entries(world.raw)) for (const line of text.trim().split("\n")) {
    const [name, year, links] = line.split("|");
    const it = { id: "K" + (items.length + 1), type, name, year: year ? Number(year) : null, facts: [], links: links || "" };
    if (byName[type + "/" + name]) throw new Error("twice: " + name);
    byName[type + "/" + name] = it; items.push(it);
  }
  const g = { world, items, byId: Object.fromEntries(items.map(i => [i.id, i])), back: {} };
  for (const it of items) {
    for (const part of it.links.split(";").map(s => s.trim()).filter(Boolean)) {
      const at = part.indexOf(":"), p = part.slice(0, at), def = world.props[p];
      if (!def) throw new Error(`${it.name}: unknown property ${p}`);
      if (!def[2].includes(it.type)) throw new Error(`${it.name}: a ${it.type} can't have ${p}`);
      for (let v of part.slice(at + 1).split(",").map(s => s.trim())) {
        const f = { p }; if (v.endsWith("?")) { f.withdrawn = true; v = v.slice(0, -1); }
        const [name, y] = v.split("@"); if (y) f.year = Number(y);
        const to = def[3].map(t => byName[t + "/" + name]).find(Boolean);
        if (!to) throw new Error(`${it.name}: ${p} points at nothing: ${name}`);
        f.to = to.id; it.facts.push(f); (g.back[to.id] ||= []).push({ ...f, to: it.id });
      }
    }
    delete it.links;
  }
  return g;
}
export function parse(step) {
  const m = /^(~?)([a-z_]+)(?::([a-z]+))?(?:=(K\d+))?(!?)$/.exec(step);
  if (!m) throw new Error("bad step " + step);
  return { back: !!m[1], p: m[2], type: m[3], pin: m[4], withdrawn: !!m[5] };
}
export function follow(g, id, step) {
  const s = typeof step === "string" ? parse(step) : step;
  return (s.back ? g.back[id] || [] : g.byId[id].facts).filter(f => f.p === s.p && !!f.withdrawn === s.withdrawn && (!s.type || g.byId[f.to].type === s.type) && (!s.pin || s.pin === f.to));
}
/** The links that satisfy a chain from an item, or null. A chain never comes back to an item it already used. */
export function path(g, id, chain, used = [id]) {
  if (!chain.length) return [];
  for (const f of follow(g, id, chain[0])) {
    if (used.includes(f.to)) continue;
    const rest = path(g, f.to, chain.slice(1), [...used, f.to]);
    if (rest) return [{ ...f, back: parse(chain[0]).back }, ...rest];
  }
  return null;
}
export function run(g, q) {
  const out = [];
  for (const it of g.items) {
    if (it.type !== q.type) continue;
    const paths = q.all.map(c => path(g, it.id, c));
    if (paths.every(Boolean)) out.push({ it, paths });
  }
  return out;
}
/** Every step that can come next on chain k and still leaves an answer, with how many answers it leaves. */
export function next(g, q, k) {
  const chain = q.all[k] || [], steps = new Set(), found = [];
  const last = chain.length ? parse(chain[chain.length - 1]) : null;
  const types = !last ? [q.type] : last.type ? [last.type] : last.back ? g.world.props[last.p][2] : g.world.props[last.p][3];
  for (const t of types) for (const [p, d] of Object.entries(g.world.props)) {
    if (d[2].includes(t)) steps.add(p);
    if (d[3].includes(t)) for (const from of d[2]) steps.add(`~${p}:${from}`);
  }
  for (const s of steps) {
    const all = q.all.slice(); all[k] = [...chain, s];
    const n = run(g, { type: q.type, all }).length; if (n) found.push({ step: s, n });
  }
  return found;
}
/** A step in plain words: [what the link says, what it reaches]. */
export function say(g, step) {
  const { types: T, props: P } = g.world, s = parse(step), d = P[s.p], reach = s.type ? [s.type] : s.back ? d[2] : d[3];
  const one = w => (/^[aeiou]/.test(w) && w !== "unit" ? "an " : "a ") + w;
  return [(s.withdrawn ? "had a withdrawn claim: " : "") + d[s.back ? 1 : 0], s.pin ? g.byId[s.pin].name : reach.length === 1 ? one(T[reach[0]][0]) : "something"];
}
