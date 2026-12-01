const root = document.documentElement;
const header = document.querySelector(".site-header");
const menu = document.querySelector("#primary-nav");
const menuButton = document.querySelector(".nav-toggle");
const navLinks = [...menu.querySelectorAll("a")];
const navTargets = navLinks.map((link) => document.querySelector(link.hash));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowLayout = window.matchMedia("(max-width: 46rem)");
const opening = document.querySelector(".opening");
const hero = document.querySelector("#home");
const heroVisual = document.querySelector(".hero-visual");
const ring = document.querySelector(".ring-flight");
const partxPreview = document.querySelector(".partx-preview");
const revealItems = document.querySelectorAll("[data-reveal]");
const orbitScenes = [...document.querySelectorAll("[data-orbit-scene]")];

document.querySelector("[data-year]").textContent = new Date().getFullYear();
root.classList.add("enhanced");

let scrollFrame = 0;
let activeSection = -1;
let layout;
const motionValues = new WeakMap();

function clampProgress(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothBetween(start, end, value) {
  const progress = clampProgress((value - start) / (end - start));
  return progress ** 3 * (progress * (progress * 6 - 15) + 10);
}

function mix(start, end, progress) {
  return start + (end - start) * progress;
}

function layoutBounds(element) {
  // Use layout coordinates so an animated transform cannot feed back into its own timing.
  let top = 0;
  for (let node = element; node; node = node.offsetParent) {
    top += node.offsetTop + (node.offsetParent?.clientTop ?? 0);
  }
  return { top, height: element.offsetHeight };
}

function measureLayout() {
  const bounds = new Map();
  for (const element of new Set([...navTargets, ...revealItems, ...orbitScenes])) {
    bounds.set(element, layoutBounds(element));
  }
  return {
    bounds,
    ringPath: measureRingPath(),
    navigationHeight: header.offsetHeight,
    heroHeight: Math.max(1, hero.offsetHeight),
    viewportHeight: Math.max(1, innerHeight),
    maxScroll: document.documentElement.scrollHeight - innerHeight,
  };
}

function setMotionValue(element, name, value) {
  let values = motionValues.get(element);
  if (!values) {
    values = {};
    motionValues.set(element, values);
  }
  if (values[name] === value) return;
  element.style.setProperty(name, value);
  values[name] = value;
}

function renderReveals(geometry, y) {
  const { bounds, heroHeight, navigationHeight, viewportHeight } = geometry;
  for (const element of revealItems) {
    const { top, height } = bounds.get(element);
    const distance = Math.min(viewportHeight * 0.34, Math.max(78, height * 0.42));
    const fromBottom = smoothBetween(0, distance, viewportHeight - top + y);
    const fromTop = smoothBetween(0, distance, top + height - y - navigationHeight);
    const progress = Math.min(fromBottom, fromTop);
    // The difference stays continuous if the two reveal bands overlap on short screens.
    const shift = Math.abs(fromTop - fromBottom) < 0.0005 ? 0 : fromTop - fromBottom;
    setMotionValue(element, "--reveal-progress", progress.toFixed(3));
    setMotionValue(element, "--reveal-shift", shift.toFixed(3));
  }
  const heroProgress = 1 - smoothBetween(heroHeight * 0.12, heroHeight * 0.72, y);
  setMotionValue(hero, "--hero-reveal", heroProgress.toFixed(3));
}

function measureRingPath() {
  if (!opening || !heroVisual || !ring || !partxPreview) return null;

  const stage = opening.getBoundingClientRect();
  const source = heroVisual.getBoundingClientRect();
  const destination = partxPreview.getBoundingClientRect();
  if (!source.width || !destination.width) return null;

  const sourceY = source.top + source.height / 2;
  const destinationY = destination.top + destination.height / 2;
  const start = Math.max(0, sourceY + scrollY - innerHeight * 0.6);
  const end = Math.max(start + innerHeight * 0.34, destinationY + scrollY - innerHeight * 0.53);
  return {
    start,
    end,
    fromX: source.left + source.width / 2 - stage.left,
    fromY: sourceY - stage.top,
    toX: destination.left + destination.width / 2 - stage.left,
    toY: destinationY - stage.top,
    startSize: source.width,
    endSize: Math.min(source.width * 0.85, destination.width * 0.96),
  };
}

function renderRingFlight(path, y, viewportHeight) {
  const phase = clampProgress((y - path.start) / (path.end - path.start));
  // Track the page's vertical travel while guiding the ring between real layout anchors.
  const slide = smoothBetween(0.08, 0.96, phase);
  const landing = smoothBetween(0.48, 1, phase);
  const crest = Math.sin(Math.PI * phase) ** 2;
  const narrow = narrowLayout.matches;
  const ringX = mix(path.fromX, path.toX, slide);
  const ringY = mix(path.fromY, path.toY, phase) - crest * viewportHeight * (narrow ? 0.045 : 0.075);
  const flightScale = 1 + crest * (narrow ? -0.17 : 0.12) - landing * 0.13;
  const fitScale = mix(1, path.endSize / path.startSize, landing);
  const opacity = (1 - smoothBetween(narrow ? 0.43 : 0.56, 0.96, phase)) * (1 - crest * (narrow ? 0.24 : 0.06));
  const cut = smoothBetween(0.53, 0.9, phase);
  const flare = smoothBetween(0.46, 0.73, phase) * (1 - smoothBetween(0.73, 0.98, phase));

  setMotionValue(ring, "--ring-x", `${ringX.toFixed(2)}px`);
  setMotionValue(ring, "--ring-y", `${ringY.toFixed(2)}px`);
  setMotionValue(ring, "--ring-size", `${path.startSize.toFixed(2)}px`);
  setMotionValue(ring, "--ring-scale", (flightScale * fitScale).toFixed(4));
  setMotionValue(ring, "--ring-turn", `${(slide * 38 - crest * 5).toFixed(2)}deg`);
  setMotionValue(ring, "--ring-squash", (1 - landing * 0.58).toFixed(4));
  setMotionValue(ring, "--ring-opacity", opacity.toFixed(4));
  setMotionValue(partxPreview, "--partx-cut", cut.toFixed(4));
  setMotionValue(partxPreview, "--handoff-flare", flare.toFixed(3));
}

function renderOrbitScenes(geometry, y) {
  const { bounds, viewportHeight } = geometry;
  for (const scene of orbitScenes) {
    const { top, height } = bounds.get(scene);
    const travel = viewportHeight * 0.73 + Math.min(height, viewportHeight) * 0.42;
    const progress = clampProgress((viewportHeight * 0.96 - top + y) / travel);
    setMotionValue(scene, "--orbit-progress", progress.toFixed(3));
    setMotionValue(scene, "--orbit-drift", `${((0.5 - progress) * 72).toFixed(1)}px`);
    setMotionValue(scene, "--orbit-line", smoothBetween(0.16, 0.91, progress).toFixed(3));
  }
}

function updateScroll() {
  scrollFrame = 0;
  layout ??= measureLayout();
  const y = scrollY;
  const { bounds, ringPath, maxScroll, navigationHeight, viewportHeight } = layout;
  const progress = maxScroll > 0 ? clampProgress(y / maxScroll) : 0;
  let nextSection = navTargets.findLastIndex((section) => bounds.get(section).top <= y + navigationHeight + 100);
  if (progress >= 0.995) nextSection = navTargets.length - 1;

  const motionEnabled = !reducedMotion.matches;
  setMotionValue(root, "--scroll-progress", progress.toFixed(4));
  if (motionEnabled) {
    renderReveals(layout, y);
    renderOrbitScenes(layout, y);
    if (ringPath) renderRingFlight(ringPath, y, viewportHeight);
  }
  root.classList.toggle("motion", motionEnabled);
  root.classList.toggle("orbit-motion", motionEnabled && orbitScenes.length > 0);
  root.classList.toggle("cinema", motionEnabled && Boolean(ringPath));

  if (nextSection !== activeSection) {
    navLinks[activeSection]?.removeAttribute("aria-current");
    navLinks[nextSection]?.setAttribute("aria-current", "location");
    activeSection = nextSection;
  }
}

function requestScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

function invalidateLayout() {
  layout = null;
  requestScrollUpdate();
}

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", invalidateLayout);
window.addEventListener("pageshow", invalidateLayout);
reducedMotion.addEventListener("change", requestScrollUpdate);
if ("ResizeObserver" in window && opening) {
  const stageObserver = new ResizeObserver(invalidateLayout);
  stageObserver.observe(opening);
  stageObserver.observe(header);
  stageObserver.observe(hero);
  if (partxPreview) stageObserver.observe(partxPreview);
}
requestScrollUpdate();

function setMenuOpen(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("is-open", open);
  invalidateLayout();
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
  setMotionValue(tabList, "--role-index", index);
  setMotionValue(tabList, "--role-column", index % 2);
  setMotionValue(tabList, "--role-row", Math.floor(index / 2));
  tabs.forEach((tab, tabIndex) => {
    const selected = index === tabIndex;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[tabIndex].hidden = !selected;
  });
  invalidateLayout();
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
