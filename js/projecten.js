(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* phone: WhatsApp bar after the first screen */
  const dock = document.querySelector(".dock");
  if (dock) {
    const t = () => dock.classList.toggle("is-on", scrollY > 500);
    addEventListener("scroll", t, { passive: true }); t();
  }

  /* ---------- lightbox ---------- */
  let lb, lbImg, lbCap, items = [], idx = 0, opener = null;
  const build = () => {
    lb = document.createElement("div");
    lb.className = "lb"; lb.hidden = true;
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Foto's");
    lb.innerHTML = '<button type="button" class="lb-close">Sluiten</button>' +
      '<button type="button" class="lb-prev" aria-label="Vorige foto">←</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="lb-next" aria-label="Volgende foto">→</button>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector("img");
    lbCap = lb.querySelector("figcaption");
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", () => go(-1));
    lb.querySelector(".lb-next").addEventListener("click", () => go(1));
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    let x0 = null;
    lb.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    lb.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });
    lb.addEventListener("pointercancel", () => { x0 = null; });
  };
  const show = () => {
    const it = items[idx];
    lbImg.src = it.src; lbImg.alt = it.alt; lbCap.textContent = it.alt;
    [items[(idx + 1) % items.length], items[(idx - 1 + items.length) % items.length]].forEach((n) => { const i = new Image(); i.src = n.src; });
  };
  const go = (d) => { if (items.length < 2) return; idx = (idx + d + items.length) % items.length; show(); };
  const open = (list, i, from) => {
    if (!lb) build();
    items = list; idx = i; opener = from;
    lb.classList.toggle("single", items.length < 2);
    show(); lb.hidden = false; document.body.classList.add("lb-open");
    lb.querySelector(".lb-close").focus();
  };
  function close() {
    lb.hidden = true; document.body.classList.remove("lb-open");
    if (opener) opener.focus();
  }
  addEventListener("keydown", (e) => {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Tab") {
      const f = [...lb.querySelectorAll("button")].filter((b) => getComputedStyle(b).visibility !== "hidden");
      const a = document.activeElement, first = f[0], last = f[f.length - 1];
      if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
  });

  document.querySelectorAll("[data-gallery]").forEach((g) => {
    const btns = [...g.querySelectorAll("[data-lb-item]")];
    const list = btns.map((b) => { const im = b.querySelector("img"); return { src: im.currentSrc || im.src, alt: im.alt }; });
    btns.forEach((b, i) => b.addEventListener("click", () => open(list, i, b)));
  });
  document.querySelectorAll("[data-lb-set]").forEach((b) => {
    const list = JSON.parse(b.dataset.lbSet);
    b.addEventListener("click", () => open(list, 0, b));
  });

  /* ---------- filter ---------- */
  const fbtns = document.querySelectorAll(".filter button");
  const rows = document.querySelectorAll(".row");
  const live = document.getElementById("filter-live");
  fbtns.forEach((b) => b.addEventListener("click", () => {
    fbtns.forEach((x) => x.setAttribute("aria-pressed", x === b));
    const k = b.dataset.f;
    rows.forEach((r) => { r.hidden = !(k === "alle" || r.dataset.type.split(" ").includes(k)); });
    if (live) live.textContent = k === "alle" ? "Alle projecten" : "Projecten: " + b.textContent;
  }));

  /* ---------- story: van schip tot straat ---------- */
  const story = document.querySelector(".story");
  if (story && !reduce) {
    const imgs = [...story.querySelectorAll(".story-stage > img")];
    const steps = [...story.querySelectorAll(".step")];
    const labels = [...story.querySelectorAll(".story-bar li")];
    const set = (i) => {
      imgs.forEach((m, k) => m.classList.toggle("is-on", k === i));
      labels.forEach((l, k) => { l.classList.toggle("is-cur", k === i); l.firstElementChild.setAttribute("aria-current", k === i); });
    };
    set(0);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
    labels.forEach((l, k) => l.firstElementChild.addEventListener("click", () => {
      const top = steps[k].getBoundingClientRect().top + scrollY + 2;
      scrollTo({ top, behavior: "smooth" });
    }));
    const line = () => {
      const r = story.getBoundingClientRect(), max = story.offsetHeight - innerHeight;
      story.style.setProperty("--sp", Math.max(0, Math.min(1, -r.top / Math.max(1, max))).toFixed(3));
    };
    addEventListener("scroll", line, { passive: true }); line();
  }

  /* ---------- zoom into the pattern ---------- */
  const zoom = document.querySelector(".zoom");
  if (zoom && !reduce) {
    const a = zoom.querySelector(".zoom-a"), b = zoom.querySelector(".zoom-b");
    const ease = (t) => t * t * (3 - 2 * t);
    let raf = 0;
    const frame = () => {
      raf = 0;
      const r = zoom.getBoundingClientRect(), max = zoom.offsetHeight - innerHeight;
      const p = Math.max(0, Math.min(1, (-r.top + 76) / Math.max(1, max)));
      const z = ease(Math.min(1, p / 0.7));
      a.style.transform = `scale(${(1 + z * 1.7).toFixed(3)})`;
      const f = ease(Math.max(0, Math.min(1, (p - 0.55) / 0.2)));
      a.style.opacity = (1 - f).toFixed(3);
      b.style.opacity = f.toFixed(3);
      b.style.transform = `scale(${(1.12 - 0.12 * ease(Math.max(0, Math.min(1, (p - 0.5) / 0.5)))).toFixed(3)})`;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); frame();
  }
})();
