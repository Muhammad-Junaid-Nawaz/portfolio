(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const panels = [...document.querySelectorAll('[data-education-depth]')];
  const nearby = new Set();
  let observer;
  let frame = 0;

  function updateDepth() {
    frame = 0;
    const height = window.innerHeight;
    for (const panel of nearby) {
      const top = panel.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(1, (height * 1.03 - top) / (height * .62)));
      const remaining = (1 - progress) ** 1.35;
      panel.style.setProperty('--panel-pitch', (remaining * 36) + 'deg');
      panel.style.setProperty('--panel-distance', (remaining * -140) + 'px');
      panel.style.setProperty('--panel-drop', (remaining * 68) + 'px');
    }
  }

  function scheduleDepth() {
    if (!motion.matches && !frame) frame = requestAnimationFrame(updateDepth);
  }

  function setMotion() {
    observer?.disconnect();
    nearby.clear();
    cancelAnimationFrame(frame);
    frame = 0;
    if (motion.matches || !('IntersectionObserver' in window)) {
      document.body.classList.remove('education-depth-ready');
      return;
    }

    observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) nearby.add(target);
        else nearby.delete(target);
      }
      scheduleDepth();
    }, { rootMargin: '20% 0px' });
    panels.forEach(panel => observer.observe(panel));
    document.body.classList.add('education-depth-ready');
  }

  window.addEventListener('scroll', scheduleDepth, { passive: true });
  window.addEventListener('resize', scheduleDepth);
  motion.addEventListener('change', setMotion);
  setMotion();
})();
