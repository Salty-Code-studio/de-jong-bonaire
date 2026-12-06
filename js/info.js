const WA = "5997011136";
const MAIL = "dejongbvbonaire@gmail.com";

/* contact form: no backend, so compose a WhatsApp or e-mail message */
const form = document.getElementById("contact-form");
if (form) {
  let via = "wa";
  form.querySelectorAll("button[type=submit]").forEach((b) => b.addEventListener("click", () => { via = b.dataset.via; }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = document.getElementById("ct-err");
    const f = new FormData(form);
    const v = (k) => String(f.get(k) || "").trim();
    const ok = ["naam", "email", "onderwerp", "bericht"].every((k) => v(k));
    err.hidden = ok;
    if (!ok) { const first = [...form.elements].find((el) => el.required && !el.value.trim()); if (first) first.focus(); return; }
    const L = { nl: ["Onderwerp", "Naam"], en: ["Subject", "Name"], pap: ["Tópiko", "Nòmber"] }[document.documentElement.lang] || ["Onderwerp", "Naam"];
    if (via === "mail") {
      const body = `${v("bericht")}\n\n${L[1]}: ${v("naam")}\nE-mail: ${v("email")}`;
      location.href = `mailto:${MAIL}?subject=${encodeURIComponent(v("onderwerp"))}&body=${encodeURIComponent(body)}`;
    } else {
      const msg = `Bon dia De Jong B.V.\n${L[0]}: ${v("onderwerp")}\n\n${v("bericht")}\n\n${L[1]}: ${v("naam")}\nE-mail: ${v("email")}`;
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    }
  });
}

/* phone: show the WhatsApp bar after the first screen (not on contact, where WhatsApp is the page) */
const dock = document.querySelector(".dock");
if (dock && !document.querySelector(".ct-wa")) {
  const on = () => dock.classList.toggle("is-on", window.scrollY > 500);
  addEventListener("scroll", on, { passive: true }); on();
}
