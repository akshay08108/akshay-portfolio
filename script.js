const root = document.documentElement;
const header = document.querySelector("[data-header]");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll("[data-nav-link]")];
const sections = [...document.querySelectorAll("[data-section]")];
const timeline = document.querySelector("[data-timeline]");
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const projectCards = [...document.querySelectorAll("[data-parallax-card]")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.querySelector("[data-year]").textContent = new Date().getFullYear();

revealItems.forEach((item) => {
  item.style.setProperty("--reveal-delay", `${item.dataset.delay || 0}ms`);
});

if (!reduceMotion.matches) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const visibleSection = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visibleSection) return;
    const activeId = visibleSection.target.id;
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${activeId}`);
    });
  },
  { threshold: [0.18, 0.35, 0.55], rootMargin: "-20% 0px -50% 0px" },
);

sections.forEach((section) => sectionObserver.observe(section));

let ticking = false;

function updateScrollEffects() {
  const y = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.min(1, y / maxScroll) : 0;

  root.style.setProperty("--page-progress", progress.toFixed(4));
  root.style.setProperty("--hero-scroll", Math.min(y, window.innerHeight).toFixed(1));
  header.classList.toggle("is-scrolled", y > 24);

  if (timeline) {
    const rect = timeline.getBoundingClientRect();
    const viewportMarker = window.innerHeight * 0.65;
    const timelineProgress = Math.min(1, Math.max(0, (viewportMarker - rect.top) / rect.height));
    timeline.style.setProperty("--timeline-progress", timelineProgress.toFixed(4));
  }

  if (!reduceMotion.matches && window.matchMedia("(min-width: 821px)").matches) {
    projectCards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const centerOffset = rect.top + rect.height / 2 - window.innerHeight / 2;
      const parallax = Math.max(-16, Math.min(16, centerOffset * -0.025 + (index - 1) * 4));
      card.style.setProperty("--parallax-y", `${parallax.toFixed(2)}px`);
    });
  }

  ticking = false;
}

function requestScrollUpdate() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateScrollEffects);
}

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);
updateScrollEffects();

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
  nav.classList.toggle("is-open", !open);
  document.body.classList.toggle("nav-open", !open);
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  menuToggle.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
  document.body.classList.remove("nav-open");
});

if (!reduceMotion.matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  window.addEventListener(
    "pointermove",
    (event) => {
      root.style.setProperty("--cursor-x", `${event.clientX}px`);
      root.style.setProperty("--cursor-y", `${event.clientY}px`);
    },
    { passive: true },
  );

  projectCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--tilt-x", `${(-y * 3.5).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${(x * 3.5).toFixed(2)}deg`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}
