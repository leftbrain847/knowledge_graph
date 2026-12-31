// Turns steps and chains into natural sentences. The verbs come from the world's property list; nothing here changes an answer.
import { parse, links, fits } from "./engine.mjs";
const foundVerb = (g, kind) => (g.world.found[kind] || ["discovered"])[0];
const one = w => (/^[aeio]|^un(?!i)/.test(w) ? "an " : "a ") + w;
export const sayYear = y => y < 0 ? `${1 - y} BC` : String(y);
/** A step as the builder shows it: [verb, what it reaches, words after]. from is the kind the step leaves. */
export function say(g, step, many, from) {
  const s = parse(step), W = g.world, K = W.kinds;
  if (s.pin !== undefined) return ["", g.items[s.pin].name, ""];
  if (!s.move) return ["", s.from < 0 ? "before 1500" : `in the ${s.from}s`, ""];
  const reach = s.kind ? [s.kind] : (g.reach ||= {})[s.p] ||= [...new Set(g.items.flatMap(it => it.out.filter(f => f.p === s.p).map(f => g.items[f.to].kind)))];
  let [verb, after = ""] = W.props[s.p].says[s.back ? 1 : 0].replace("{found}", foundVerb(g, s.back ? s.kind : from)).split("{}").map(x => x.trim());
  if (many) verb = verb.replace(/^was(?= |$)/, "were").replace(/^is /, "are ").replace(/^has$/, "have").replace("are a child of", "are children of").replace("are a parent of", "are parents of").replace("are the birthplace", "are birthplaces");
  const own = s.p === "found_by" && s.back && (W.found[s.kind] || [])[1];
  return [verb, own || (reach.length === 1 ? (W.anyone || {})[reach[0]] || one(K[reach[0]][0]) : "something"), after];
}
const the = n => /^(University|National|Royal|Nobel|Fields|Turing|Abel|Copley|Wolf|United|Technical|Institute|College|École|Max Planck|Free) /.test(n) && !/^(Royal Holloway|Abel [A-Z]?[a-z]+$)/.test(n) ? "the " + n : n;
/** An item named inside a sentence, with what it is the first time. */
export function noun(g, i, full = true) {
  const it = g.items[i], kind = it.kind, what = full && it.about && it.about.length < 75 ? it.about : "";
  if (kind === "asteroid") return "the asteroid " + it.name;
  if (kind === "crater") return "the crater " + it.name;
  if (it.name === "Moon") return "the Moon";
  if (kind === "unit") return `the ${it.name}` + (what ? ` (${what})` : "");
  if (kind === "person" || kind === "element" || kind === "field" || kind === "country" || kind === "prize" || kind === "org") return the(it.name);
  if (kind === "invention" && /^[a-z]/.test(it.name) && !/(ing|ics|s|oil|wire)$/.test(it.name)) return "the " + it.name + (what ? ` (${what})` : "");
  return it.name + (what && !what.toLowerCase().includes(it.name.toLowerCase()) ? ` (${what})` : "");
}
const list = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
// [how a sentence starts, how it goes on after "who", "which" or a comma]
const PHRASE = {
  found_by: [["{Found} by @", "{found} by @"], ["{Found} @", "who {found} @"]], written_by: [["Written by @", "written by @"], ["Wrote @", "who wrote @"]],
  student_of: [["Studied under @", "who studied under @"], ["Taught @", "who taught @"]], child_of: [["Child of @", "a child of @"], ["Parent of @", "a parent of @"]],
  spouse: [["Married to @", "who was married to @"], ["Married to @", "who was married to @"]], influenced_by: [["Influenced by @", "who was influenced by @"], ["Influenced @", "who influenced @"]],
  won: [["Won @", "who won @"], ["Won by @", "won by @"]], works_in: [["Worked in @", "who worked in @"], ["The field of @", "the field of @"]],
  studied_at: [["Studied at @", "who studied at @"], ["Where @ studied", "where @ studied"]], worked_at: [["Worked at @", "who worked at @"], ["Where @ worked", "where @ worked"]],
  named_after: [["Named after @", "named after @"], ["Namesake of @", "the namesake of @"]], born_in: [["Born in what is now @", "who was born in what is now @"], ["Birthplace of @", "the birthplace of @"]],
  sibling_of: [["Sibling of @", "a sibling of @"], ["Sibling of @", "a sibling of @"]], worked_with: [["Worked closely with @", "who worked closely with @"], ["Worked closely with @", "who worked closely with @"]],
  shared_prize: [["Won the same prize as @", "who won the same prize as @"], ["Won the same prize as @", "who won the same prize as @"]], known_for: [["Known for @", "who is known for @"], ["Made famous by @", "made famous by @"]],
  flew_on: [["Flew on @", "who flew on @"], ["Carried @", "which carried @"]], took_part_in: [["Took part in @", "who took part in @"], ["Attended by @", "attended by @"]], buried_at: [["Buried at @", "who is buried at @"], ["Resting place of @", "the resting place of @"]],
  died_of: [["Died of @", "who died of @"], ["Killed @", "which killed @"]], is_on: [["On @", "on @"], ["Home to @", "home to @"]], part_of: [["Part of @", "part of @"], ["Includes @", "which includes @"]],
  kind_of: [["A kind of @", "a kind of @"], ["Includes @", "which includes @"]], based_on: [["Builds on @", "which builds on @"], ["Led to @", "which led to @"]],
  is_in: [["In @", "in @"], ["Home to @", "home to @"]]
};
const up = s => s[0].toUpperCase() + s.slice(1);
/** Why an answer fits one chain, as a sentence without its subject. The last step lists up to three of what it reached. */
export function because(g, root, chain, path) {
  if (!path.length) return "";
  const parts = []; let at = root, prev = -1; const moves = chain.map(parse);
  let m = -1; path.forEach((f, n) => {
    m++; while (!moves[m].move) m++; const s = moves[m], last = n === path.length - 1, tail = moves.slice(m + 1);
    const all = last ? [f, ...links(g, at, s).filter(x => x.to !== f.to && x.to !== root && x.to !== prev && tail.every(t => fits(g.items[x.to], t)))] : [f];
    const found = foundVerb(g, g.items[f.back ? f.to : at].kind), tmpl = (PHRASE[f.p] || [["Linked to @", "linked to @"], ["Linked to @", "linked to @"]])[f.back ? 1 : 0][n ? 1 : 0].replace("{Found}", up(found)).replace("{found}", found);
    const names = all.slice(0, 3).map(x => noun(g, x.to, all.length < 3) + (x.year ? ` in ${sayYear(x.year)}` : f.p === "found_by" && f.back && g.items[x.to].year != null ? ` in ${sayYear(g.items[x.to].year)}` : ""));
    if (all.length > 3) names.push(`${(all.length - 3).toLocaleString()} more`);
    parts.push(tmpl.replace("@", () => list(names))); prev = at; at = f.to;
  });
  const note = g.items[at].note; return up(parts.join(", ")) + "." + (note ? " " + note : "");
}
/** One link as a full sentence. */
export function fact(g, a, f) {
  const s = say(g, f.back ? `~${f.p}:${g.items[f.to].kind}` : f.p, false, g.items[a].kind);
  return up(`${noun(g, a, false)} ${s[0]} ${noun(g, f.to, false)}${s[2] ? " " + s[2] : ""}${f.year ? " in " + sayYear(f.year) : ""}.`);
}
/** A chain as prose in pieces: strings, and items as {i}. A new sentence starts every few links, from the last thing named. */
export function tell(g, root, path, long = 3) {
  const out = [{ i: root }]; let at = root;
  path.forEach((f, n) => { const back = f.back ? 1 : 0, found = foundVerb(g, g.items[f.back ? f.to : at].kind), start = n % long === 0;
    if (start && n) out.push(". ", { i: at });
    const t = start ? ` ${f.p === "found_by" ? (back ? found : "was " + found + " by") : g.world.verb[f.p][back].replace("has the crater", "has")} @` : ", " + (PHRASE[f.p] ? PHRASE[f.p][back][1] : "linked to @").replace("{found}", found);
    const [pre, post] = t.split("@"); out.push(pre, { i: f.to }); if (post) out.push(post); if (f.year) out.push(` in ${sayYear(f.year)}`); if (f.withdrawn) out.push(" (since withdrawn)"); at = f.to; });
  out.push("."); return out;
}
/** Names the prize two people won in the same year. */
function prizeWith(g, i, f) { const theirs = g.items[f.to].out.filter(x => x.p === "won"), w = g.items[i].out.find(x => x.p === "won" && x.year === f.year && theirs.some(y => y.to === x.to && y.year === x.year)); return w ? `won the ${w.year} ${g.items[w.to].name} alongside` : g.world.verb.shared_prize[0]; }
/** What can follow an item, broad first: [heading, count, [[verb, links], ...]], always in the world's own order. */
export function joints(g, i, skip = []) {
  const it = g.items[i], by = {};
  for (const [side, back] of [[it.out, false], [it.in, true]]) for (const f of side) if (!skip.includes(f.to)) { const v = f.p === "shared_prize" ? prizeWith(g, i, f) : f.p === "found_by" ? (back ? foundVerb(g, g.items[f.to].kind) : "was " + foundVerb(g, it.kind) + " by") : g.world.verb[f.p][back ? 1 : 0]; ((by[f.p] ||= {})[v] ||= []).push({ ...f, back }); }
  return g.world.broad.map(([t, ps]) => { const vs = ps.flatMap(p => Object.entries(by[p] || {})); vs.forEach(v => v[1].sort((a, b) => g.items[b.to].out.length + g.items[b.to].in.length - g.items[a.to].out.length - g.items[a.to].in.length)); return [t, vs.reduce((n, v) => n + v[1].length, 0), vs]; }).filter(x => x[1]);
}
