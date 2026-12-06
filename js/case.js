/* Project case pages: before/after slider + a small canvas that lays the job's pattern. */
(function () {
  "use strict";

  /* before / after */
  document.querySelectorAll(".ba").forEach(function (ba) {
    var input = ba.querySelector("input");
    if (!input) return;
    var set = function () { ba.style.setProperty("--x", input.value + "%"); };
    input.addEventListener("input", set);
    set();
  });

  /* pattern laying canvas: <canvas class="lay-mini" data-pattern="zebra|keper|kassei|halfsteens"> */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = {
    red: [[160, 88, 78], [146, 76, 66], [172, 100, 84], [134, 68, 60], [120, 62, 56]],
    mix: [[160, 88, 78], [146, 76, 66], [172, 100, 84], [90, 90, 96], [74, 74, 80], [134, 68, 60]],
    dark: [[70, 70, 76], [58, 58, 64], [84, 84, 90], [64, 66, 72], [96, 96, 102]],
    white: [[236, 234, 226], [226, 224, 216], [244, 242, 236]],
    grey: [[168, 168, 164], [150, 152, 150], [182, 180, 174], [140, 142, 142]]
  };
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(list, r) { return list[Math.floor(r() * list.length)]; }

  // every stone: x, y, w, h in grid units, tone
  function build(kind, cols, rows, r, tone) {
    var KT = T[tone] || T.mix;
    var s = [], x, y, d;
    if (kind === "keper") {
      for (y = -2; y < rows + 2; y++) for (x = -2; x < cols + 2; x++) {
        d = ((x - y) % 4 + 4) % 4;
        if (d === 0) s.push({ x: x, y: y, w: 2, h: 1, t: pick(KT, r) });
        else if (d === 3) s.push({ x: x, y: y, w: 1, h: 2, t: pick(KT, r) });
      }
    } else if (kind === "zebra") {
      var band = 4;
      for (y = 0; y < rows; y++) for (x = (y % 2 ? -1 : 0); x < cols; x += 2) {
        var road = y < 2 || y >= rows - 2;
        var white = Math.floor((x + 1) / band) % 2 === 0;
        s.push({ x: x, y: y, w: 2, h: 1, t: pick(road ? T.red : white ? T.white : T.dark, r) });
      }
    } else if (kind === "kassei") {
      for (y = 0; y < rows; y++) { x = -(r() * 0.6); while (x < cols) { var w = 0.8 + r() * 0.5; s.push({ x: x, y: y, w: w, h: 1, t: pick(T.dark, r) }); x += w; } }
    } else {
      for (y = 0; y < rows; y++) for (x = (y % 2 ? -1 : 0); x < cols; x += 2) s.push({ x: x, y: y, w: 2, h: 1, t: pick(T.grey, r) });
    }
    // lay order: from the left edge, row by row, with a little noise, like a crew working across
    s.forEach(function (b) { b.k = b.x + b.y * 0.35 + r() * 1.5; });
    s.sort(function (a, b) { return a.k - b.k; });
    return s;
  }

  function setup(cv) {
    var kind = cv.dataset.pattern || "halfsteens";
    var ctx = cv.getContext("2d"), r = rng(kind.length * 977 + 13);
    var dpr = Math.min(2, window.devicePixelRatio || 1), W, H, u, stones, t0 = 0, raf = 0, done = false;
    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      u = kind === "kassei" ? Math.max(18, W / 26) : Math.max(14, W / 30);
      r = rng(kind.length * 977 + 13);
      stones = build(kind, Math.ceil(W / u) + 1, Math.ceil(H / u) + 1, r, cv.dataset.tone);
    }
    function draw(p) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#d9cba6"; ctx.fillRect(0, 0, W, H);
      var n = stones.length, gap = Math.max(1.5, u * 0.07);
      for (var i = 0; i < n; i++) {
        var q = Math.min(1, Math.max(0, p * (n + 40) - i) / 40);
        if (q <= 0) break;
        var b = stones[i], lift = (1 - q) * u * 0.9, a = Math.min(1, q * 1.6);
        var px = b.x * u + gap / 2, py = b.y * u + gap / 2 - lift, pw = b.w * u - gap, ph = b.h * u - gap;
        if (q < 1) { ctx.fillStyle = "rgba(40,30,20," + (0.18 * q) + ")"; ctx.fillRect(px + 2, py + lift + 3, pw, ph); }
        var k = 0.95 + ((i * 37) % 11) / 100, c = b.t;
        ctx.globalAlpha = a;
        ctx.fillStyle = "rgb(" + Math.round(c[0] * k) + "," + Math.round(c[1] * k) + "," + Math.round(c[2] * k) + ")";
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fillRect(px, py, pw, Math.max(1, ph * 0.12));
        ctx.globalAlpha = 1;
      }
    }
    function tick(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / 3200);
      draw(1 - Math.pow(1 - p, 2));
      if (p < 1) raf = requestAnimationFrame(tick); else done = true;
    }
    size();
    if (reduce) { draw(1); done = true; }
    else {
      draw(0);
      new IntersectionObserver(function (es, io) {
        if (es[0].isIntersecting) { io.disconnect(); raf = requestAnimationFrame(tick); }
      }, { threshold: 0.35 }).observe(cv);
    }
    window.addEventListener("resize", function () { size(); if (done) draw(1); });
  }
  document.querySelectorAll("canvas.lay-mini").forEach(setup);
})();
