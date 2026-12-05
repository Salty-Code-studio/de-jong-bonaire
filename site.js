const WA = "5997011136";

/* pattern picker to WhatsApp */
const pats = document.querySelectorAll("#pat-row button");
const pick = document.getElementById("pick");
pats.forEach((b) => b.addEventListener("click", () => {
  pats.forEach((p) => p.setAttribute("aria-pressed", p === b));
  pick.textContent = b.dataset.name;
}));
const order = document.getElementById("order");
if (order) order.addEventListener("submit", (e) => {
  e.preventDefault();
  const m2 = parseFloat(String(document.getElementById("m2").value).replace(",", "."));
  const en = document.documentElement.lang === "en";
  const msg = en
    ? `Bon dia De Jong B.V., I am interested in ${pick.textContent}${m2 > 0 ? `, for about ${m2} m²` : ""}. Could you send me a price?`
    : `Bon dia De Jong B.V., ik heb interesse in ${pick.textContent}${m2 > 0 ? `, voor ongeveer ${m2} m²` : ""}. Kunt u mij een prijs sturen?`;
  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
});

/* phone: WhatsApp bar once the hero button is out of view */
const dock = document.querySelector(".dock");
const heroBtn = document.querySelector(".hero-side .btn");
if (dock && heroBtn) new IntersectionObserver(([e]) => dock.classList.toggle("is-on", !e.isIntersecting)).observe(heroBtn);
