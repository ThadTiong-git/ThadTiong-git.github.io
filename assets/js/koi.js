/* The koi: swim through the empty parts of the page and can be dragged away.
   They look for a way around text and pictures; when they have to cross them they dive, turning small and faint.
   A press without dragging opens the chat, like the button in the corner (ask.js does the opening).
   The fish button in the top bar picks none, one or several; the choice is remembered. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", button = document.getElementById("ask-open"), chooser = document.getElementById("koi-toggle");
  if (!button) { return; }

  /* ---- Drawing: [fill, path, outlined]. The koi faces right; its points are bent while it swims ---- */
  var PARTS = [
    ["b", "M90 31C86 15 73 9 64 12C69 21 74 28 80 32Z", 1], ["b", "M90 49C86 65 73 71 64 68C69 59 74 52 80 48Z", 1],
    ["b", "M60 35C56 28 50 26 46 27C49 32 52 35 55 37Z", 1], ["b", "M60 45C56 52 50 54 46 53C49 48 52 45 55 43Z", 1],
    ["b", "M38 40C26 35 15 25 3 24C9 32 14 37 18 40C14 43 9 48 3 56C15 55 26 45 38 40Z", 1],
    ["c", "M113 40C109 29 93 26 76 29C58 32 44 37 30 40C44 43 58 48 76 51C93 54 109 51 113 40Z", 1],
    ["a", "M103 33C95 28 84 30 84 37C87 45 98 43 104 39Z"], ["a", "M71 31C60 33 53 38 57 42C65 49 77 47 77 40C77 35 75 31 71 31Z"], ["a", "M47 37C41 38 38 40 40 41C44 43 49 42 50 40Z"],
    ["b", "M84 40C74 37.5 62 37.5 52 40C62 42.5 74 42.5 84 40Z", 1],
    ["line", "M111 36C115 34 117 31 118 28M111 44C115 46 117 49 118 52"],
    ["eye", "M103 33.5C103 31 99.2 31 99.2 33.5C99.2 36 103 36 103 33.5Z"], ["eye", "M103 46.5C103 44 99.2 44 99.2 46.5C99.2 49 103 49 103 46.5Z"]
  ];
  function draw(svg) {
    return PARTS.map(function (p) {
      var e = document.createElementNS(NS, "path"), bits = p[1].match(/[MCZ]|-?[\d.]+/g), out = [], i = 0;
      e.setAttribute("class", "koi-" + p[0] + (p[2] ? " koi-edge" : "")); e.setAttribute("d", p[1]); svg.appendChild(e);
      while (i < bits.length) { if (/[MCZ]/.test(bits[i])) { out.push(bits[i++]); } else { out.push([+bits[i], +bits[i + 1]]); i += 2; } }
      return [e, out];
    });
  }
  /* On small screens the corner button shortens to "Ask" once the visitor starts reading */
  function words() { button.classList.toggle("pond--quiet", window.scrollY > 120); }
  window.addEventListener("scroll", words, { passive: true }); words();

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), small = window.matchMedia("(max-width: 767px)");
  /* On a phone there is one smaller koi: it fades while the page scrolls, swipes scroll through it, and a tap opens the chat */
  var CELL = 16, moving = 0, MANY = 3, SIZES = [1, 0.84, 0.7];
  var school = [], clock = 0, last = 0, running = false, mouse = null, kept = [];
  try { kept = JSON.parse(sessionStorage.getItem("koi")) || []; } catch (e) { kept = []; }

  /* ---- What is in the way: text, pictures and controls. Page content is kept in page coordinates, so scrolling is cheap ---- */
  var still = null, busy = [];
  function textRects(root, add) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange(), n;
    while ((n = walker.nextNode())) { if (n.data.trim()) { range.selectNodeContents(n); Array.prototype.forEach.call(range.getClientRects(), add); } }
    root.querySelectorAll("img, button, input, video, iframe").forEach(function (e) { add(e.getBoundingClientRect()); });
  }
  function survey() {
    var main = document.getElementById("main"), side = document.querySelector(".sidebar"), foot = document.querySelector(".page__footer"), sy = window.scrollY, H = window.innerHeight, sideRects = [];
    if (!still) {
      still = [];
      var fixed = side && getComputedStyle(side).position === "fixed";
      var add = function (r) { if (r.width > 1 && r.height > 1) { still.push([r.left, r.top + sy, r.right, r.bottom + sy]); } };
      [main, foot].forEach(function (root) { if (root) { textRects(root, add); } });
      if (fixed) { textRects(side, function (r) { if (r.width > 1) { sideRects.push([r.left, r.top, r.right, r.bottom]); } }); still = still.filter(function (r) { return !sideRects.some(function (s) { return Math.abs(s[0] - r[0]) < 1 && Math.abs(s[1] + sy - r[1]) < 1; }); }); }
      still.side = sideRects;
    }
    busy = still.filter(function (r) { return r[3] > sy && r[1] < sy + H; }).map(function (r) { return [r[0], r[1] - sy, r[2], r[3] - sy]; }).concat(still.side);
    [".masthead", "#ask-panel", "#ask-open"].forEach(function (q) { var e = document.querySelector(q), r = e && e.getBoundingClientRect(); if (r && r.width) { busy.push([r.left, r.top, r.right, r.bottom]); } });
  }
  function covers(x, y, pad) { return busy.some(function (r) { return x > r[0] - pad && x < r[2] + pad && y > r[1] - pad && y < r[3] + pad; }); }

  function covers(x, y, pad) { return busy.some(function (r) { return x > r[0] - pad && x < r[2] + pad && y > r[1] - pad && y < r[3] + pad; }); }

  /* ---- One koi ---- */
  function Koi(n) {
    var me = this, was = kept[n], W = window.innerWidth, H = window.innerHeight;
    me.n = n; me.size = small.matches ? 0.6 : SIZES[n]; me.turn = was ? was[2] : Math.PI;
    me.x = was ? was[0] * W : W * [0.8, 0.5, 0.95][n]; me.y = was ? was[1] * H : H * [0.75, 0.9, 0.3][n];
    /* A new koi appears in open water, away from the others */
    for (var i = 0, best = -1; !was && i < 80; i++) {
      var x = 40 + Math.random() * (W - 80), y = 40 + Math.random() * (H - 80);
      if (covers(x, y, 36)) { continue; }
      var room = school.reduce(function (m, f) { return Math.min(m, Math.hypot(f.x - x, f.y - y)); }, 300);
      if (room > best) { best = room; me.x = x; me.y = y; }
    }
    me.vx = Math.cos(me.turn) * 30; me.vy = Math.sin(me.turn) * 30;
    me.phase = n * 2; me.power = 0.6; me.deep = 0; me.life = was ? 1 : 0; me.leaving = false;
    me.path = []; me.rest = 0; me.shy = null; me.held = null; me.dash = 0; me.over = false; me.look = 0; me.clear = -1;
    var el = me.el = document.createElement("div"), svg = document.createElementNS(NS, "svg"), grip = document.createElementNS(NS, "ellipse");
    el.className = "koi koi-" + (n + 1); el.style.setProperty("--koi-name", "koi-" + (n + 1)); el.setAttribute("aria-hidden", "true"); svg.setAttribute("viewBox", "-6 -6 132 92"); svg.setAttribute("focusable", "false");
    me.body = draw(svg);
    /* A clear shape around the koi, so it is easy to take hold of */
    [["class", "koi-grip"], ["cx", 62], ["cy", 40], ["rx", 68], ["ry", 42]].forEach(function (a) { grip.setAttribute(a[0], a[1]); });
    svg.appendChild(grip); el.appendChild(svg); document.body.appendChild(el);
    me.grab();
  }

  Koi.prototype.bend = function () {
    var phase = this.phase, power = this.power;
    this.body.forEach(function (b) {
      var d = "";
      b[1].forEach(function (q) {
        if (typeof q === "string") { d += q; return; }
        var t = Math.max(0, (112 - q[0]) / 110);
        d += q[0] + " " + (q[1] + Math.sin(phase - t * 3.6) * t * t * 13 * power).toFixed(1) + " ";
      });
      b[0].setAttribute("d", d);
    });
  };

  /* Finding a way: a coarse grid where taken cells cost a lot, so the koi goes around when it can */
  Koi.prototype.plan = function () {
    survey();
    var me = this, half = small.matches ? 12 : 20, shy = me.shy, path = me.path = [], others = school.filter(function (f) { return f !== me && !f.leaving; }), W = window.innerWidth, H = window.innerHeight, nx = Math.ceil(W / CELL), ny = Math.ceil(H / CELL), n = nx * ny, cost = new Float32Array(n).fill(1), i, x, y;
    function fill(r, pad, c) {
      var x0 = Math.max(0, Math.floor((r[0] - pad) / CELL + 0.5)), x1 = Math.min(nx - 1, Math.floor((r[2] + pad) / CELL - 0.5)), y0 = Math.max(0, Math.floor((r[1] - pad) / CELL + 0.5)), y1 = Math.min(ny - 1, Math.floor((r[3] + pad) / CELL - 0.5));
      for (y = y0; y <= y1; y++) { for (x = x0; x <= x1; x++) { if (cost[y * nx + x] < c) { cost[y * nx + x] = c; } } }
    }
    busy.forEach(function (r) { fill(r, half + 14, 2); }); busy.forEach(function (r) { fill(r, half, 40); });
    if (shy && clock < shy[2]) { fill([shy[0] - 190, shy[1] - 190, shy[0] + 190, shy[1] + 190], 0, 9); }
    for (i = 0; i < n; i++) { x = i % nx; y = (i / nx) | 0; if (x < 2 || y < 2 || x > nx - 3 || y > ny - 3) { cost[i] = Math.max(cost[i], 40); } }
    /* Cheapest way from here to everywhere (Dijkstra with cost buckets) */
    var from = Math.min(ny - 1, Math.max(0, (me.y / CELL) | 0)) * nx + Math.min(nx - 1, Math.max(0, (me.x / CELL) | 0)), dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), q = [[from]], k, c, j, d, v;
    dist[from] = 0;
    for (k = 0; k < q.length; k++) {
      if (!q[k]) { continue; }
      for (j = 0; j < q[k].length; j++) {
        c = q[k][j]; if ((dist[c] | 0) < k) { continue; }
        x = c % nx; y = (c / nx) | 0;
        for (d = 0; d < 8; d++) {
          var ax = x + [1, -1, 0, 0, 1, 1, -1, -1][d], ay = y + [0, 0, 1, -1, 1, -1, 1, -1][d];
          if (ax < 0 || ay < 0 || ax >= nx || ay >= ny) { continue; }
          v = ay * nx + ax; var to = dist[c] + cost[v] * (d < 4 ? 1 : 1.42);
          if (to < dist[v]) { dist[v] = to; prev[v] = c; (q[to | 0] = q[to | 0] || []).push(v); }
        }
      }
    }
    /* A roomy place some way off, reached without crossing much, and not where the visitor dragged the koi away from */
    var best = -1, score = -Infinity;
    for (k = 0; k < 90; k++) {
      c = (Math.random() * n) | 0; if (cost[c] > 2) { continue; }
      x = (c % nx + 0.5) * CELL; y = (((c / nx) | 0) + 0.5) * CELL;
      var gone = Math.hypot(x - me.x, y - me.y), s = Math.min(gone, 620) / 620 + (cost[c] === 1 ? 0.5 : 0) - Math.max(0, dist[c] - gone / CELL * 1.5) / 60 + Math.random() * 0.4;
      if (gone < 120) { s -= 1; }
      if (shy && clock < shy[2] && Math.hypot(x - shy[0], y - shy[1]) < 260) { s -= 3; }
      /* Several koi spread out */
      others.forEach(function (f) { var g = f.path[f.path.length - 1] || [f.x, f.y]; if (Math.hypot(x - g[0], y - g[1]) < 220) { s -= 0.8; } });
      if (s > score) { score = s; best = c; }
    }
    if (best < 0) { return; }
    for (c = best; c !== -1 && c !== from; c = prev[c]) { path.unshift([(c % nx + 0.5) * CELL, (((c / nx) | 0) + 0.5) * CELL]); }
  };

  Koi.prototype.swim = function (dt) {
    var me = this, W = window.innerWidth, H = window.innerHeight, speed;
    if (!me.held) {
      while (me.path.length > 1 && Math.hypot(me.path[0][0] - me.x, me.path[0][1] - me.y) < 26) { me.path.shift(); }
      var goal = me.path[0], d = goal ? Math.hypot(goal[0] - me.x, goal[1] - me.y) : 0;
      if (me.path.length === 1 && d < 22) { me.path = []; goal = null; me.rest = clock + 2 + Math.random() * 5; }
      if (!goal && clock > me.rest) { me.plan(); me.rest = clock + 2; goal = me.path[0]; d = goal ? Math.hypot(goal[0] - me.x, goal[1] - me.y) : 0; }
      me.dash = Math.max(0, me.dash - dt * 0.8);
      var want = goal ? (me.over ? 95 : 50) + 210 * me.dash * me.dash : 5, ux = goal ? (goal[0] - me.x) / (d || 1) : Math.cos(me.turn), uy = goal ? (goal[1] - me.y) / (d || 1) : Math.sin(me.turn), ease = Math.min(1, dt * (goal ? 3.2 : 1.2));
      /* It waits for a mouse that comes close */
      if (mouse && !me.over && !me.dash && Math.hypot(mouse[0] - me.x, mouse[1] - me.y) < 95) { want *= 0.15; ease = Math.min(1, dt * 6); }
      me.vx += (ux * want - me.vx) * ease; me.vy += (uy * want - me.vy) * ease;
      me.x += me.vx * dt; me.y += me.vy * dt;
      me.x = Math.min(W - 24, Math.max(24, me.x)); me.y = Math.min(H - 24, Math.max(24, me.y));
    } else { me.vx *= 0.9; me.vy *= 0.9; }
    speed = Math.hypot(me.vx, me.vy);
    if (speed > 2) { var a = Math.atan2(me.vy, me.vx) - me.turn; a = Math.atan2(Math.sin(a), Math.cos(a)); me.turn += a * Math.min(1, dt * 3.4); }
    /* Ten times a second: is the koi on top of something, or about to be? Then it dives until it is clear again */
    if (clock > me.look) {
      me.look = clock + 0.1; var reach = small.matches ? 16 : 26, pad = small.matches ? 9 : 15, c = Math.cos(me.turn) * reach, s = Math.sin(me.turn) * reach;
      var hit = !me.held && (covers(me.x, me.y, pad) || covers(me.x + c, me.y + s, pad / 2) || covers(me.x - c, me.y - s, pad / 2) || covers(me.x + c + me.vx * 0.35, me.y + s + me.vy * 0.35, 1));
      /* Dive at once, but come up only after staying clear for a moment, so it never flickers at the edge of a line */
      if (hit) { me.clear = clock; }
      me.over = !me.held && (hit || (small.matches && clock < moving) || clock - me.clear < 0.6);
      if (me.over && !me.path.length) { me.rest = 0; }
      me.el.classList.toggle("koi--deep", me.over || me.leaving);
    }
    me.deep += ((me.over ? 1 : 0) - me.deep) * Math.min(1, dt * 7);
    me.life = Math.min(1, Math.max(0, me.life + (me.leaving ? -dt : dt) * 1.6));
    me.power += ((me.held ? 1.15 : Math.min(1.2, 0.32 + speed / 105)) - me.power) * Math.min(1, dt * 4);
    me.phase += dt * (me.held ? 13 : 2.4 + speed * 0.06);
    me.el.style.transform = "translate(" + me.x.toFixed(1) + "px," + me.y.toFixed(1) + "px) rotate(" + me.turn.toFixed(3) + "rad) scale(" + (me.size * (1 - me.deep * 0.16) * (0.6 + me.life * 0.4)).toFixed(3) + ")";
    me.el.style.opacity = ((1 - me.deep * 0.72) * me.life).toFixed(2);
    me.bend();
  };

  Koi.prototype.grab = function () {
    var me = this, el = me.el;
    el.addEventListener("pointerdown", function (e) {
      if (e.button) { return; }
      e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add("koi--held");
      me.held = { dx: me.x - e.clientX, dy: me.y - e.clientY, x: e.clientX, y: e.clientY, moved: false, from: [me.x, me.y] };
    });
    el.addEventListener("pointermove", function (e) {
      var h = me.held;
      if (!h) { return; }
      if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > (small.matches ? 10 : 5)) { h.moved = true; }
      if (!h.moved || small.matches) { return; }
      var x = e.clientX + h.dx, y = e.clientY + h.dy;
      me.vx = me.vx * 0.7 + (x - me.x) * 8; me.vy = me.vy * 0.7 + (y - me.y) * 8; me.x = x; me.y = y;
    });
    function release(e) {
      var h = me.held;
      if (!h) { return; }
      me.held = null; el.classList.remove("koi--held");
      if (!h.moved || small.matches) { if (!h.moved && e.type === "pointerup") { button.click(); } return; }
      /* Keep away from where it was in the visitor's way for the next minute */
      me.shy = [h.from[0], h.from[1], clock + 60]; me.vx = Math.cos(me.turn) * 60; me.vy = Math.sin(me.turn) * 60; me.dash = 1; me.plan();
    }
    el.addEventListener("pointerup", release); el.addEventListener("pointercancel", release);
  };
  window.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { mouse = [e.clientX, e.clientY]; } }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { mouse = null; });
  document.addEventListener("selectstart", function (e) { if (school.some(function (f) { return f.held; })) { e.preventDefault(); } });

  /* ---- Keeping time ---- */
  function step(now) {
    if (!running) { return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    school.forEach(function (f) { f.swim(dt); });
    school = school.filter(function (f) { if (f.leaving && f.life === 0) { f.el.remove(); return false; } return true; });
    if (school.length) { requestAnimationFrame(step); } else { running = false; }
  }

  /* ---- When the page moves or changes ---- */
  var later;
  function again(ms) { clearTimeout(later); later = setTimeout(function () { if (running) { school.forEach(function (f) { if (!f.held) { f.plan(); } }); } }, ms); }
  window.addEventListener("scroll", function () { if (running) { moving = clock + 0.35; survey(); school.forEach(function (f) { f.look = 0; }); again(160); } }, { passive: true });
  function forget() { still = null; again(200); }
  /* A phone hides and shows its address bar while scrolling; only a new width moves the text */
  var width = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth === width) { again(200); return; } width = window.innerWidth; forget(); }); window.addEventListener("load", forget);
  if (window.ResizeObserver && document.getElementById("main")) { new ResizeObserver(forget).observe(document.getElementById("main")); }
  new MutationObserver(function () { again(350); }).observe(button, { attributes: true, attributeFilter: ["aria-expanded"] });
  window.addEventListener("pagehide", function () {
    try { sessionStorage.setItem("koi", JSON.stringify(school.filter(function (f) { return !f.leaving; }).map(function (f) { return [f.x / window.innerWidth, f.y / window.innerHeight, f.turn]; }))); } catch (e) { /* private mode */ }
  });

  /* ---- How many: none, one or several ---- */
  var count = 1, names = { 0: "no fish", 1: "one fish", 3: "several fish" };
  try { var saved = localStorage.getItem("koi"); if (saved !== null && names[saved]) { count = +saved; } } catch (e) { /* private mode */ }
  function shown() { return small.matches ? Math.min(count, 1) : count; }
  function next() { return count === 0 ? 1 : count === 1 && !small.matches ? MANY : 0; }
  function decide() {
    var want = calm.matches ? 0 : shown(), here;
    if (want) { survey(); }
    school.forEach(function (f) { f.leaving = f.n >= want; f.size = small.matches ? 0.6 : SIZES[f.n]; });
    here = school.map(function (f) { return f.n; });
    for (var n = 0; n < want; n++) { if (here.indexOf(n) < 0) { school.push(new Koi(n)); } }
    kept = [];
    if (want && !running) {
      running = true; last = performance.now();
      requestAnimationFrame(step);
    }
    if (chooser) {
      chooser.setAttribute("data-count", shown()); chooser.setAttribute("aria-label", "Fish: " + names[shown()] + ". Switch to " + names[next()]); chooser.title = "Switch to " + names[next()];
    }
  }
  if (chooser) { chooser.addEventListener("click", function () { count = next(); try { localStorage.setItem("koi", count); } catch (e) { /* private mode */ } decide(); }); }
  [calm, small].forEach(function (m) { m.addEventListener("change", decide); });
  decide();
})();
