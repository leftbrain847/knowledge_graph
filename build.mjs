// node build.mjs: puts the engine, the sentence, the world and its facts into one page, web/knowledge_graph.html.
import { readFileSync as r, writeFileSync as w } from "node:fs";
const src = f => r(new URL("src/" + f, import.meta.url), "utf8");
export const page = () => src("page.html").replace("/*DATA*/", () => src("world.json").replace(/</g, "\\u003c")).replace("/*CODE*/", () => (src("science.mjs") + src("engine.mjs") + src("words.mjs") + src("sentence.mjs")).replace(/^import .*$/gm, "").replace(/^export /gm, ""));
if (process.argv[1]?.endsWith("build.mjs")) w(new URL("web/knowledge_graph.html", import.meta.url), page());
