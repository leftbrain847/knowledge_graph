// node build.mjs: puts the engine and the world into one page, web/knowledge_graph.html.
import { readFileSync as r, writeFileSync as w } from "node:fs";
const strip = f => r(new URL("src/" + f, import.meta.url), "utf8").replace(/^export /gm, "");
export const page = () => r(new URL("src/page.html", import.meta.url), "utf8").replace("/*CODE*/", () => strip("science.mjs") + strip("engine.mjs"));
if (process.argv[1]?.endsWith("build.mjs")) w(new URL("web/knowledge_graph.html", import.meta.url), page());
