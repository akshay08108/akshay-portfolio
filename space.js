(() => {
  const canvas = document.querySelector("#spacefield");
  const context = canvas?.getContext("2d");
  if (!context) return;

  const hero = document.querySelector("#home");
  const toggle = document.querySelector("[data-star-toggle]");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const colors = ["#ccdcd3", "#c2e7d7", "#ead1ac"];
  const depths = [0.035, 0.09, 0.175];
  const idleDelay = 1000 / 24;
  const scrollSettleTime = 170;
  const tau = Math.PI * 2;
  const field = [];
  let width;
  let height;
  let heroBottom;
  let scrollPosition = window.scrollY;
  let paintedScroll = scrollPosition;
  let ambientTime = 0;
  let lastPaint = performance.now();
  let activeUntil = 0;
  let trailSpeed = 0;
  let timer = 0;
  let frame = 0;
  let pausedPosition = null;

  function populateField() {
    let seed = 118347;
    function sample() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    while (field.length < 168) {
      const depth = Math.floor(sample() * depths.length);
      const bright = depth === 2 && sample() < 0.27;
      const tone = sample();
      field.push({
        x: sample(),
        y: sample(),
        color: tone < 0.11 ? colors[2] : colors[depth === 1 ? 1 : 0],
        depth: depths[depth],
        radius: (bright ? 1.1 : 0.36 + sample() * 0.45) + depth * 0.09,
        alpha: (bright ? 0.55 : 0.13 + sample() * 0.25) + depth * 0.035,
        phase: sample() * tau,
        rate: 0.35 + sample() * 0.34,
        bright,
      });
    }
  }

  function measureHero() {
    heroBottom = hero ? hero.getBoundingClientRect().bottom + window.scrollY : height;
  }

  function wrap(position, span) {
    return ((position % span) + span) % span;
  }

  function draw() {
    const still = motion.matches;
    const seconds = still ? 0 : ambientTime / 1000;
    const camera = still ? 0 : (pausedPosition ?? scrollPosition);
    const onset = Math.max(0, heroBottom - height * 0.78);
    const blend = Math.min(1, Math.max(0, (camera - onset) / (height * 0.64)));
    const strength = still ? 0.49 : 0.27 + blend * 0.64;
    const count = Math.min(field.length, Math.max(48, Math.floor(width * height / 10000)));

    context.clearRect(0, 0, width, height);
    for (let index = 0; index < count; index++) {
      const star = field[index];
      const x = wrap(star.x * width + seconds * star.depth * 3.6, width);
      const y = wrap(star.y * height - camera * star.depth - seconds * star.depth * 4.8, height);
      const wave = still ? 0 : Math.sin(seconds * star.rate + star.phase);
      const alpha = strength * star.alpha * (0.93 + wave * 0.19);

      context.globalAlpha = alpha;
      context.fillStyle = star.color;
      context.beginPath();
      context.arc(x, y, star.radius, 0, tau);
      context.fill();

      if (star.depth === depths[2] && Math.abs(trailSpeed) > 0.12) {
        const trailLength = trailSpeed * star.depth * 12;
        context.strokeStyle = star.color;
        context.globalAlpha = alpha * Math.min(0.36, Math.abs(trailSpeed) * 0.095);
        context.lineWidth = 0.7;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + trailLength);
        context.stroke();
      }

      if (star.bright) {
        const ray = 2.1 + Math.max(0, wave) * 1.3;
        context.strokeStyle = star.color;
        context.globalAlpha = alpha * 0.27;
        context.lineWidth = 0.65;
        context.beginPath();
        context.moveTo(x - ray, y);
        context.lineTo(x + ray, y);
        context.moveTo(x, y - ray);
        context.lineTo(x, y + ray);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }

  function animationAllowed() {
    return !motion.matches && pausedPosition === null && !document.hidden;
  }

  function tick(timestamp) {
    frame = 0;
    if (!animationAllowed()) return;
    const duration = Math.max(1, Math.min(90, timestamp - lastPaint));
    const speed = Math.max(-3.8, Math.min(3.8, (scrollPosition - paintedScroll) / duration));
    if (speed * trailSpeed < 0) trailSpeed = 0;
    trailSpeed += (speed - trailSpeed) * (1 - Math.exp(-duration / 38));
    paintedScroll = scrollPosition;
    lastPaint = timestamp;
    ambientTime += duration;
    draw();
    queueFrame(timestamp < activeUntil);
  }

  function queueFrame(immediate = false) {
    if (!animationAllowed() || frame) return;
    if (immediate) {
      window.clearTimeout(timer);
      timer = 0;
      frame = window.requestAnimationFrame(tick);
      return;
    }
    if (timer) return;
    timer = window.setTimeout(() => {
      timer = 0;
      frame = window.requestAnimationFrame(tick);
    }, idleDelay);
  }

  function stop() {
    window.clearTimeout(timer);
    window.cancelAnimationFrame(frame);
    timer = 0;
    frame = 0;
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    const density = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(3200000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    measureHero();
    draw();
  }

  function restart() {
    stop();
    if (toggle) {
      toggle.hidden = motion.matches;
      toggle.textContent = pausedPosition === null ? "Pause stars" : "Resume stars";
    }
    if (document.hidden) return;
    scrollPosition = window.scrollY;
    paintedScroll = scrollPosition;
    lastPaint = performance.now();
    activeUntil = 0;
    trailSpeed = 0;
    draw();
    queueFrame();
  }

  populateField();
  resize();
  restart();
  toggle?.addEventListener("click", () => {
    pausedPosition = pausedPosition === null ? paintedScroll : null;
    restart();
  });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", () => {
    if (scrollPosition === window.scrollY) return;
    scrollPosition = window.scrollY;
    activeUntil = performance.now() + scrollSettleTime;
    queueFrame(true);
  }, { passive: true });
  document.addEventListener("visibilitychange", restart);
  motion.addEventListener("change", restart);
  if (hero && "ResizeObserver" in window) new ResizeObserver(measureHero).observe(hero);
})();
