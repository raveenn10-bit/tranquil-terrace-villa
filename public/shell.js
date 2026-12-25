/* Header behaviour shared by every page: hide on scroll down, phone menu. */
(() => {
  "use strict";
  const bar = document.querySelector(".tv-bar");
  const burger = document.querySelector(".tv-burger");
  const menu = document.querySelector(".tv-menu");
  if (!bar || !burger || !menu) return;

  let last = window.scrollY;
  addEventListener("scroll", () => {
    const y = Math.max(0, window.scrollY);
    bar.classList.toggle("is-up", y > 10);
    if (Math.abs(y - last) < 8) return;
    bar.classList.toggle("is-hidden", y > last && y > 220 && !menu.classList.contains("is-open"));
    last = y;
  }, { passive: true });

  const others = () => [...document.body.children].filter((el) => el !== bar && el !== menu && !/^(SCRIPT|STYLE)$/.test(el.tagName));
  const setMenu = (open) => {
    menu.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.documentElement.classList.toggle("tv-menu-open", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    others().forEach((el) => { el.inert = open; });
  };
  burger.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); }
  });
  matchMedia("(min-width: 961px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  /* The footer's own fade-in */
  const parts = document.querySelectorAll(".tt-reveal");
  const seen = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("tt-visible"); seen.unobserve(e.target); }
  }), { threshold: 0.08 });
  parts.forEach((el) => seen.observe(el));
})();
