/* Runs after Jekyll: reads the finished pages and writes the passages the question search answers from.
   Usage: node .github/scripts/ask-index.mjs <site folder> */
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const site = path.resolve(process.argv[2] || "_site"), ask = process.argv[3] ? path.resolve(process.argv[3]) : path.join(site, "assets/ask");
const { makeEmbedder, words } = await import(pathToFileURL(path.join(ask, "core.mjs")));
const hints = JSON.parse(fs.readFileSync(new URL("./ask-hints.json", import.meta.url), "utf8"));
const read = p => fs.readFileSync(path.join(site, p), "utf8");
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", middot: "·", times: "×", deg: "°", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
const text = h => h.replace(/<[^>]+>/g, "").replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m).replace(/\s+/g, " ").trim();
const main = h => { const a = h.search(/<section class="page__content"|<div class="archive"/); return h.slice(a, h.indexOf('<div class="page__footer"')).replace(/<script[\s\S]*?<\/script>|<footer[\s\S]*?<\/footer>|<nav[\s\S]*?<\/nav>/g, ""); };
const title = h => text(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]);

/* Split a page into headed sections; each keeps its paragraphs and list items as separate lines */
function sections(html) {
  const out = [{ head: "", up: "", id: "", lines: [] }]; let h2 = "";
  for (const m of html.matchAll(/<(h[234])([^>]*)>([\s\S]*?)<\/\1>|<(p|li)(?=[ >])[^>]*>([\s\S]*?)(?=<\/\4>|<(?:ul|ol|li|p|h\d|div)[ >])/g)) {
    if (m[1]) { const head = text(m[3]); out.push({ head, up: m[1] === "h2" ? "" : h2, id: (m[2].match(/id="([^"]+)"/) || [])[1] || "", lines: [] }); if (m[1] === "h2") h2 = head; }
    else { const t = text(m[5]); if (t) out.at(-1).lines.push((m[4] === "li" ? "- " : "") + t); }
  }
  return out.filter(s => s.lines.length);
}
const P = []; const add = (url, name, lines, extra = {}) => P.push({ url, title: name, lines, ...extra });

const home = read("index.html"), about = sections(main(home));
add("/", "About Thad", about[0].lines);
for (const s of about.slice(1)) if (/^(Projects I|Personal)/.test(s.head)) add("/#" + s.id, s.head, s.lines, { whole: true });
const side = [...home.slice(home.indexOf("author__urls"), home.indexOf('id="main"') > 0 ? home.indexOf("</ul>", home.indexOf("author__urls social-icons")) : undefined).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => [text(m[1]), (m[1].match(/href="([^"]+)"/) || [])[1]]);
add("/", "Contact", side.map(([t, href]) => "- " + (href && !href.startsWith("mailto:") ? t + ": " + href.replace(/^https:\/\/(www\.)?/, "") : t)), { whole: true });

for (const f of fs.readdirSync(path.join(site, "portfolio"), { withFileTypes: true }).filter(d => d.isDirectory())) {
  const url = `/portfolio/${f.name}/`, h = read(url + "index.html"), name = title(h);
  for (const s of sections(main(h))) if (!/^Images?$/.test(s.head)) add(url + (s.id ? "#" + s.id : ""), name + (s.head ? ": " + s.head : ""), s.lines);
}
for (const s of sections(main(read("cv/index.html")))) {
  if (!s.id || /^(Projects led|Personal projects|Publications|Selected talks|Patents|Awards|Academic honors)/.test(s.head) || s.up === "Awards") continue;
  add("/cv/#" + s.id, s.head, s.lines);
}
const awards = sections(main(read("awards/index.html")));
add("/awards/", "Competition awards", awards.filter(s => s.up === "Competition awards").flatMap(s => s.lines.map(l => `${l} (${s.head === "Earlier" ? "earlier" : s.head})`)));
for (const s of awards.filter(s => !s.up)) add("/awards/#" + s.id, s.head, s.lines);
const pat = main(read("patents/index.html"));
const granted = pat.split(/<h2 id="approved/)[0];
const cards = h => [...h.matchAll(/<div class="patent-card">([\s\S]*?)<\/div>/g)].map(m => [...m[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map(x => text(x[1])).filter(Boolean).join(". "));
add("/patents/", "Patents", [...cards(granted), ...cards(pat.slice(granted.length))].map(x => "- " + x));
const pubs = main(read("publications/index.html"));
const list = h => [...h.matchAll(/<article[\s\S]*?<\/article>/g)].map(m => ({ name: text(m[0].match(/<h2[\s\S]*?<\/h2>/)[0]), href: m[0].match(/href="([^"]+)"/)[1].replace(/^https?:\/\/[^/]+/, ""), lines: [...m[0].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(x => text(x[1])).filter(Boolean) }));
add("/publications/", "Publications", [text(pubs.match(/<p>([\s\S]*?)<\/p>/)[1]), ...list(pubs.split("Conference Papers")[0]).map(a => "- " + a.name + ". " + a.lines[0])], { first: true });
for (const a of list(pubs)) add(a.href, a.name, a.lines, { kind: "paper" });
const talks = list(main(read("talks/index.html")));
add("/talks/", "Selected talks and demos", talks.map(a => `- ${a.name}. ${a.lines[1]}, ${a.lines[0]}`), { whole: true });

/* Questions the site has no answer to, so they don't get a wrong one */
P.push({ url: "", title: "none", lines: [], none: true });

/* Every passage gets one vector for the whole text, one per longer line and one per search hint */
const load = f => fs.readFileSync(path.join(ask, f));
const embed = await makeEmbedder({ model: load("model/model.onnx"), tokenizer: JSON.parse(load("model/tokenizer.json")), config: JSON.parse(load("model/tokenizer_config.json")), wasmBinary: load("vendor/ort-wasm-simd-threaded.wasm"), wasmPaths: pathToFileURL(path.join(ask, "vendor") + path.sep).href });
const rows = [], df = {};
for (const p of P) {
  const key = p.url + "|" + p.title, about = p.title.split(":")[0], extra = hints[key] || []; if (hints[key]) delete hints[key];
  const clean = p.lines.map(l => l.replace(/^- /, ""));
  const part = p.url.startsWith("/portfolio/") && !p.none ? p.title.split(": ") : [], ask = { undefined: ["What is X?", "Tell me about the X project"], "My part": ["What was Thad's role in X?", "What did Thad do on X?"], Results: ["How well does X work? Results and accuracy of X"], Papers: ["Papers about X"], Awards: ["Did X win any awards?"], Patent: ["Is X patented?"] };
  const names = part[0] ? part[0].replace(/\(Formerly /, "or ").replace(/[()]/g, "") : "";
  const texts = [...(p.none ? [] : [p.title + ". " + clean.join(" ")]), ...extra, ...(part.length ? (ask[part[1]] || []).map(q => q.replace("X", names)) : [])];
  if (!p.whole && !p.first && !p.kind && clean.length > 1) for (const l of clean) if (l.length > 30) texts.push(about + ": " + l);
  p.rows = []; for (const t of texts) { p.rows.push(rows.length); rows.push(await embed(t)); }
  p.words = p.none ? [] : [...new Set(words([p.title, ...clean, ...extra].join(" ")))]; for (const w of p.words) df[w] = (df[w] || 0) + 1;
}
if (Object.keys(hints).length) console.warn("Hints without a matching passage:", Object.keys(hints));
if (P.length < 60) throw new Error("Only " + P.length + " passages found; the page layout may have changed");
const size = rows[0].length, bytes = Buffer.alloc(rows.length * size); rows.forEach((v, i) => v.forEach((x, j) => bytes.writeInt8(Math.max(-127, Math.min(127, Math.round(x * 254))), i * size + j)));
fs.writeFileSync(path.join(process.argv[4] || ask, "index.json"), JSON.stringify({ size, df, vectors: bytes.toString("base64"), passages: P.map(({ url, title, lines, rows, words, none }) => ({ url, title, lines, rows, words, none })) }));
console.log(P.length + " passages, " + rows.length + " vectors");
if (process.argv[5]) for (const p of P) console.log("\n#", p.url, "|", p.title, "\n  " + p.lines.map(l => l.slice(0, 130)).join("\n  "));
