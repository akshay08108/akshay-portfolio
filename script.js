const root = document.documentElement;
const header = document.querySelector(".site-header");
const menu = document.querySelector("#primary-nav");
const menuButton = document.querySelector(".nav-toggle");
const navLinks = [...menu.querySelectorAll("a")];
const navTargets = navLinks.map((link) => document.querySelector(link.hash));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowLayout = window.matchMedia("(max-width: 46rem)");
const opening = document.querySelector(".opening");
const heroVisual = document.querySelector(".hero-visual");
const ring = document.querySelector(".ring-flight");
const partxPreview = document.querySelector(".partx-preview");
const revealItems = document.querySelectorAll("[data-reveal]");
const orbitScenes = [...document.querySelectorAll("[data-orbit-scene]")];

document.querySelector("[data-year]").textContent = new Date().getFullYear();
root.classList.add("enhanced");

let revealObserver;

function configureReveals() {
  revealObserver?.disconnect();
  if (!("IntersectionObserver" in window) || reducedMotion.matches) {
    root.classList.remove("motion");
    return;
  }

  revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });

  for (const item of revealItems) {
    if (item.classList.contains("is-visible")) continue;
    // Only prepare below-the-fold items, including on direct links to sections.
    if (item.getBoundingClientRect().top >= innerHeight) revealObserver.observe(item);
    else item.classList.add("is-visible");
  }
  root.classList.add("motion");
}

configureReveals();

let scrollFrame = 0;
let activeSection = -1;

function clampProgress(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothBetween(start, end, value) {
  const progress = clampProgress((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

function mix(start, end, progress) {
  return start + (end - start) * progress;
}

function measureRingFlight() {
  if (reducedMotion.matches || !opening || !heroVisual || !ring || !partxPreview) return null;

  const stage = opening.getBoundingClientRect();
  const source = heroVisual.getBoundingClientRect();
  const destination = partxPreview.getBoundingClientRect();
  if (!source.width || !destination.width) return null;

  const sourceY = source.top + source.height / 2;
  const destinationY = destination.top + destination.height / 2;
  const start = Math.max(0, sourceY + scrollY - innerHeight * 0.6);
  const end = Math.max(start + innerHeight * 0.34, destinationY + scrollY - innerHeight * 0.53);
  const phase = clampProgress((scrollY - start) / (end - start));

  // Track the page's vertical travel while guiding the ring between real layout anchors.
  const slide = smoothBetween(0.08, 0.96, phase);
  const landing = smoothBetween(0.48, 1, phase);
  const crest = Math.sin(Math.PI * phase);
  const narrow = narrowLayout.matches;
  return {
    x: mix(source.left + source.width / 2, destination.left + destination.width / 2, slide) - stage.left,
    y: mix(sourceY, destinationY, phase) - stage.top - crest * innerHeight * (narrow ? 0.045 : 0.075),
    size: mix(source.width, Math.min(source.width * 0.85, destination.width * 0.96), landing),
    scale: 1 + crest * (narrow ? -0.17 : 0.12) - landing * 0.13,
    turn: slide * 38 - crest * 5,
    squash: 1 - landing * 0.58,
    opacity: (1 - smoothBetween(narrow ? 0.43 : 0.56, 0.96, phase)) * (1 - crest * (narrow ? 0.24 : 0.06)),
    cut: smoothBetween(0.56, 0.88, phase),
  };
}

function renderRingFlight(frame) {
  if (frame) {
    ring.style.setProperty("--ring-x", `${frame.x.toFixed(2)}px`);
    ring.style.setProperty("--ring-y", `${frame.y.toFixed(2)}px`);
    ring.style.setProperty("--ring-size", `${frame.size.toFixed(2)}px`);
    ring.style.setProperty("--ring-scale", frame.scale.toFixed(4));
    ring.style.setProperty("--ring-turn", `${frame.turn.toFixed(2)}deg`);
    ring.style.setProperty("--ring-squash", frame.squash.toFixed(4));
    ring.style.setProperty("--ring-opacity", frame.opacity.toFixed(4));
    partxPreview.style.setProperty("--partx-cut", frame.cut.toFixed(4));
  }
  root.classList.toggle("cinema", Boolean(frame));
}

function measureOrbitScenes() {
  if (reducedMotion.matches) return [];

  return orbitScenes.map((scene) => {
    const { top, height } = scene.getBoundingClientRect();
    const travel = innerHeight * 0.73 + Math.min(height, innerHeight) * 0.42;
    const progress = clampProgress((innerHeight * 0.96 - top) / Math.max(1, travel));
    return { scene, progress };
  });
}

function renderOrbitScenes(frames) {
  root.classList.toggle("orbit-motion", frames.length > 0);
  for (const { scene, progress } of frames) {
    scene.style.setProperty("--orbit-progress", progress.toFixed(3));
    scene.style.setProperty("--orbit-drift", `${((0.5 - progress) * 72).toFixed(1)}px`);
    scene.style.setProperty("--orbit-line", smoothBetween(0.16, 0.91, progress).toFixed(3));
  }
}

function updateScroll() {
  scrollFrame = 0;
  const maxScroll = root.scrollHeight - innerHeight;
  const progress = maxScroll > 0 ? clampProgress(scrollY / maxScroll) : 0;
  const offset = header.offsetHeight + 100;
  let nextSection = navTargets.findLastIndex((section) => section.getBoundingClientRect().top <= offset);
  if (progress >= 0.995) nextSection = navTargets.length - 1;

  const flight = measureRingFlight();
  const scenes = measureOrbitScenes();
  root.style.setProperty("--scroll-progress", progress);
  renderRingFlight(flight);
  renderOrbitScenes(scenes);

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
reducedMotion.addEventListener("change", () => {
  configureReveals();
  requestScrollUpdate();
});
if ("ResizeObserver" in window && opening) {
  const stageObserver = new ResizeObserver(requestScrollUpdate);
  stageObserver.observe(opening);
}
requestScrollUpdate();

function setMenuOpen(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("is-open", open);
  requestScrollUpdate();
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
