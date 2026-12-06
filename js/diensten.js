/* phone: WhatsApp bar once the hero button is out of view */
const dock = document.querySelector(".dock");
const heroBtn = document.querySelector(".d-hero .btn, .ov-start");
if (dock && heroBtn) new IntersectionObserver(([e]) => dock.classList.toggle("is-on", !e.isIntersecting)).observe(heroBtn);
