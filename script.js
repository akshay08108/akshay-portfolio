const root = document.documentElement;
const header = document.querySelector(".site-header");
const hero = document.querySelector(".hero");
const menu = document.querySelector("#primary-nav");
const menuButton = document.querySelector(".nav-toggle");
const navLinks = [...menu.querySelectorAll("a")];
const navTargets = navLinks.map((link) => document.querySelector(link.hash));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowLayout = window.matchMedia("(max-width: 46rem)");

document.querySelector("[data-year]").textContent = new Date().getFullYear();
root.classList.add("enhanced");

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });

  for (const item of document.querySelectorAll("[data-reveal]")) {
    // Only prepare below-the-fold items, including on direct links to sections.
    if (item.getBoundingClientRect().top >= innerHeight) observer.observe(item);
    else item.classList.add("is-visible");
  }
  root.classList.add("motion");
}

let scrollFrame = 0;
let activeSection = -1;

function updateScroll() {
  scrollFrame = 0;
  const maxScroll = root.scrollHeight - innerHeight;
  const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
  const offset = header.offsetHeight + 100;
  let nextSection = navTargets.findLastIndex((section) => section.getBoundingClientRect().top <= offset);
  if (progress >= 0.995) nextSection = navTargets.length - 1;

  root.style.setProperty("--scroll-progress", progress);
  if (!reducedMotion.matches) {
    const heroProgress = Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
    hero.style.setProperty("--hero-travel", `${heroProgress * 78}px`);
    hero.style.setProperty("--hero-scale", 1 - heroProgress * 0.12);
  }

  if (nextSection !== activeSection) {
    navLinks[activeSection]?.removeAttribute("aria-current");
    navLinks[nextSection]?.setAttribute("aria-current", "location");
    activeSection = nextSection;
  }
}

function requestScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);
reducedMotion.addEventListener("change", requestScrollUpdate);
requestScrollUpdate();

function setMenuOpen(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("is-open", open);
}

menuButton.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});
for (const link of navLinks) {
  link.addEventListener("click", () => {
    if (!narrowLayout.matches) return;
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    setMenuOpen(false);
  });
}
narrowLayout.addEventListener("change", () => setMenuOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || menuButton.getAttribute("aria-expanded") !== "true") return;
  setMenuOpen(false);
  menuButton.focus();
});

const tabList = document.querySelector("[data-role-tabs]");
const panels = [...document.querySelectorAll("[data-role]")];
const tabs = panels.map((panel) => {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.id = `${panel.id}-tab`;
  tab.textContent = panel.dataset.role;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  return tab;
});

function selectRole(index) {
  tabs.forEach((tab, tabIndex) => {
    const selected = index === tabIndex;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[tabIndex].hidden = !selected;
  });
}

tabList.setAttribute("role", "tablist");
tabList.setAttribute("aria-labelledby", "partx-roles-title");
tabList.append(...tabs);
selectRole(0);
tabList.hidden = false;

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectRole(index));
  tab.addEventListener("keydown", (event) => {
    let nextIndex;
    switch (event.key) {
      case "ArrowLeft": nextIndex = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": nextIndex = (index + 1) % tabs.length; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectRole(nextIndex);
    tabs[nextIndex].focus();
  });
});
