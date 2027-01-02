/* Question search: turns text into vectors with a small language model and finds the closest passages.
   Shared by the visitor's browser (worker.mjs) and the build step (.github/scripts/ask-index.mjs). */
import * as ort from "./vendor/ort.wasm.min.mjs";
import { Tokenizer } from "./vendor/tokenizers.min.mjs";

const STOP = new Set("a an and are as at be been by can could did do does for from had has have he her him his how i in is it its me my of on or she that the their them they this to was were what when where which who whose why will with would you your thad tiong jacob about any tell there s".split(" "));
export const words = t => (t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) || [])
  .filter(w => !STOP.has(w)).map(w => w.length > 3 ? w.replace(/(ies)$/, "y").replace(/([^s])s$/, "$1") : w);

/* Visitors say "he", "she", "they" or "you"; the search reads them all as Thad */
const plain = t => t.replace(/\b(he|she|they|you|him|them|i)['’]?(s|re)\b/gi, "Thad is").replace(/\b(he|she|they|you|yourself|himself|him|them|thad jacob tiong|thad tiong)\b/gi, "Thad").replace(/\b(his|hers|her|their|your)\b/gi, "Thad's").replace(/^Thad is (?=\w+ing\b)/, "Thad is ");

export async function makeEmbedder({ model, tokenizer, config, wasmPaths, wasmBinary }) {
  ort.env.wasm.numThreads = 1;
  if (wasmPaths) ort.env.wasm.wasmPaths = wasmPaths;
  if (wasmBinary) ort.env.wasm.wasmBinary = wasmBinary;
  const tok = new Tokenizer(tokenizer, config);
  const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
  return async text => {
    const ids = tok.encode(plain(text)).ids.slice(0, 256), n = ids.length, dims = [1, n];
    const big = f => new ort.Tensor("int64", BigInt64Array.from(ids, f), dims);
    const out = await session.run({ input_ids: big(x => BigInt(x)), attention_mask: big(() => 1n), token_type_ids: big(() => 0n) });
    const t = out.last_hidden_state, size = t.dims[2], v = new Float32Array(size);
    for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) v[j] += t.data[i * size + j];
    const len = Math.hypot(...v);
    return v.map(x => x / len);
  };
}

/* Meaning decides the order; matching rare words (project names, years) gives a small push. */
export function rank(index, question, vector) {
  const q = [...new Set(words(question))], total = index.passages.length;
  const idf = w => index.df[w] ? Math.log(1 + total / index.df[w]) : 0;
  const most = q.reduce((a, w) => a + (idf(w) || Math.log(1 + total)), 0) || 1;
  return index.passages.map((p, i) => {
    let close = -1;
    for (const row of p.rows) {
      let s = 0; const o = row * index.size;
      for (let j = 0; j < index.size; j++) s += vector[j] * index.vectors[o + j];
      if (s > close) close = s;
    }
    const has = new Set(p.words);
    const match = q.reduce((a, w) => a + (has.has(w) ? idf(w) : 0), 0) / most;
    return { i, close, match, score: p.none ? close : close + 0.25 * match };
  }).sort((a, b) => b.score - a.score);
}
