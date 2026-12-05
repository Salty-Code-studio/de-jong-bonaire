/* phone menu */
const menuBtn = document.querySelector(".menu-btn");
const mainNav = document.getElementById("main-nav");
if (menuBtn && mainNav) {
  const set = (open) => {
    menuBtn.setAttribute("aria-expanded", open);
    document.documentElement.classList.toggle("menu-open", open);
  };
  menuBtn.addEventListener("click", () => set(menuBtn.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  mainNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => set(false)));
}
