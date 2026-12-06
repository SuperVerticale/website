// Scroll altimeter: a fixed line on the right that fills while the page scrolls
// and counts up to the race's elevation gain (data-total, metres). Page end = summit.
// Ticks mark where each section starts (visual order, so CSS `order` is respected).

const formatMetres = (m) => (m >= 1000 ? `${Math.floor(m / 1000)}.${String(m % 1000).padStart(3, '0')}` : String(m));

export function initAltimeter() {
  const altimeter = document.querySelector('.altimeter');
  if (!altimeter) return;

  const track = altimeter.querySelector('.altimeter-track');
  const value = altimeter.querySelector('.altimeter-value');
  const label = altimeter.querySelector('.altimeter-label');
  const total = Number(altimeter.dataset.total) || 0;
  const sections = [...document.querySelectorAll('main > section')];
  let ticks = [];
  let frame = 0;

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
    value.textContent = `↑ ${formatMetres(Math.round(progress * total))} M`;

    const text = progress < 0.01 ? 'Scroll ↓' : progress > 0.995 ? 'Summit' : 'Petzen';
    if (label.textContent !== text) label.textContent = text;

    ticks.forEach((tick) => tick.el.classList.toggle('is-passed', progress >= tick.at - 0.001));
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
