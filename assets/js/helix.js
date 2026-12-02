/* Homepage hero: a vanilla port of the "helix ribbon hero" pattern, laid out
   like April's business card. APRIL / WRAY lands letter by letter with the
   kicker above and the card's rule and tagline below. Scrolling pulls the two
   lines apart while a ribbon of project images, bent round a helix, rises
   through the screen and spins past. When it has gone, six projects drop into
   a captioned, clickable grid.
   Markup lives in index.html under [data-hx]. Ribbon images come from the
   JSON block #hx-ribbon (3:2 images, up to fourteen). */
(function () {
  var root = document.querySelector("[data-hx]");
  if (!root) return;
  var stage = root.querySelector(".hx-stage");
  var view = root.querySelector(".hx-view");
  var group = root.querySelector(".hx-group");
  var screw = root.querySelector(".hx-screw");
  var l1 = root.querySelector(".hx-l1");
  var l2 = root.querySelector(".hx-l2");
  var kicker = root.querySelector(".hx-kicker");
  var foot = root.querySelector(".hx-foot");
  var hint = root.querySelector(".hx-hint");
  var grid = root.querySelector(".hx-grid");
  var gridHead = root.querySelector(".hx-gridhead");
  var dataEl = document.getElementById("hx-ribbon");
  if (!stage || !view || !group || !screw || !l1 || !l2 || !grid || !dataEl) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var projects = JSON.parse(dataEl.textContent).slice(0, 14);
  var ribbon = projects.slice().reverse();
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".hx-card"));

  // ---- motion helpers ----
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeSine(t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); }
  function px(v) { return v.toFixed(2) + "px"; }

  var PHASE = {
    chrome: [0, 0.07], split: [0.08, 0.36], helix: [0.02, 0.62],
    grid: [0.53, 0.63], gridStagger: 0.026, gridScroll: [0.8, 1],
    calmOut: [0.04, 0.2], calmIn: [0.42, 0.58]
  };
  var HELIX = { perTurn: 7, slices: 4, pitch: 1.3, tiltZ: -11, tiltX: -7 };
  var S = HELIX.slices;

  // ---- split the name into letters for the intro ----
  function letters(el, delay0) {
    var text = el.textContent.trim();
    el.textContent = "";
    var first = null;
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement("span");
      s.className = "hx-ch";
      s.style.animationDelay = (delay0 + i * 0.05).toFixed(3) + "s";
      s.textContent = text[i];
      el.appendChild(s);
      if (!first) first = s;
    }
    return first;
  }
  var lead = letters(l1, 0.08);
  letters(l2, 0.34);

  // ---- ribbon slices: two faces per slice so text never reads mirrored ----
  var slices = [];
  ribbon.forEach(function (pr) {
    for (var j = 0; j < S * 2; j++) {
      var d = document.createElement("div");
      d.className = "hx-slice";
      d.style.backgroundImage = "url(\"" + pr.src + "\")";
      screw.appendChild(d);
      slices.push(d);
    }
  });
  var n = ribbon.length;

  var L = { W: 0, H: 0 };
  var shade = new Float32Array(slices.length).fill(-1);

  function fontMetrics() {
    // cap height and baseline (in a line-height: 1 box) as fractions of the size
    var cap = 0.72, base = 0.86;
    try {
      var c = document.createElement("canvas").getContext("2d");
      var fam = getComputedStyle(l1).fontFamily;
      c.font = "400 100px " + fam;
      var m = c.measureText("APRILWRAY");
      if (m.actualBoundingBoxAscent) cap = m.actualBoundingBoxAscent / 100;
      if (m.fontBoundingBoxAscent && m.fontBoundingBoxDescent) {
        var fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
        base = ((100 - (fa + fd)) / 2 + fa) / 100;
      }
    } catch (e) {}
    return { cap: cap, base: base };
  }

  function layout() {
    var W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    L.W = W; L.H = H;
    var mobile = W < 720;
    var header = document.querySelector(".site-header");
    var navH = header ? header.offsetHeight : 0;
    L.navH = navH;
    var g = mobile ? 16 : Math.max(20, Math.min(56, W * 0.035));
    L.g = g;

    // helix geometry
    var U = Math.max(Math.min(W, H * 1.6), H * 0.62);
    L.cw = U * (mobile ? 0.46 : 0.4);
    L.ch = L.cw / 1.5;
    L.dTheta = (Math.PI * 2) / HELIX.perTurn;
    L.R = L.cw / L.dTheta;
    L.pitch = L.ch * HELIX.pitch;
    L.persp = U * 1.05;
    view.style.perspective = px(L.persp);
    var sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
    var dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
    var skew = (Math.atan2(dy, sw) * 180) / Math.PI;
    for (var k = 0; k < slices.length; k++) {
      var back = k % 2;
      var i = Math.floor(k / (2 * S));
      var j = Math.floor(k / 2) % S;
      var a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
      var y = -(L.pitch * a) / (Math.PI * 2);
      var el = slices[k];
      el.style.width = px(sw + 2);
      el.style.height = px(L.ch);
      el.style.backgroundSize = px(sw * S) + " " + px(L.ch);
      el.style.backgroundPosition = px(1 - (back ? S - 1 - j : j) * sw) + " 0px";
      el.style.transform =
        "rotateY(" + ((a * 180) / Math.PI).toFixed(3) + "deg) translate3d(" + px(-sw / 2 - 1) + "," +
        px(y - L.ch / 2 + dy / 2) + "," + px(L.R) + ") skewY(" + (-skew).toFixed(3) + "deg)" +
        (back ? " translateX(" + px(sw + 2) + ") rotateY(180deg)" : "");
    }

    // headline, card layout: WRAY starts under the P (offset = width of the A)
    L.zHead = -L.R * 0.45;
    var s = L.persp / (L.persp - L.zHead);
    l1.style.fontSize = "100px";
    l2.style.fontSize = "100px";
    var w1 = l1.offsetWidth / 100, w2 = l2.offsetWidth / 100;
    var fm = fontMetrics();
    var cap = fm.cap, base = fm.base;
    var o2 = lead ? lead.offsetWidth / 100 : 0.7;
    var lg = cap * 0.1;
    var bw = Math.max(w1, o2 + w2);
    var bh = cap * 2 + lg;
    var availH = H - navH;
    var f = Math.min((mobile ? 0.92 : 0.82) * W / bw, (mobile ? 0.34 : 0.5) * availH / bh);
    var capH = cap * f;
    var left = -(bw * f) / 2;
    // centre the name block in the space under the header, nudged up a touch
    var topY = navH / 2 + availH * -0.04 - (bh * f) / 2;
    function place(el, x, capTop) {
      el.style.fontSize = px(f / s);
      el.dataset.x = String(x / s);
      el.dataset.y = String((capTop - base * f + capH) / s);
    }
    place(l1, left, topY);
    place(l2, left + o2 * f, topY + capH + lg * f);
    L.blockL = W / 2 + left;
    L.blockW = bw * f;
    var blockTop = H / 2 + topY;
    var blockBottom = blockTop + bh * f;
    if (kicker) {
      kicker.style.left = px(L.blockL);
      kicker.style.top = px(blockTop - kicker.offsetHeight - Math.max(14, f * 0.16));
    }
    if (foot) {
      foot.style.left = px(L.blockL);
      foot.style.width = px(L.blockW);
      foot.style.top = px(blockBottom + Math.max(18, f * 0.22));
    }

    // project grid: captions are measured, so long names that wrap never overlap the next row
    var cols = mobile ? 2 : (cards.length > 6 ? 4 : 3);
    var gx = mobile ? 12 : Math.round(g * 0.6);
    var gy = mobile ? 14 : Math.round(g * 0.6);
    var headH = gridHead ? gridHead.offsetHeight + (mobile ? 12 : 18) : 0;
    L.cols = cols;
    var rows = Math.ceil(cards.length / cols);
    var maxW = Math.min(W - 2 * g, 1440);
    var room = H - navH - 2 * g;
    function sizeCards() {
      cards.forEach(function (c) {
        var img = c.querySelector(".hx-card-img");
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        c.style.width = px(L.tw);
      });
    }
    function capHeights() {
      var hs = [];
      for (var r = 0; r < rows; r++) hs.push(0);
      cards.forEach(function (c, i) {
        var cap = c.querySelector(".hx-cap");
        var r = Math.floor(i / cols);
        hs[r] = Math.max(hs[r], cap.offsetHeight + 4);
      });
      return hs;
    }
    function sum(a) { return a.reduce(function (t, v) { return t + v; }, 0); }
    L.tw = (maxW - (cols - 1) * gx) / cols;
    L.th = L.tw / 1.5;
    // shrink a little to fit one screen, but never below this; a taller grid scrolls up instead
    var minTw = L.tw * (mobile ? 0.86 : 0.72);
    var caps = [];
    for (var pass = 0; pass < 3; pass++) {
      sizeCards();
      caps = capHeights();
      L.gridH = headH + rows * L.th + sum(caps) + (rows - 1) * gy;
      if (L.gridH <= room + 1 || L.tw <= minTw + 0.5) break;
      var k2 = (room - headH - (rows - 1) * gy - sum(caps)) / (rows * L.th);
      L.tw = Math.max(minTw, L.tw * k2); L.th = L.tw / 1.5;
    }
    L.gx0 = (W - (cols * L.tw + (cols - 1) * gx)) / 2;
    L.top = navH + g;
    L.headH = headH;
    var rowY = [headH];
    for (var r2 = 1; r2 < rows; r2++) rowY.push(rowY[r2 - 1] + L.th + caps[r2 - 1] + gy);
    L.slot = cards.map(function (_, i) {
      return { x: L.gx0 + (i % cols) * (L.tw + gx), y: rowY[Math.floor(i / cols)] };
    });
    if (gridHead) {
      gridHead.style.left = px(L.gx0);
      gridHead.style.width = px(cols * L.tw + (cols - 1) * gx);
    }
    draw(true);
  }

  var cur = 0, goal = 0;

  function draw(force) {
    var p = cur, W = L.W, H = L.H;
    if (!W) return;
    var calm = reduced;

    // headline + chrome
    var t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
    var gone = t >= 1;
    var out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1;
    var shift = W * 0.95;
    var z = L.zHead;
    var s = L.persp / (L.persp - z);
    function setHead(el, dx) {
      el.style.transform = "translate3d(" + px(Number(el.dataset.x) + dx / s) + "," + px(Number(el.dataset.y)) + "," + px(z) + ")";
      el.style.opacity = calm ? String(out) : gone ? "0" : "1";
    }
    setHead(l1, calm ? 0 : t * shift);
    setHead(l2, calm ? 0 : -t * shift);
    var cT = calm ? 1 - out : seg(p, PHASE.chrome[0], PHASE.chrome[1]);
    if (kicker) { kicker.style.opacity = String(1 - cT); kicker.style.transform = "translateX(" + px(cT * 30) + ")"; }
    if (foot) { foot.style.opacity = String(1 - cT); foot.style.transform = "translateY(" + px(cT * 30) + ")"; }
    if (hint) hint.style.opacity = String(1 - cT);

    // helix
    var ht = seg(p, PHASE.helix[0], PHASE.helix[1]);
    if (calm || ht <= 0 || ht >= 1) {
      group.style.visibility = "hidden";
    } else {
      group.style.visibility = "visible";
      var riseT = easeSine(ht) * 0.35 + ht * 0.65;
      var phi = -0.85 * Math.PI + ht * 2.1 * Math.PI;
      var span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
      var reach = H / 2 + span / 2 + L.ch * 1.6;
      var rise = reach - riseT * 2 * reach;
      var screwY = -(L.pitch * phi) / (Math.PI * 2);
      var centre = -(span / 2) + screwY;
      group.style.transform = "translate3d(" + px(-W * 0.04) + "," + px(rise - centre) + "," + px(-L.R) + ") rotateZ(" + HELIX.tiltZ + "deg) rotateX(" + HELIX.tiltX + "deg)";
      screw.style.transform = "rotateY(" + ((phi * 180) / Math.PI).toFixed(3) + "deg) translateY(" + px(screwY) + ")";
      for (var k = 0; k < slices.length; k++) {
        var i = Math.floor(k / (2 * S));
        var j = Math.floor(k / 2) % S;
        var a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi;
        var c = k % 2 ? -Math.cos(a) : Math.cos(a);
        if (c < -0.05) continue;
        var b = 0.84 + 0.16 * Math.max(0, c);
        if (force || Math.abs(b - shade[k]) > 0.015) {
          shade[k] = b;
          slices[k].style.filter = "brightness(" + b.toFixed(3) + ")";
        }
      }
    }

    // grid
    var gs = easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));
    var avail = H - L.top - L.g;
    var landY = Math.max(L.top, H * 0.4 - L.headH);
    var endY = L.gridH <= avail ? L.top + (avail - L.gridH) / 2 : H - L.g - L.gridH;
    var baseY = landY + (endY - landY) * gs;
    if (gridHead) {
      var hT = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : seg(p, PHASE.grid[0] + 0.04, PHASE.grid[1] + 0.04);
      gridHead.style.opacity = String(hT);
      gridHead.style.transform = "translateY(" + px(baseY) + ")";
      gridHead.style.visibility = hT > 0 ? "visible" : "hidden";
    }
    for (var ci = 0; ci < cards.length; ci++) {
      var el = cards[ci], slot = L.slot[ci];
      var a0 = PHASE.grid[0] + ci * PHASE.gridStagger;
      var ct = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : easeOut(seg(p, a0, a0 + (PHASE.grid[1] - PHASE.grid[0])));
      if (ct <= 0) { el.style.opacity = "0"; el.style.visibility = "hidden"; continue; }
      el.style.visibility = "visible";
      el.style.pointerEvents = ct > 0.97 ? "auto" : "none";
      var img = el.querySelector(".hx-card-img");
      var capEl = el.querySelector(".hx-cap");
      if (calm) {
        el.style.opacity = String(ct);
        el.style.transform = "translate(" + px(slot.x) + "," + px(baseY + slot.y) + ")";
        img.style.width = px(L.tw); img.style.height = px(L.th);
        capEl.style.opacity = "1";
        continue;
      }
      var kk = 1 - ct;
      var grow = 1 + 0.4 * kk;
      var w = L.tw * grow, h = L.th * grow;
      var row = Math.floor(ci / L.cols), col = ci % L.cols;
      var sx = slot.x - (w - L.tw) / 2, sy = baseY + slot.y;
      var fromX = sx, fromY = sy;
      if (row > 0) fromY = H + h * 0.1;
      else if (col === 0) fromX = -w * 1.05;
      else if (col === L.cols - 1) fromX = W + w * 0.05;
      else fromY = -h * 1.05;
      img.style.width = px(w); img.style.height = px(h);
      el.style.width = px(w);
      el.style.opacity = String(Math.min(1, ct * 3));
      img.style.filter = kk > 0.01 ? "blur(" + (kk * 7).toFixed(2) + "px)" : "";
      el.style.transform = "translate(" + px(sx + (fromX - sx) * kk) + "," + px(sy + (fromY - sy) * kk) + ") perspective(" + px(L.persp) + ") rotateX(" + (kk * 16).toFixed(2) + "deg)";
      capEl.style.opacity = String(seg(ct, 0.8, 1));
    }
  }

  function target() {
    var r = root.getBoundingClientRect();
    var run = r.height - stage.offsetHeight;
    return run > 0 ? clamp01(-r.top / run) : 0;
  }

  var raf = 0, last = 0, visible = true;
  function tick(now) {
    var dt = Math.min(64, now - last);
    last = now;
    goal = target();
    if (reduced) cur = goal;
    else {
      cur += (goal - cur) * (1 - Math.exp(-dt / 110));
      if (Math.abs(goal - cur) < 0.00005) cur = goal;
    }
    draw(false);
    raf = visible ? requestAnimationFrame(tick) : 0;
  }

  function start() {
    layout();
    cur = goal = target();
    draw(true);
    root.setAttribute("data-ready", "true");
    var io = new IntersectionObserver(function (es) {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    io.observe(root);
    var ro = new ResizeObserver(function () { layout(); });
    ro.observe(stage);
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // Lay out once the face is in (or after 2.5 s), so the name is measured once.
  var started = false;
  function go() { if (!started) { started = true; start(); } }
  window.setTimeout(go, 2500);
  if (document.fonts && document.fonts.load) {
    document.fonts.load("400 100px \"Archivo Black\"").catch(function () {}).then(go);
  } else go();
})();
