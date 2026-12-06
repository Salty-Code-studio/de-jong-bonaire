const WA = "5997011136";

/* pattern stage: the chosen pattern is laid stone by stone, like the hero */
function patternStage(cv) {
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TONES = {
    keper: [[160, 88, 78], [146, 76, 66], [172, 100, 84], [90, 90, 96], [74, 74, 80], [134, 68, 60]],
    waaier: [[170, 84, 70], [200, 160, 80], [150, 152, 154], [184, 100, 84], [214, 176, 96], [120, 124, 130]],
    zeshoek: [[168, 168, 164], [150, 152, 150], [182, 180, 174], [140, 142, 142]],
    kassei: [[70, 70, 76], [58, 58, 64], [84, 84, 90], [64, 66, 72], [96, 96, 102]]
  };
  let kind = "keper", W = 0, H = 0, dpr = 1, stones = [], raf = 0, t0 = 0, seen = false;
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  function build() {
    const r = rng(kind.length * 311 + 7), T = TONES[kind], pk = () => T[Math.floor(r() * T.length)], s = [];
    const u = Math.max(14, W / 34);
    if (kind === "keper") {
      for (let y = -2; y < H / u + 2; y++) for (let x = -2; x < W / u + 2; x++) {
        const d = (((x - y) % 4) + 4) % 4;
        if (d === 0) s.push({ p: rect(x * u, y * u, 2 * u, u), t: pk() });
        else if (d === 3) s.push({ p: rect(x * u, y * u, u, 2 * u), t: pk() });
      }
    } else if (kind === "kassei") {
      const c = u * 0.95;
      for (let y = 0; y * c < H + c; y++) { let x = -r() * c; while (x < W) { const w = c * (0.7 + r() * 0.55); s.push({ p: rect(x, y * c, w, c), t: pk() }); x += w; } }
    } else if (kind === "zeshoek") {
      const R = u * 1.25, w = Math.sqrt(3) * R;
      for (let row = -1; row * R * 1.5 < H + R; row++) for (let col = -1; col * w < W + w; col++) {
        const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * R * 1.5, p = [];
        for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
        s.push({ p, t: pk() });
      }
    } else { // waaier: rings of stones around fan centres
      const R = u * 3.2, step = u * 0.62;
      for (let row = -1; row * R * 0.5 < H + R; row++) for (let col = -1; col * 2 * R < W + 2 * R; col++) {
        const cx = col * 2 * R + (row % 2 ? R : 0), cy = row * R * 0.5, base = pk(), alt = pk();
        for (let r0 = 0; r0 < R - 1; r0 += step) {
          const n = Math.max(2, Math.round(Math.PI * (r0 + step / 2) / (step * 1.5)));
          for (let k = 0; k < n; k++) {
            const a0 = Math.PI + Math.PI * k / n, a1 = Math.PI + Math.PI * (k + 1) / n, q = (k + Math.round(r0 / step)) % 2 ? base : alt;
            const p = [[a0, r0], [a1, r0], [a1, r0 + step], [a0, r0 + step]].map(([a, rr]) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
            s.push({ p, t: q });
          }
        }
      }
    }
    // lay order: from the left, a little noise, like a crew working across
    s.forEach((b) => { b.k = b.p[0][0] + b.p[0][1] * 0.3 + r() * u * 2; });
    if (kind !== "waaier") s.sort((a, b) => a.k - b.k);
    stones = s; stones.u = u;
  }

  function draw(p) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#d9cba6"; ctx.fillRect(0, 0, W, H);
    const n = stones.length, u = stones.u;
    for (let i = 0; i < n; i++) {
      const q = Math.min(1, Math.max(0, p * (n + 60) - i) / 60);
      if (q <= 0) break;
      const b = stones[i], lift = (1 - q) * u * 0.9, c = b.t, k = 0.95 + ((i * 37) % 11) / 100;
      ctx.globalAlpha = Math.min(1, q * 1.6);
      ctx.beginPath();
      b.p.forEach((pt, j) => { j ? ctx.lineTo(pt[0], pt[1] - lift) : ctx.moveTo(pt[0], pt[1] - lift); });
      ctx.closePath();
      ctx.fillStyle = "rgb(" + Math.round(c[0] * k) + "," + Math.round(c[1] * k) + "," + Math.round(c[2] * k) + ")";
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, u * 0.07); ctx.strokeStyle = "#d9cba6"; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function size() {
    W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    build();
  }
  function lay(next) {
    if (next) kind = next;
    cancelAnimationFrame(raf); build();
    if (reduce) { draw(1); return; }
    t0 = 0;
    const tick = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min(1, (ts - t0) / 1400);
      draw(1 - Math.pow(1 - p, 2));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  size();
  if (reduce) draw(1);
  else {
    draw(0);
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); seen = true; lay(); } }, { threshold: 0.4 }).observe(cv);
  }
  addEventListener("resize", () => { size(); draw(1); });
  return { lay: (k) => { if (reduce || seen) lay(k); else kind = k; } };
}
const stageCv = document.getElementById("pat-canvas");
const stage = stageCv ? patternStage(stageCv) : null;

/* pattern picker to WhatsApp */
const pats = document.querySelectorAll("#pat-row button");
const pick = document.getElementById("pick");
pats.forEach((b) => b.addEventListener("click", () => {
  pats.forEach((p) => p.setAttribute("aria-pressed", p === b));
  pick.textContent = b.dataset.name;
  if (stage) stage.lay(b.dataset.pat);
}));
const order = document.getElementById("order");
if (order) order.addEventListener("submit", (e) => {
  e.preventDefault();
  const m2 = parseFloat(String(document.getElementById("m2").value).replace(",", "."));
  const lang = document.documentElement.lang;
  const msg = lang === "en"
    ? `Bon dia De Jong B.V., I am interested in ${pick.textContent}${m2 > 0 ? `, for about ${m2} m²` : ""}. Could you send me a price?`
    : lang === "pap"
    ? `Bon dia De Jong B.V., mi ta interesá den ${pick.textContent}${m2 > 0 ? `, pa mas o ménos ${m2} m²` : ""}. Boso por manda mi un preis?`
    : `Bon dia De Jong B.V., ik heb interesse in ${pick.textContent}${m2 > 0 ? `, voor ongeveer ${m2} m²` : ""}. Kunt u mij een prijs sturen?`;
  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
});

/* phone: WhatsApp bar once the hero button is out of view */
const dock = document.querySelector(".dock");
const heroBtn = document.querySelector(".hero-side .btn");
if (dock && heroBtn) new IntersectionObserver(([e]) => dock.classList.toggle("is-on", !e.isIntersecting)).observe(heroBtn);
