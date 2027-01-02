/* "Ask about my work": opens from the left panel. Answers are passages quoted from this site, found on the visitor's device. */
(function () {
  "use strict";
  var button = document.getElementById("ask-open");
  if (!button || !window.Worker || !window.WebAssembly) { return; }
  button.hidden = false;
  var base = button.getAttribute("data-base"), version = button.getAttribute("data-version");
  var START = ["What does Thad do?", "Has Thad worked with robots?", "Which projects did Thad lead?", "What are Thad's skills?"];
  var panel, log, form, input, status, chips, worker, ready = false, last = 0, waiting = {}, past = [];
  try { past = JSON.parse(sessionStorage.getItem("ask") || "[]"); } catch (e) {}

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function link(url, text) { var a = el("a", "", text); a.href = base + url; return a; }

  function fill(box, a) {
    box.textContent = "";
    if (a.failed) { box.appendChild(el("p", "", "The search couldn't load. Please check your connection and try again, or browse the pages in the top menu.")); return; }
    if (!a.found) {
      box.appendChild(el("p", "", "I couldn't find that on this site. Try asking about projects, skills, papers, patents or awards."));
      var mail = document.querySelector('.author__urls a[href^="mailto:"]');
      if (mail) { var p = el("p", "", "For anything else, email "), m = el("a", "", mail.textContent.trim()); m.href = mail.href; p.appendChild(m); p.appendChild(document.createTextNode(".")); box.appendChild(p); }
      return;
    }
    var top = a.list[0], used = 0, shown = 0, ul = null;
    var h = el("p", "ask__title"); h.appendChild(link(top.url, top.title)); box.appendChild(h);
    top.lines.every(function (line) {
      if (shown && used + line.length > 900) { return false; }
      used += line.length; shown++;
      if (line.indexOf("- ") === 0) { if (!ul) { ul = el("ul"); box.appendChild(ul); } ul.appendChild(el("li", "", line.slice(2))); }
      else { ul = null; box.appendChild(el("p", "", line)); }
      return true;
    });
    if (shown < top.lines.length) { var more = el("p"); more.appendChild(link(top.url, "See " + (top.lines.length - shown) + " more on the page")); box.appendChild(more); }
    if (a.list.length > 1) {
      var also = el("p", "ask__also", "Related: ");
      a.list.slice(1).forEach(function (x, i) { if (i) { also.appendChild(document.createTextNode(" · ")); } also.appendChild(link(x.url, x.title)); });
      box.appendChild(also);
    }
  }
  function say(question) {
    log.appendChild(el("p", "ask__q", question));
    var box = el("div", "ask__a"); box.appendChild(el("p", "ask__wait", "Searching…")); log.appendChild(box);
    return box;
  }
  /* Show a new answer from its question down, so long answers start at the top */
  function show(box) { log.scrollTop = box.previousSibling.offsetTop - log.offsetTop - 8; }

  function start() {
    if (worker) { return; }
    status.textContent = "Getting ready…";
    try { worker = new Worker(base + "/assets/ask/worker.mjs", { type: "module" }); } catch (e) { stop(); return; }
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.progress !== undefined) { status.textContent = "Getting ready… " + d.progress + "%"; }
      else if (d.ready) { ready = true; status.textContent = ""; }
      else if (d.id) { done(d.id, d); }
      else if (d.failed) { stop(); }
    };
    worker.onerror = stop;
    worker.postMessage({ start: version });
  }
  function stop() {
    if (worker) { worker.terminate(); } worker = null; ready = false; status.textContent = "";
    Object.keys(waiting).forEach(function (id) { done(id, { failed: true }); });
  }
  function done(id, a) {
    var w = waiting[id]; if (!w) { return; } delete waiting[id];
    fill(w.box, a); show(w.box);
    if (!a.failed) { past.push({ q: w.q, a: { found: a.found, list: a.list } }); past = past.slice(-20); try { sessionStorage.setItem("ask", JSON.stringify(past)); } catch (e) {} }
  }
  function ask(question) {
    question = question.trim().slice(0, 300); if (!question) { return; }
    chips.hidden = true; start();
    var box = say(question), id = ++last; waiting[id] = { q: question, box: box }; show(box);
    if (worker) { worker.postMessage({ id: id, question: question }); } else { stop(); }
  }

  function build() {
    panel = el("section", "ask"); panel.id = "ask-panel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ask about my work");
    var head = el("div", "ask__head"); head.appendChild(el("strong", "", "Ask about my work"));
    var x = el("button", "ask__close"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'; x.onclick = close; head.appendChild(x); panel.appendChild(head);
    log = el("div", "ask__log"); log.setAttribute("aria-live", "polite"); log.tabIndex = 0; log.setAttribute("aria-label", "Questions and answers");
    log.appendChild(el("p", "ask__a", "Ask a question in English and I'll find the answer in what Thad has written on this site."));
    past.forEach(function (t) { fill(say(t.q), t.a); });
    panel.appendChild(log);
    chips = el("div", "ask__chips"); chips.hidden = past.length > 0;
    START.forEach(function (q) { var b = el("button", "", q); b.type = "button"; b.onclick = function () { ask(q); input.focus({ preventScroll: true }); }; chips.appendChild(b); });
    panel.appendChild(chips);
    form = el("form", "ask__form"); input = el("input"); input.type = "text"; input.maxLength = 300; input.autocomplete = "off"; input.placeholder = "Type a question"; input.setAttribute("aria-label", "Your question"); input.enterKeyHint = "send";
    var send = el("button"); send.type = "submit"; send.setAttribute("aria-label", "Ask"); send.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    form.appendChild(input); form.appendChild(send);
    form.onsubmit = function (e) { e.preventDefault(); var q = input.value; input.value = ""; ask(q); };
    panel.appendChild(form);
    var foot = el("p", "ask__note"); status = el("span", "ask__status"); status.setAttribute("role", "status"); foot.appendChild(status); foot.appendChild(el("span", "", "Quoted from this site by a small search model. Your question stays on your device.")); panel.appendChild(foot);
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); } });
    document.body.appendChild(panel);
  }
  function open() {
    if (!panel) { build(); }
    panel.hidden = false; button.setAttribute("aria-expanded", "true"); start();
    if (past.length) { show(log.lastChild); }
    input.focus({ preventScroll: true });
  }
  function close() { panel.hidden = true; button.setAttribute("aria-expanded", "false"); button.focus({ preventScroll: true }); }
  button.addEventListener("click", function () { if (panel && !panel.hidden) { close(); } else { open(); } });
})();
