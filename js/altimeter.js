// Scroll altimeter: a fixed line on the right that fills while the page scrolls
// and counts up to the race's elevation gain (data-total, metres). Page end = summit.
// Ticks mark where each section starts (visual order, so CSS `order` is respected).

const formatMetres = (m) => (m >= 1000 ? `${Math.floor(m / 1000)}.${String(m % 1000).padStart(3, '0')}` : String(m));
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Easter egg: reaching the summit (page end) shows a small flag next to the altimeter's
// summit dot with the visitor's "scroll time" from 0 m to the top. Once per page load.
const SUMMIT_HOLD_MS = 4000;
const INTERACTIVE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

function summitLine(seconds) {
  if (seconds < 10) return 'Sprinter material.';
  if (seconds >= 180) return 'A true Verticalist.';
  return 'the easy way up.';
}

function createSummitFlag(altimeter, total) {
  const head = altimeter.querySelector('.altimeter-head');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let startedAt = 0;
  let done = false;
  let flag = null;
  let hideTimer = 0;

  function overlapsInteractive(box) {
    return [...document.querySelectorAll(INTERACTIVE)].some((el) => {
      if (flag.contains(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width && r.height
        && !(r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom);
    });
  }

  // Sit left of the summit dot; slide up/down (the line stays on the dot) until no link, button or field is covered.
  function place() {
    const dot = head.getBoundingClientRect();
    const dotY = dot.top + dot.height / 2;
    flag.style.right = `${window.innerWidth - dot.left + 4}px`;
    const height = flag.offsetHeight;
    const offsets = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.15, 0.85];
    const fits = offsets.find((k) => {
      flag.style.top = `${dotY - height * k}px`;
      return !overlapsInteractive(flag.getBoundingClientRect());
    }) ?? 0.5;
    flag.style.top = `${dotY - height * fits}px`;
    flag.style.setProperty('--summit-dot', `${height * fits}px`);
  }

  function countUp(el, seconds) {
    if (reducedMotion.matches) {
      el.textContent = formatTime(seconds);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 700);
      el.textContent = formatTime(Math.round(seconds * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function hide() {
    if (!flag) return;
    clearTimeout(hideTimer);
    const el = flag;
    flag = null;
    altimeter.classList.remove('is-summit');
    el.classList.remove('is-open');
    setTimeout(() => el.remove(), 500);
  }

  function show() {
    done = true;
    const seconds = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
    flag = document.createElement('div');
    flag.className = 'summit-flag';
    flag.setAttribute('role', 'status');
    flag.innerHTML = `
      <span class="summit-flag-line" aria-hidden="true"></span>
      <div class="summit-flag-card">
        <div class="summit-flag-kicker"><span aria-hidden="true">⚑</span> Summit reached · ${formatMetres(total)} m</div>
        <div class="summit-flag-time"><b>0:00</b> ${summitLine(seconds)}</div>
        <div class="summit-flag-date">The real climb: <em>21.08.2027</em></div>
      </div>`;
    document.body.appendChild(flag);
    place();
    altimeter.classList.add('is-summit');
    requestAnimationFrame(() => requestAnimationFrame(() => flag && flag.classList.add('is-open')));
    countUp(flag.querySelector('.summit-flag-time b'), seconds);
    // Open sequence ≈ 0.8 s, then hold for SUMMIT_HOLD_MS.
    hideTimer = setTimeout(hide, 800 + SUMMIT_HOLD_MS);
  }

  // Wait until scrolling has settled at the top, so the flag is placed against the final layout.
  let settleTimer = 0;
  let lastProgress = 0;

  return function onProgress(progress) {
    lastProgress = progress;
    if (!startedAt && progress > 0.005) startedAt = performance.now();
    if (flag && progress < 0.98) hide();
    if (done || !startedAt || progress <= 0.995) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (!done && lastProgress > 0.995) show();
    }, 150);
  };
}

export function initAltimeter() {
  const altimeter = document.querySelector('.altimeter');
  if (!altimeter) return;

  const track = altimeter.querySelector('.altimeter-track');
  const value = altimeter.querySelector('.altimeter-metres');
  const label = altimeter.querySelector('.altimeter-label');
  const total = Number(altimeter.dataset.total) || 0;
  const sections = [...document.querySelectorAll('main > section')];
  let ticks = [];
  let frame = 0;
  const summit = createSummitFlag(altimeter, total);

  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  function buildTicks() {
    ticks.forEach((tick) => tick.el.remove());
    const max = maxScroll();
    const starts = sections
      .map((section) => section.getBoundingClientRect().top + window.scrollY)
      .filter((top) => top > 1)
      .sort((a, b) => a - b);

    ticks = starts.map((top) => {
      const el = document.createElement('span');
      const at = Math.min(1, top / max);
      el.className = 'altimeter-tick';
      el.style.bottom = `${at * 100}%`;
      track.appendChild(el);
      return { el, at };
    });
  }

  function update() {
    frame = 0;
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
    altimeter.style.setProperty('--altimeter-progress', progress.toFixed(4));
    value.textContent = `${formatMetres(Math.round(progress * total))} M`;

    const text = progress < 0.01 ? 'Scroll ↓' : progress > 0.995 ? 'Summit' : 'Petzen';
    if (label.textContent !== text) label.textContent = text;

    ticks.forEach((tick) => tick.el.classList.toggle('is-passed', progress >= tick.at - 0.001));
    summit(progress);
  }

  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });

  // Page height changes (images, fonts, opened panels) move the section ticks.
  const resizeObserver = new ResizeObserver(() => {
    buildTicks();
    update();
  });
  resizeObserver.observe(document.body);

  buildTicks();
  update();
}
