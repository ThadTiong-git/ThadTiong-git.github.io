/* "Ask about my work": opens from the corner button or a koi. A mini AI chatbot (assets/mini) answers on the visitor's device.
   When it has no answer, the visitor can search the site's text instead (assets/ask, a larger download that only starts on that click). */
(function () {
  "use strict";
  var button = document.getElementById("ask-open");
  if (!button || !window.fetch || !window.Promise) { return; }
  button.hidden = false;
  var base = button.getAttribute("data-base"), version = button.getAttribute("data-version");
  var START = ["What does Thad do?", "Has Thad worked with robots?", "Which projects did Thad lead?", "What are Thad's skills?"];
  var panel, log, form, input, status, chips, worker, last = 0, waiting = {}, past = [], bot, loading, queue = Promise.resolve();
  try { past = JSON.parse(sessionStorage.getItem("ask") || "[]"); } catch (e) {}

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function link(url, text) { var a = el("a", "", text); a.href = base + url; return a; }

  var PAGES = { cv: "CV", publications: "Publications", patents: "Patents", awards: "Awards", talks: "Selected talks", portfolio: "Projects" };
  /* An answer from the mini chatbot: plain lines, "- " lines as a list, then the pages the facts came from */
  function reply(box, a) {
    var ul = null;
    a.text.split("\n").forEach(function (line) {
      var at = ul, e;
      if (line.indexOf("- ") === 0) { if (!ul) { at = ul = el("ul"); box.appendChild(ul); } e = el("li"); line = line.slice(2); at.appendChild(e); }
      else { ul = null; e = el("p"); box.appendChild(e); }
      line.split(/([\w.+-]+@[\w-]+\.\w+|(?:https:\/\/|www\.|linkedin\.com)[\w./-]+\w)/).forEach(function (part, i) {
        if (i % 2 === 0) { e.appendChild(document.createTextNode(part)); return; }
        var m = el("a", "", part); m.href = part.indexOf("@") > 0 ? "mailto:" + part : part.replace(/^(www|linkedin)/, "https://$1"); e.appendChild(m);
      });
    });
    if (a.links.length) {
      var p = el("p", "ask__also", a.links.length > 1 ? "Pages: " : "Page: ");
      a.links.forEach(function (x, i) { if (i) { p.appendChild(document.createTextNode(" · ")); } p.appendChild(link(x[0], x[1])); });
      box.appendChild(p);
    }
    if (a.search && window.Worker && window.WebAssembly) {
      var b = el("button", "ask__more", "Search the site's text (20 MB)"); b.type = "button";
      b.onclick = function () { search(a.search); input.focus({ preventScroll: true }); }; box.appendChild(b);
    }
  }
  function fill(box, a) {
    box.textContent = "";
    if (a.text) { reply(box, a); return; }
    if (a.failed) { box.appendChild(el("p", "", "The chatbot couldn't load. Please check your connection and try again, or browse the pages in the top menu.")); return; }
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
    var box = el("div", "ask__a"); box.appendChild(el("p", "ask__wait", "Thinking…")); log.appendChild(box);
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
      else if (d.ready) { status.textContent = ""; }
      else if (d.id) { done(d.id, d); }
      else if (d.failed) { stop(); }
    };
    worker.onerror = stop;
    worker.postMessage({ start: version });
  }
  function stop() {
    if (worker) { worker.terminate(); } worker = null; status.textContent = "";
    Object.keys(waiting).forEach(function (id) { done(id, { failed: true }); });
  }
  function done(id, a) {
    var w = waiting[id]; if (!w) { return; } delete waiting[id];
    fill(w.box, a); show(w.box);
    if (!a.failed) { keep(w.q, { found: a.found, list: a.list }); }
  }
  function keep(q, a, state) { past.push({ q: q, a: a, s: state }); past = past.slice(-20); try { sessionStorage.setItem("ask", JSON.stringify(past)); } catch (e) {} }

  /* The mini chatbot: about 1 MB, loaded when the window opens */
  function load() {
    if (loading) { return loading; }
    var at = base + "/assets/mini/", v = "?v=" + version;
    function get(name, kind) { return fetch(at + name + v).then(function (r) { if (!r.ok) { throw new Error(name); } return r[kind](); }); }
    loading = Promise.all([import(at + "mini.mjs" + v), get("model.json", "json"), get("model.bin", "arrayBuffer")]).then(function (x) {
      bot = x[0].makeMini(x[1], x[2]); bot.names = {};
      Object.keys(x[1].facts.projects).forEach(function (k) { var p = x[1].facts.projects[k]; bot.names[p.url] = p.name; });
      var old = past.filter(function (t) { return t.s; }).pop(); if (old) { bot.restore(old.s); }
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function ask(question) {
    question = question.trim().slice(0, 300); if (!question) { return; }
    chips.hidden = true; var box = say(question); show(box);
    queue = queue.then(load).then(function () {
      var a = bot.ask(question), out = { text: a.text, links: a.links.filter(function (u) { return u !== "/"; }).map(function (u) { return [u, bot.names[u] || PAGES[u.split("/")[1]] || "About"]; }) };
      if (["lost", "unknown", "near"].indexOf(a.intent) >= 0) { out.search = question; }
      fill(box, out); show(box); keep(question, out, bot.state());
    }).catch(function () { fill(box, { failed: true }); show(box); });
  }
  function search(question) {
    start();
    var box = say(question), id = ++last; waiting[id] = { q: question, box: box }; show(box);
    if (worker) { worker.postMessage({ id: id, question: question }); } else { stop(); }
  }

  function build() {
    panel = el("section", "ask"); panel.id = "ask-panel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ask about my work");
    var head = el("div", "ask__head"); head.appendChild(el("strong", "", "Ask about my work"));
    var x = el("button", "ask__close"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'; x.onclick = close; head.appendChild(x); panel.appendChild(head);
    log = el("div", "ask__log"); log.setAttribute("aria-live", "polite"); log.tabIndex = 0; log.setAttribute("aria-label", "Questions and answers");
    log.appendChild(el("p", "ask__a", "Hi! I'm a mini AI chatbot trained only on Thad's professional information. Ask me in English about projects, skills, papers, patents or awards."));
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
    var foot = el("p", "ask__note"); status = el("span", "ask__status"); status.setAttribute("role", "status"); foot.appendChild(status); foot.appendChild(el("span", "", "Disclaimer: this is a lightweight AI model (a very small LLM) and can make mistakes. It should point you to relevant projects and details, so please check the linked pages. Questions stay on your device.")); panel.appendChild(foot);
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(); } });
    document.body.appendChild(panel);
  }
  function open() {
    if (!panel) { build(); }
    panel.hidden = false; button.setAttribute("aria-expanded", "true"); load();
    if (past.length) { show(log.lastChild); }
    input.focus({ preventScroll: true });
  }
  function close() { panel.hidden = true; button.setAttribute("aria-expanded", "false"); button.focus({ preventScroll: true }); }
  button.addEventListener("click", function () { if (panel && !panel.hidden) { close(); } else { open(); } });
})();
