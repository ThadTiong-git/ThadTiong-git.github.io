/* Mini AI Chatbot: a tiny transformer that runs in plain JavaScript.
   It was trained from scratch only on Thad's professional information. The model picks what to say;
   names, numbers and dates are filled in from the fact sheet, so it can't misquote them. */
export function makeMini(meta, buffer) {
  const { d, h, n, first, vocab, facts } = meta, W = {}, dh = d / h; let at = 0;
  for (const [name, r, c] of meta.parts) {
    const s = new Float32Array(buffer, at, r); at += 4 * r; const q = new Int8Array(buffer, at, r * c); at += r * c; at += (4 - at % 4) % 4;
    const a = new Float32Array(r * c); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) a[i * c + j] = q[i * c + j] * s[i]; W[name] = a;
  }
  const id = {}; vocab.forEach(([k, w], i) => id[k + w] = i);
  const known = vocab.filter(([k, w]) => k === "q" && w[0] !== "@" && w[0] !== "<").map(x => x[1]), SEP = id["s<sep>"], EOS = id["r<eos>"];

  /* ---- reading the question (same steps as norm.py) ---- */
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), P = facts.projects;
  const alias = Object.entries(P).flatMap(([k, p]) => p.alias.map(a => [a, k])).sort((a, b) => b[0].length - a[0].length || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([a, k]) => [new RegExp("(^|[^a-z0-9@])" + esc(a) + "(?![a-z0-9])", "g"), k]);
  const SWAP = [["c/c++", " cpp "], ["c++", " cpp "], ["c#", " csharp "], ["r&d", " rnd "], ["ph.d", " phd "], ["3d", " threed "], ["3-d", " threed "], ["wi-fi", " wifi "], ["m.s.", " masters "], ["b.s.", " bachelors "]];
  function stem(w) {
    if (w[0] === "@" || w.length < 5) return w.length === 4 && w[3] === "s" && !"sui".includes(w[2]) ? w.slice(0, 3) : w;
    for (const [end, rep] of [["ies", "y"], ["ing", ""], ["ed", ""], ["es", ""], ["s", ""]]) if (w.endsWith(end) && w.length - end.length >= 3 && !w.endsWith("ss")) { w = w.slice(0, -end.length) + rep; break; }
    if (w.length > 4 && w.at(-1) === w.at(-2) && !"aeiouls".includes(w.at(-1))) w = w.slice(0, -1);
    return w.length > 3 && w.at(-1) === "e" ? w.slice(0, -1) : w;
  }
  function norm(t) {
    t = t.replaceAll("ConTact", " @contact ").replaceAll("\u2019", "'").toLowerCase() + " ";
    for (const [a, b] of SWAP) t = t.replaceAll(a, b);
    for (const [r, k] of alias) t = t.replace(r, (m, pre) => pre + ` @${k} `);
    for (const [a, b] of meta.contr) t = t.replaceAll(a, b);
    t = t.replaceAll("thad jacob tiong", "thad").replaceAll("thad tiong", "thad");
    const out = [];
    for (let w of t.match(/@?[a-z0-9]+/g) || []) { w = meta.person.includes(w) ? "thad" : w[0] === "@" ? w : stem(w); if (!(w === "thad" && out.at(-1) === "thad")) out.push(w); }
    return out.slice(0, 40);
  }
  /* Close spellings: "arduno" is read as "arduino" */
  function near(w, list, max) {
    let best = null, score = max + 1;
    for (const v of list) {
      if (Math.abs(v.length - w.length) >= score || v.length < 4) continue;
      let a = [], b = Array.from({ length: v.length + 1 }, (_, i) => i), low, before = null;
      for (let i = 1; i <= w.length; i++) { a = [i]; low = i; for (let j = 1; j <= v.length; j++) { let c = Math.min(b[j] + 1, a[j - 1] + 1, b[j - 1] + (w[i - 1] !== v[j - 1])); if (before && i > 1 && j > 1 && w[i - 1] === v[j - 2] && w[i - 2] === v[j - 1]) c = Math.min(c, before[j - 2] + 1); a[j] = c; if (c < low) low = c; } before = b; b = a; if (low >= score) break; }
      const c = b[v.length]; if (c < score && w[0] === v[0]) { score = c; best = v; }
    }
    return best;
  }
  const names = Object.entries(P).flatMap(([k, p]) => p.alias.filter(a => /^[a-z]{6,}$/.test(a)).map(a => [a, k])), nameOf = Object.fromEntries(names);
  const readWord = w => {
      if (id["q" + w] !== undefined) return w;
      if (/^\d+$/.test(w)) return "<num>";
      if (w.length >= 6) { const p = near(w, names.map(x => x[0]), w.length > 7 ? 2 : 1); if (p) return "@" + nameOf[p]; }
      if (w.length >= 6) { const k = near(w, known, w.length >= 8 ? 2 : 1); if (k) return k; }
      return "<unk>";
  };
  const read = t => norm(t).map(readWord);
  /* The first word of the question the model has never seen, as the visitor typed it */
  const unknown = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).find(w => { const n = norm(w); return !n.length || n.some(x => readWord(x) === "<unk>"); });

  /* ---- the transformer, one word at a time ---- */
  const lin = (x, w, b, r) => { const c = x.length, o = new Float32Array(r); for (let i = 0; i < r; i++) { let s = b ? b[i] : 0; const k = i * c; for (let j = 0; j < c; j++) s += w[k + j] * x[j]; o[i] = s; } return o; };
  const ln = (x, w, b) => { let m = 0, v = 0; for (const a of x) m += a; m /= d; for (const a of x) v += (a - m) ** 2; v = Math.sqrt(v / d + 1e-5); return x.map((a, i) => (a - m) / v * w[i] + b[i]); };
  function runner() {
    const mem = Array.from({ length: n }, () => []); let pos = 0;
    return tok => {
      let x = new Float32Array(d); for (let i = 0; i < d; i++) x[i] = W["emb.weight"][tok * d + i] + W["pos.weight"][pos * d + i]; pos++;
      for (let l = 0; l < n; l++) {
        const p = `blocks.${l}.`, t = lin(ln(x, W[p + "n1.weight"], W[p + "n1.bias"]), W[p + "qkv.weight"], W[p + "qkv.bias"], 3 * d); mem[l].push(t);
        const y = new Float32Array(d);
        for (let a = 0; a < h; a++) {
          const o = a * dh, s = mem[l].map(m => { let z = 0; for (let i = 0; i < dh; i++) z += t[o + i] * m[d + o + i]; return z / Math.sqrt(dh); }), top = Math.max(...s); let sum = 0;
          for (let i = 0; i < s.length; i++) sum += s[i] = Math.exp(s[i] - top);
          s.forEach((z, k) => { const m = mem[l][k]; for (let i = 0; i < dh; i++) y[o + i] += z / sum * m[2 * d + o + i]; });
        }
        const u = lin(y, W[p + "out.weight"], W[p + "out.bias"], d); for (let i = 0; i < d; i++) x[i] += u[i];
        const f = lin(ln(x, W[p + "n2.weight"], W[p + "n2.bias"]), W[p + "a.weight"], W[p + "a.bias"], W[p + "a.bias"].length).map(z => z > 0 ? z : 0), g = lin(f, W[p + "b.weight"], W[p + "b.bias"], d); for (let i = 0; i < d; i++) x[i] += g[i];
      }
      return x;
    };
  }
  const replies = Object.entries(meta.says).flatMap(([k, list]) => list.map(i => [...k.split(" ").map(Number), ...meta.texts[i], EOS - first]));
  const words = vocab.length - first, out = x => lin(ln(x, W["norm.weight"], W["norm.bias"]), W["emb.weight"].subarray(first * d), null, words);

  /* ---- filling in facts ---- */
  const cap = s => s.startsWith("i-Tex") ? s : s[0].toUpperCase() + s.slice(1);
  function fill(toks) {
    let p = null, s = null, r = null, intent = "", body = "", cut = false; const links = [], G = facts.general;
    const go = u => { if (u && !links.includes(u)) links.push(u); };
    for (const w of toks) {
      if (w[0] === "~") { intent = w.slice(1); continue; } if (w[0] === "@") { p = w.slice(1); go(P[p].url); continue; } if (w[0] === "#") { s = w.slice(1); continue; } if (w.length > 1 && w[0] === "!") { r = w.slice(1); continue; }
      let t = w; const k = (w.match(/^\{(\w+)\}$/) || [])[1];
      if (k) {
        if (k === "skill") t = s ? facts.skills[s].label : ""; else if (k === "role" && r) t = facts.roles[r].name;
        else if (k === "ev" && s) { t = facts.skills[s].ev.map(([q, why]) => { go(P[q].url); return `- ${P[q].name}: ${why}`; }).join("\n"); }
        else if (k === "fit" && r) t = facts.roles[r].skills.map(q => { const e = facts.skills[q].ev[0]; if (e) go(P[e[0]].url); return `- ${cap(facts.skills[q].label)}` + (e ? `, as in ${P[e[0]].name}: ${e[1]}` : ", listed on the CV"); }).join("\n");
        else if (p && P[p][k] !== undefined) t = P[p][k]; else if (G[k] !== undefined) { t = G[k]; go(facts.links[k]); } else { cut = true; t = ""; }
        if (/^$|[.!?]\s*$|\n$/.test(body) && t) t = t[0] === "-" ? t : k === "email" || k === "linkedin" ? t : cap(t);
        if (/[.!?]$/.test(t)) t = t.replace(/\.$/, "\u0001");
      }
      if (w === "\n") body = body.trimEnd() + "\n"; else if (/^[.,!?;:)]$/.test(w)) body = body.trimEnd() + w + " "; else body += t + " ";
    }
    body = body.replace(/\u0001\s*\./g, ".").replace(/\u0001/g, ".").replace(/" ([^"]*?) "/g, '"$1"').replace(/ +\n/g, "\n").replace(/ ([.,!?])/g, "$1").trim();
    return { text: cut ? "" : body, intent, project: p, skill: s, role: r, links: links.slice(0, 3) };
  }

  let ctx = "", prev = "";
  return {
    norm, read, every: () => replies.map(r => fill(r.slice(0, -1).map(i => vocab[first + i][1]))), reset() { ctx = ""; prev = ""; },
    state: () => [ctx, prev], restore(a) { [ctx, prev] = a; },
    ask(question, pick = Math.random) {
      const before = [ctx, prev], a = this.once(question, pick); if (a.intent !== "lost") return a;
      for (const part of question.split(/[.!?,;:]+/).map(s => s.trim()).filter(Boolean).reverse()) {   // long message: try its parts, last one first
        if (part.length > question.length - 3) break;
        [ctx, prev] = before; const b = this.once(part, pick); if (!["lost", "hi", "ack"].includes(b.intent)) return b;
      }
      [ctx, prev] = before; return a;
    },
    once(question, pick) {
      const q = read(question), step = runner(); let x; if (!q.length) q.push("<unk>");
      for (const t of [id["c" + ctx] ?? id.c, id["p" + (prev ? "~" + prev : "")] ?? id.p, ...q.map(w => id["q" + w]), SEP]) x = step(t);
      const toks = []; let sure = 1, open = replies;
      for (let i = 0; i < 60; i++) {
        const o = out(x), top = Math.max(...o); let sum = 0; const e = Array.from(o, z => { const v = Math.exp(z - top); sum += v; return v; });
        const can = new Set(open.map(r => r[i])); let best = -1; for (const w of can) if (best < 0 || o[w] > o[best]) best = w;   // only checked replies
        const word = vocab[first + best][1], code = word.length > 1 && "~@#!".includes(word[0]);
        if (code || i < 2) sure = Math.min(sure, e[best] / sum);
        else { const near = [...can].filter(w => o[w] > o[best] - 2); best = near[Math.floor(pick() * near.length)]; }   // small variety in wording
        open = open.filter(r => r[i] === best); const tok = first + best; if (tok === EOS) break; toks.push(vocab[tok][1]); x = step(tok);
      }
      const a = fill(toks); a.sure = sure; a.read = q;
      if (!a.text || sure < .35) { Object.assign(a, { text: "I'm not sure I understood that. Could you rephrase it? You can ask about Thad's projects, skills, papers, patents or awards.", links: [], intent: "lost" }); return a; }
      const odd = q.includes("<unk>") && !q.some(w => w[0] === "@") && (["skill", "fit"].includes(a.intent) || a.intent === "what") && unknown(question);
      if (odd) { const t = a.text.replace(/^Yes(, from what I can infer)?\. /, ""); a.text = `I don't know the word "${odd.slice(0, 30)}", so this may not be what you mean.\n${t}`; }
      prev = a.intent; ctx = a.project ? "@" + a.project : a.skill ? "#" + a.skill : a.role ? "!" + a.role : ["ack", "thanks", "sure"].includes(a.intent) ? ctx : "";
      return a;
    }
  };
}
