/* Scroll-driven klinker laying hero. Canvas 2D, seeded, scrubbed by scroll.
   Debug: ?p=0.5 forces progress (0..1). */
(function () {
  "use strict";
  var sec = document.getElementById("lay");
  if (!sec) return;
  var stage = sec.querySelector(".lay-stage");
  var cv = sec.querySelector(".lay-canvas");
  var ctx = cv.getContext("2d");
  var forced = parseFloat(new URLSearchParams(location.search).get("p"));
  var hasForced = !isNaN(forced);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // brick tones sampled from the Courtyard + Cordia jobs: red-brown and antraciet
  var TONES = [
    [160, 88, 78], [146, 76, 66], [172, 100, 84], [134, 68, 60], [158, 92, 82],
    [120, 62, 56], [180, 108, 90], [90, 90, 96], [74, 74, 80], [104, 102, 108]
  ];
  var TONE_W = [3, 3, 2, 2, 2, 1, 1, 2, 2, 1.5]; // red-heavy with antraciet mix
  var SAND_DAMP = "#cdbd96", SAND_DRY = "#e3d6b4";

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(i, j) { return (Math.imul(i + 4001, 73856093) ^ Math.imul(j + 7919, 19349663)) >>> 0; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }
  function backOut(x, c) { var c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function mk(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function rgb(t, k) { return "rgb(" + Math.round(clamp(t[0] * k, 0, 255)) + "," + Math.round(clamp(t[1] * k, 0, 255)) + "," + Math.round(clamp(t[2] * k, 0, 255)) + ")"; }

  var W = 0, H = 0, dpr = 1, u = 32, gap = 2;
  var bricks = [], sprites = [], shadowSprite = {}, bedDamp, bedDry, kerb = [];
  var maxKey = 1, cur = 0, target = 0, visible = true, rafId = 0;

  function pickTone(r) {
    var tot = 0, i;
    for (i = 0; i < TONE_W.length; i++) tot += TONE_W[i];
    var x = r() * tot;
    for (i = 0; i < TONE_W.length; i++) { x -= TONE_W[i]; if (x <= 0) return i; }
    return 0;
  }

  // one brick sprite, horizontal (2u x u) or vertical
  function makeSprite(tone, vert, seed) {
    var r = rng(seed);
    var bw = vert ? u - gap : 2 * u - gap, bh = vert ? 2 * u - gap : u - gap;
    var c = mk(bw * dpr, bh * dpr), g = c.getContext("2d");
    g.scale(dpr, dpr);
    var base = TONES[tone], k = 0.94 + r() * 0.12, rad = 1.6;
    g.beginPath();
    g.moveTo(rad, 0); g.arcTo(bw, 0, bw, bh, rad); g.arcTo(bw, bh, 0, bh, rad); g.arcTo(0, bh, 0, 0, rad); g.arcTo(0, 0, bw, 0, rad); g.closePath();
    g.save(); g.clip();
    var gr = g.createLinearGradient(0, 0, bw * 0.4, bh);
    gr.addColorStop(0, rgb(base, k * 1.07)); gr.addColorStop(1, rgb(base, k * 0.93));
    g.fillStyle = gr; g.fillRect(0, 0, bw, bh);
    // mottling
    for (var m = 0; m < 3; m++) {
      var mx = r() * bw, my = r() * bh, mr = (0.25 + r() * 0.5) * Math.max(bw, bh) * 0.5;
      var rg = g.createRadialGradient(mx, my, 0, mx, my, mr);
      var dk = r() < 0.5;
      rg.addColorStop(0, dk ? "rgba(0,0,0,.10)" : "rgba(255,235,220,.09)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg; g.fillRect(0, 0, bw, bh);
    }
    // grit
    var n = Math.round(bw * bh / 14);
    for (var i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,0,0," + (0.05 + r() * 0.1) + ")" : "rgba(255,240,230," + (0.05 + r() * 0.1) + ")";
      g.fillRect(r() * bw, r() * bh, 0.8, 0.8);
    }
    g.restore();
    // chamfer: light top-left, dark bottom-right, dark outline
    g.lineWidth = 1;
    g.strokeStyle = "rgba(255,245,235,.34)";
    g.beginPath(); g.moveTo(0.6, bh - 1.4); g.lineTo(0.6, 0.9); g.lineTo(bw - 1.4, 0.9); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.30)";
    g.beginPath(); g.moveTo(bw - 0.6, 1.4); g.lineTo(bw - 0.6, bh - 0.6); g.lineTo(1.4, bh - 0.6); g.stroke();
    g.strokeStyle = "rgba(30,15,10,.35)"; g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(rad, 0.4); g.arcTo(bw - 0.4, 0.4, bw - 0.4, bh - 0.4, rad); g.arcTo(bw - 0.4, bh - 0.4, 0.4, bh - 0.4, rad); g.arcTo(0.4, bh - 0.4, 0.4, 0.4, rad); g.arcTo(0.4, 0.4, bw - 0.4, 0.4, rad); g.closePath(); g.stroke();
    return c;
  }
  function makeShadow(vert) {
    var bw = vert ? u : 2 * u, bh = vert ? 2 * u : u, pad = 10;
    var c = mk((bw + pad * 2) * dpr, (bh + pad * 2) * dpr), g = c.getContext("2d");
    g.scale(dpr, dpr); g.filter = "blur(" + Math.round(u * 0.18) + "px)";
    g.fillStyle = "rgba(40,25,10,.75)"; g.fillRect(pad + 3, pad + 3, bw - 6, bh - 6);
    return { c: c, pad: pad };
  }
  function makeBed(color, seed) {
    var c = mk(W * dpr, H * dpr), g = c.getContext("2d"), r = rng(seed);
    g.scale(dpr, dpr);
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    var n = Math.round(W * H / 5);
    for (var i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(90,70,40," + (0.05 + r() * 0.12) + ")" : "rgba(255,250,235," + (0.08 + r() * 0.15) + ")";
      g.fillRect(r() * W, r() * H, 1 + r() * 0.8, 1 + r() * 0.8);
    }
    // faint screed rake marks
    g.globalAlpha = 0.05; g.strokeStyle = "#6b5530"; g.lineWidth = 1;
    for (var y = 6; y < H; y += 9 + r() * 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (r() - 0.5) * 3); g.stroke(); }
    return c;
  }

  function build() {
    var rect = stage.getBoundingClientRect();
    W = Math.round(rect.width); H = Math.round(rect.height);
    if (W < 10 || H < 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    u = W < 700 ? 19 : W < 1100 ? 26 : 32;
    gap = W < 700 ? 1.6 : 2;
    var vNames = 10;
    sprites = [];
    for (var v = 0; v < 2; v++) { sprites[v] = []; for (var t = 0; t < TONES.length; t++) { sprites[v][t] = []; for (var s = 0; s < 2; s++) sprites[v][t][s] = makeSprite(t, v === 1, 1000 + t * 17 + s * 131 + v * 7); } }
    shadowSprite = [makeShadow(false), makeShadow(true)];
    bedDamp = makeBed(SAND_DAMP, 11); bedDry = makeBed(SAND_DRY, 12);

    // herringbone (keperverband, 90 deg): diagonal d=(i-j) mod 4: 0,1 horizontal; 2,3 vertical
    var cols = Math.ceil(W / u) + 4, rows = Math.ceil(H / u) + 4, list = [];
    for (var j = -3; j < rows; j++) for (var i = -3; i < cols; i++) {
      var d = (((i - j) % 4) + 4) % 4;
      if (d !== 0 && d !== 3) continue;
      var vert = d === 3, r = rng(hash(i, j));
      var key = i + 0.28 * j + r() * 1.6;
      list.push({ i: i, j: j, x: i * u, y: j * u, vert: vert ? 1 : 0, key: key, tone: pickTone(r), s: r() < 0.5 ? 0 : 1,
        rot: (r() - 0.5) * 0.02, ox: (r() - 0.5) * 1.1, oy: (r() - 0.5) * 1.1, ph: r() });
    }
    var mn = Infinity, mx = -Infinity;
    list = list.filter(function (b) { return b.x > -2 * u && b.y > -2 * u && b.x < W + u && b.y < H + u; });
    list.forEach(function (b) { mn = Math.min(mn, b.key); mx = Math.max(mx, b.key); });
    list.forEach(function (b) { b.k = (b.key - mn) / (mx - mn); });
    list.sort(function (a, b) { return a.k - b.k; });
    bricks = list; maxKey = mx - mn; this_mn = mn;

    // opsluitband: frame of concrete kerb segments around the paved area
    kerb = []; var kw = Math.round(u * 0.8), kl = u * 3, q = 0;
    var x, y;
    for (x = 0; x < W; x += kl) kerb.push({ x: x, y: H - kw, w: Math.min(kl, W - x), h: kw, side: "b" });
    for (y = H - kw; y > 0; y -= kl) { kerb.push({ x: 0, y: Math.max(0, y - kl), w: kw, h: Math.min(kl, y), side: "l" }); kerb.push({ x: W - kw, y: Math.max(0, y - kl), w: kw, h: Math.min(kl, y), side: "r" }); }
    for (x = 0; x < W; x += kl) kerb.push({ x: x, y: 0, w: Math.min(kl, W - x), h: kw, side: "t" });
    kerb.forEach(function (s, n) {
      var r = rng(9000 + n);
      s.n = r();
      s.o = Math.min(1, (s.side === "b" || s.side === "t" ? s.x / W : 1 - (s.y + s.h) / H) * 0.9 + (s.side === "t" ? 0.1 : 0)) ;
    });
  }
  var this_mn = 0;

  var DROP = 0.07; // fraction of the laying range one brick spends in the air
  function draw(p) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bedDamp, 0, 0, W, H);
    var q = clamp((p - 0.03) / 0.74, 0, 1);       // laying
    var kp = clamp((p - 0.74) / 0.12, 0, 1);      // kerb
    var sw = clamp((p - 0.84) / 0.14, 0, 1);      // joint sand sweep
    var diag = H * 0.45;
    var sweepX = sw * (W + diag) - diag; // front of the sweep; x at y: sweepX + y*0.45

    // dry joint sand behind bricks, wiped in on a slant
    if (sw > 0) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sweepX, 0); ctx.lineTo(sweepX + diag, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
      ctx.drawImage(bedDry, 0, 0, W, H); ctx.restore();
    }

    var span = 1 - DROP, i, b;
    for (i = 0; i < bricks.length; i++) {
      b = bricks[i];
      var s0 = b.k * span / 1; // start in q-space
      var t = (q - s0) / DROP;
      if (t <= 0) break; // sorted by k, later ones not started yet
      var h = 0, a = 1, sc = 1;
      if (t < 1) {
        var e = backOut(ease2(t), 1.05);
        h = (1 - e) * u * 1.6;
        a = clamp(t * 4, 0, 1);
        sc = 1 + (1 - ease(t)) * 0.12;
        // shadow on the bed while airborne
        var sh = shadowSprite[b.vert], hh = clamp(1 - t, 0, 1);
        ctx.globalAlpha = (0.12 + 0.22 * ease(t)) * a;
        ctx.drawImage(sh.c, b.x - sh.pad + h * 0.18 + 1, b.y - sh.pad + h * 0.34 + 1, sh.c.width / dpr, sh.c.height / dpr);
      }
      var sp = sprites[b.vert][b.tone][b.s];
      var bw = sp.width / dpr, bh = sp.height / dpr;
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(b.x + u * (b.vert ? 0.5 : 1) + b.ox, b.y + u * (b.vert ? 1 : 0.5) + b.oy - h);
      ctx.rotate(b.rot + (t < 1 ? (b.ph - 0.5) * 0.12 * (1 - t) : 0));
      if (sc !== 1) ctx.scale(sc, sc);
      ctx.drawImage(sp, -bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // string line at the laying front
    if (q > 0 && q < 1) {
      var fk = q / span * maxKey + this_mn;               // key at the front
      var fxTop = (fk + 3.2) * u, fxBot = (fk + 3.2 - 0.28 * (H / u)) * u;
      ctx.strokeStyle = "rgba(244,196,48,.95)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fxTop, 0); ctx.lineTo(fxBot, H); ctx.stroke();
      ctx.fillStyle = "#6b5a3a";
      ctx.fillRect(fxTop - 3, 0, 6, 9); ctx.fillRect(fxBot - 3, H - 9, 6, 9);
    }

    // kerb segments (opsluitband)
    if (kp > 0) {
      for (i = 0; i < kerb.length; i++) {
        var s = kerb[i], tt = clamp((kp - s.o * 0.7) / 0.3, 0, 1);
        if (tt <= 0) continue;
        var dy = (1 - backOut(ease2(tt), 1.0)) * u * 1.2;
        ctx.globalAlpha = clamp(tt * 3, 0, 1);
        var vertical = s.side === "l" || s.side === "r";
        var kg = vertical ? ctx.createLinearGradient(s.x, 0, s.x + s.w, 0) : ctx.createLinearGradient(0, s.y, 0, s.y + s.h);
        kg.addColorStop(0, "#b9b6ae"); kg.addColorStop(1, "#8f8c85");
        ctx.fillStyle = kg; ctx.fillRect(s.x, s.y - dy, s.w - 1.5, s.h - 1.5);
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.strokeRect(s.x + 0.5, s.y - dy + 0.5, s.w - 2.5, s.h - 2.5);
        ctx.fillStyle = "rgba(0,0,0," + (0.04 + s.n * 0.08) + ")"; ctx.fillRect(s.x, s.y - dy, s.w - 1.5, s.h - 1.5);
      }
      ctx.globalAlpha = 1;
    }

    // swept dust on top of bricks, broom grains at the sweep front
    if (sw > 0) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sweepX, 0); ctx.lineTo(sweepX + diag, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
      ctx.fillStyle = "rgba(235,222,190,.07)"; ctx.fillRect(0, 0, W, H); ctx.restore();
      if (sw < 1) {
        var gr = rng(77), cnt = Math.round(H / 3);
        for (i = 0; i < cnt; i++) {
          var gy = gr() * H, gx = sweepX + gy * 0.45 - gr() * u * 2.2;
          ctx.fillStyle = "rgba(240,228,196," + (0.35 + gr() * 0.5) + ")";
          ctx.fillRect(gx, gy, 1.6, 1.6);
        }
      }
    }
    stage.style.setProperty("--card", clamp((p - 0.04) * 8, 0, 1).toFixed(3));
    var mk = clamp((p - 0.955) / 0.045, 0, 1);
    stage.style.setProperty("--mark", (1 - Math.pow(1 - mk, 3)).toFixed(3));
  }
  function ease2(x) { return 1 - Math.pow(1 - x, 2.2); }

  function progress() {
    if (hasForced) return clamp(forced, 0, 1);
    if (reduce) return 1;
    var r = sec.getBoundingClientRect();
    var hh = parseFloat(getComputedStyle(sec).getPropertyValue("--hh")) || 76;
    var run = sec.offsetHeight - stage.offsetHeight;
    return run > 0 ? 0.14 + 0.86 * clamp((hh - r.top) / (run * 0.86), 0, 1) : 1; // last stretch holds the finished street
  }

  function frame() {
    rafId = 0;
    cur += (target - cur) * 0.22;
    if (Math.abs(target - cur) < 0.0008) cur = target;
    draw(cur);
    if (cur !== target && visible) rafId = requestAnimationFrame(frame);
  }
  function kick() { if (!rafId && visible) rafId = requestAnimationFrame(frame); }
  function onScroll() { target = progress(); if (reduce || hasForced) cur = target; kick(); }

  build();
  target = progress(); cur = (reduce || hasForced) ? target : target;
  draw(cur);
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) onScroll(); }, { rootMargin: "100px" }).observe(sec);
  window.addEventListener("scroll", onScroll, { passive: true });
  var rt;
  new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { build(); target = progress(); cur = target; draw(cur); }, 120); }).observe(stage);
  document.fonts && document.fonts.ready && document.fonts.ready.then(onScroll);
})();
