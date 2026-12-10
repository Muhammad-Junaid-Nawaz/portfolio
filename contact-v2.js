(() => {
  const hero = document.querySelector('.contact-hero');
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const layers = [['-halo', -20], ['-ring', 15], ['', 10]];
  let frame = 0;

  function resetPortrait() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const [layer] of layers) {
      hero.style.removeProperty('--portrait' + layer + '-x');
      hero.style.removeProperty('--portrait' + layer + '-y');
    }
  }

  hero.addEventListener('pointermove', event => {
    if (!enabled.matches) return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      for (const [layer, distance] of layers) {
        hero.style.setProperty('--portrait' + layer + '-x', x * distance + 'px');
        hero.style.setProperty('--portrait' + layer + '-y', y * distance + 'px');
      }
    });
  });
  hero.addEventListener('pointerleave', resetPortrait);
  enabled.addEventListener('change', resetPortrait);
})();
