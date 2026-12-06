(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* phone: WhatsApp bar after the first screen */
  const dock = document.querySelector(".dock");
  if (dock) {
    const t = () => dock.classList.toggle("is-on", scrollY > 500);
    addEventListener("scroll", t, { passive: true }); t();
  }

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

})();
