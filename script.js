const root = document.documentElement;
const body = document.body;
const header = document.querySelector("[data-header]");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll("[data-nav-link]")];
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const heroLines = [...document.querySelectorAll("[data-hero-line]")];
const sections = [...document.querySelectorAll("[data-section]")];
const parallaxItems = [...document.querySelectorAll("[data-parallax]")];
const tiltItems = [...document.querySelectorAll("[data-tilt]")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.querySelector("[data-year]").textContent = new Date().getFullYear();
revealItems.forEach((item) => item.style.setProperty("--delay", `${item.dataset.delay || 0}ms`));

requestAnimationFrame(() => {
  heroLines.forEach((line) => line.classList.add("is-visible"));
});

if (reduceMotion.matches) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );
  revealItems.forEach((item) => revealObserver.observe(item));
}

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const active = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!active) return;
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${active.target.id}`);
    });
  },
  { threshold: [0.15, 0.3, 0.55], rootMargin: "-20% 0px -55% 0px" },
);
sections.forEach((section) => sectionObserver.observe(section));

let ticking = false;

function updateScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  root.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
  header.classList.toggle("is-scrolled", y > 24);

  if (!reduceMotion.matches) {
    parallaxItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const speed = Number(item.dataset.parallax || 0);
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
      item.style.transform = `translate3d(0, ${Math.max(-32, Math.min(32, offset)).toFixed(1)}px, 0)`;
    });
  }
  ticking = false;
}

function requestScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateScroll);
}

window.addEventListener("scroll", requestScroll, { passive: true });
window.addEventListener("resize", requestScroll);
updateScroll();

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
  body.classList.remove("nav-open");
}

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
  nav.classList.toggle("is-open", !open);
  body.classList.toggle("nav-open", !open);
});

navLinks.forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });

if (!reduceMotion.matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  window.addEventListener("pointermove", (event) => {
    root.style.setProperty("--pointer-x", `${event.clientX}px`);
    root.style.setProperty("--pointer-y", `${event.clientY}px`);
  }, { passive: true });

  tiltItems.forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      item.style.setProperty("--tilt-x", `${(-y * 3).toFixed(2)}deg`);
      item.style.setProperty("--tilt-y", `${(x * 3).toFixed(2)}deg`);
    });
    item.addEventListener("pointerleave", () => {
      item.style.setProperty("--tilt-x", "0deg");
      item.style.setProperty("--tilt-y", "0deg");
    });
  });
}
