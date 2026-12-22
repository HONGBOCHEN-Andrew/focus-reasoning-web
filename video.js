(() => {
  const video = document.querySelector('#paper-video video');
  if (!video || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)) return;

  // Start once on entry. After that the viewer controls playback.
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.4) return;
    observer.disconnect();
    video.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  }, { threshold: 0.4 });
  video.addEventListener('play', () => observer.disconnect(), { once: true });
  observer.observe(video);
})();
