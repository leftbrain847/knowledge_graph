// The sentence at the top of the page, as plain data: slots, the pin, the divider and the sections inside a kind. No page code here, so tests can cover it.
/** One place in the sentence: a single item, or a filter (cat, kind) that stands for whatever is closest. pin: it stays when the rest changes. */
export const empty = () => ({ item: null, cat: null, kind: null });
export const filled = s => s.item != null || s.cat != null;
const loose = l => l.filter(filled).map(s => ({ ...s, pin: false }));
/** Puts one thing in slot on, then moves to the first blank slot. moved: false when nothing is blank, so you stay and can keep swapping. */
export function put(slots, on, s) { const l = slots.map((x, n) => n === on ? s : x), blank = l.findIndex(x => !filled(x)); return { slots: l, on: blank < 0 ? on : blank, moved: blank >= 0 }; }
/** The same slot, narrowed to a category or type. With no category it is itself again. A pin stays on. */
export const narrow = (s, cat, kind) => ({ ...s, item: cat == null ? s.item : null, cat, kind });
/** What the sentence already uses, so the list never offers it twice: every other slot, and what a pin set aside. */
export const taken = (slots, on, park) => new Set([...slots.filter((_, n) => n !== on), ...(park?.before || []), ...(park?.after || [])].map(s => s.item).filter(i => i != null));
/** A told story as pieces to print. A name takes the punctuation right after it (mark), so the two never split across lines, and starts with a capital after a full stop (first). */
export const pieces = told => told.flatMap((x, z) => {
  const prev = told[z - 1], next = told[z + 1], lead = s => typeof s === "string" && /^[.,]/.test(s);
  if (typeof x === "string") { const t = prev && typeof prev !== "string" && lead(x) ? x.slice(1) : x; return t ? [t] : []; }
  return [{ i: x.i, first: !z || (typeof prev === "string" && /\.\s$/.test(prev)), mark: lead(next) ? next[0] : "" }];
});
/** What a pin sets aside. The pinned thing takes the slots from a up to b (the same number when it was found in the gap before slot a). */
export const aside = (slots, park, a, b) => ({ before: [...(park?.before || []), ...loose(slots.slice(0, a))], after: loose(slots.slice(b)) });
/** Lets the pin go: what was before it returns in front, and what was added since stays after it (or, if nothing was, what used to follow). gone: the pinned thing itself was removed. */
export function letGo(slots, park, gone = false) {
  const n = slots.findIndex(s => s.pin), since = loose(slots.slice(n + 1)), l = [...(park?.before || []), ...(gone ? [] : loose([slots[n]])), ...(since.length ? since : park?.after || [])];
  while (l.length < 2) l.push(empty()); return l;
}
/** Height of the sentence at each stop of the divider. 0 is one line, 1 is all but the divider's own bar; in between it is never taller than what is in it, always keeps a little of the story, and always leaves the bottom half room for its list. */
export const heights = (o, { all, head, body }) => o.stops.map(x => Math.round(x === 0 ? o.line : Math.min(all - o.bar - (x === 1 ? 0 : Math.min(o.list, o.share * all)), x === 1 ? all : Math.min(head + body, Math.max(head + Math.min(o.story, body), x * all)))));
/** The next stop up or down that looks different from this one. */
export function step(h, at, by) { let n = at + by; while (n > 0 && n < h.length - 1 && h[n] === h[at]) n += by; return Math.max(0, Math.min(h.length - 1, n)); }
/** Sections made from a kind (world.groups) act as kinds of their own, named "person/physicist". of: each item's sections. name: a section in words. base: back to the kind. */
export function sections(world, items) {
  const names = new Map(), groups = world.groups || {}, base = k => k.split("/")[0];
  for (const k in groups) { for (const x in groups[k].in) names.set(`${k}/${x}`, groups[k].in[x][0]); names.set(k + "/rest", groups[k].rest); }
  const of = items.map(it => {
    const G = groups[it.kind]; if (!G) return [it.kind];
    const list = Object.entries(G.in), about = it.about.toLowerCase(), fields = it.out.filter(f => f.p === "works_in").map(f => items[f.to].name.toLowerCase());
    let hit = list.filter(([, x]) => x[1].test(about)); if (!hit.length) hit = list.filter(([, x]) => fields.some(f => x[2].test(f)));
    return hit.length ? hit.map(([k]) => `${it.kind}/${k}`) : [`${it.kind}/rest`];
  });
  return { of, base, name: k => names.get(k) || world.kinds[k][1] };
}
/** Walks out from an item, nearest first, one ring at a time. Kinds in world.skip are only ever the ends. */
export function* rings(g, from) {
  const skip = g.world.skip || [], seen = new Set([from]); let edge = [from];
  while (edge.length) { const then = []; for (const at of edge) { if (at !== from && skip.includes(g.items[at].kind)) continue; for (const side of [g.items[at].out, g.items[at].in]) for (const f of side) if (!seen.has(f.to)) { seen.add(f.to); then.push(f.to); } } if (then.length) yield then; edge = then; }
}
