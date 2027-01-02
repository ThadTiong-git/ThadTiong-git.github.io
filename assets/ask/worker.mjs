import { makeEmbedder, rank } from "./core.mjs";
const at = f => new URL(f, import.meta.url).href;

/* The big files are kept in the browser after the first visit. Change the name when they change. */
const STORE = "ask-model-1";
async function get(file, onBytes) {
  let store = null;
  try {
    store = await caches.open(STORE);
    const hit = await store.match(at(file));
    if (hit) { const b = await hit.arrayBuffer(); onBytes(b.byteLength); return b; }
  } catch { store = null; }
  const r = await fetch(at(file));
  if (!r.ok) throw new Error(file + " " + r.status);
  const parts = []; let n = 0;
  for (const s = r.body.getReader(); ;) { const { done, value } = await s.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  if (store) { try { await store.put(at(file), new Response(all)); } catch { /* no room: it downloads again next time */ } }
  return all.buffer;
}

let index, embed;
async function start(version) {
  const data = await (await fetch(at("index.json?v=" + version))).json();
  const raw = Uint8Array.from(atob(data.vectors), c => c.charCodeAt(0));
  data.vectors = Float32Array.from(new Int8Array(raw.buffer), x => x / 254);
  index = data;
  const total = 38532000; let got = 0, shown = -1;
  const count = n => { got += n; const p = Math.min(99, Math.floor(got / total * 100)); if (p > shown) { shown = p; postMessage({ progress: p }); } };
  try {
    const json = b => JSON.parse(new TextDecoder().decode(b));
    const [model, wasm, tokenizer, config] = await Promise.all(["model/model.onnx", "vendor/ort-wasm-simd-threaded.wasm", "model/tokenizer.json", "model/tokenizer_config.json"].map(f => get(f, count)));
    embed = await makeEmbedder({ model: new Uint8Array(model), tokenizer: json(tokenizer), config: json(config), wasmBinary: wasm, wasmPaths: at("vendor/") });
    await embed("ready");
  } catch (e) { console.warn("Question search: using plain word matching.", e); embed = null; }
  postMessage({ ready: true });
}
let started;
onmessage = async ({ data }) => {
  if (data.start) { started = start(data.start).catch(e => { postMessage({ failed: String(e) }); throw e; }); started.catch(() => {}); return; }
  try {
    await started;
    const vector = embed ? await embed(data.question) : new Float32Array(index.size);
    const order = rank(index, data.question, vector), best = order[0], top = index.passages[best.i];
    const found = embed ? !top.none && best.close >= 0.35 : best.match > 0.2;
    const seen = new Set(), list = [];
    for (const r of order) {
      const p = index.passages[r.i];
      if (p.none || seen.has(p.url) || (list.length && r.score < 0.3)) continue;
      seen.add(p.url); list.push({ url: p.url, title: p.title, lines: p.lines });
      if (list.length === 3) break;
    }
    postMessage({ id: data.id, found, list: found ? list : [] });
  } catch (e) { postMessage({ id: data.id, failed: String(e) }); }
};
