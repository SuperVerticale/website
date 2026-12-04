// Background videos: play only while visible, load below-the-fold videos
// shortly before they scroll into view, and stay still for reduced motion.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initVideos() {
  const videos = [...document.querySelectorAll('video[data-autoplay-video]')];
  if (!videos.length) return;

  const visible = new Set();

  const update = (video) => {
    if (visible.has(video) && !reducedMotion.matches) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  // The hero starts via the autoplay attribute; stop it right away if motion is reduced.
  if (reducedMotion.matches) videos.forEach((video) => video.pause());

  if (!('IntersectionObserver' in window)) {
    videos.forEach((video) => {
      video.preload = 'auto';
      visible.add(video);
      update(video);
    });
    return;
  }

  // Start downloading one screen ahead so the clip is ready when it appears.
  const loader = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const video = entry.target;
      if (video.preload === 'none') {
        video.preload = reducedMotion.matches ? 'metadata' : 'auto';
        video.load();
      }
      loader.unobserve(video);
    });
  }, { rootMargin: '100% 0px' });

  const player = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
      update(entry.target);
    });
  });

  videos.forEach((video) => {
    loader.observe(video);
    player.observe(video);
  });

  reducedMotion.addEventListener('change', () => videos.forEach(update));
}
