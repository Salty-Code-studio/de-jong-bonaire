/* overview: hover or focus a service to swap the large photo */
const items = document.querySelectorAll(".ov-list li");
const shots = document.querySelectorAll(".ov-photo img");
function show(i) {
  items.forEach((li, n) => li.classList.toggle("is-on", n === i));
  shots.forEach((im, n) => im.classList.toggle("is-on", n === i));
}
items.forEach((li, i) => {
  li.addEventListener("mouseenter", () => show(i));
  li.querySelector("a").addEventListener("focus", () => show(i));
});
if (items.length) show(0);

/* phone: WhatsApp bar once the hero button is out of view */
const dock = document.querySelector(".dock");
const heroBtn = document.querySelector(".d-hero .btn, .ov-start");
if (dock && heroBtn) new IntersectionObserver(([e]) => dock.classList.toggle("is-on", !e.isIntersecting)).observe(heroBtn);
