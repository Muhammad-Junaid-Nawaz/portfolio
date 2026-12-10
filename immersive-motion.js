(() => {
  const hero = document.querySelector('.immersive-home .hero');
  const stage = hero.querySelector('.hero-stage');
  const track = hero.querySelector('.scene-track');
  const portrait = hero.querySelector('.scene-portrait img');
  const pause = hero.querySelector('.scene-pause');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wideViewport = window.matchMedia('(min-width: 721px)');
  let frame = 0;
  let travel = 1;
  let reelCopy;

  function drawScene() {
    frame = 0;
    const top = hero.getBoundingClientRect().top;
    const progress = wideViewport.matches ? Math.min(1, Math.max(0, -top / travel)) : 0;
    hero.style.setProperty('--scene-progress', progress.toFixed(4));
    hero.classList.toggle('scene-in-view', top < window.innerHeight && progress < .57 && top > -stage.offsetHeight);
  }

  function queueFrame() {
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(drawScene);
  }

  function measureScene() {
    travel = Math.max(1, hero.offsetHeight - stage.offsetHeight);
    queueFrame();
  }

  function applyMotionPreference() {
    const enabled = !reducedMotion.matches;
    hero.classList.toggle('scene-live', enabled);
    pause.hidden = !enabled;
    if (enabled) {
      if (!reelCopy) {
        reelCopy = track.firstElementChild.cloneNode(true);
        track.append(reelCopy);
      }
      measureScene();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      hero.style.removeProperty('--scene-progress');
    }
  }

  pause.addEventListener('click', () => {
    const paused = hero.classList.toggle('scene-paused');
    pause.textContent = paused ? 'Resume project reel' : 'Pause project reel';
  });

  window.addEventListener('scroll', queueFrame, { passive: true });
  window.addEventListener('resize', measureScene);
  reducedMotion.addEventListener('change', applyMotionPreference);
  if ('ResizeObserver' in window) new ResizeObserver(measureScene).observe(hero);
  applyMotionPreference();

  if (!reducedMotion.matches) {
    portrait.decode().then(() => {
      if (!reducedMotion.matches && !document.hidden && Math.abs(hero.getBoundingClientRect().top) < 60) {
        portrait.classList.add('portrait-entering');
      }
    }).catch(() => {
      // Image loading remains independent of the entrance animation.
    });
  }
})();
