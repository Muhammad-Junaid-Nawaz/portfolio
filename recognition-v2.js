(() => {
  const section = document.querySelector('.recognition-showcase');
  const stage = section.querySelector('.showcase-stage');
  const display = stage.querySelector('.showcase-display');
  const meter = stage.querySelector('.showcase-progress');
  const count = stage.querySelector('.showcase-count');
  const chapters = [...section.querySelectorAll('.feature-chapter')];
  const captions = chapters.map(chapter => chapter.querySelector('.feature-copy'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layout = matchMedia('(min-width: 360px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
  const desktop = matchMedia('(min-width: 901px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const last = chapters.length - 1;
  const clamp = value => Math.max(0, Math.min(1, value));
  let images = [];
  let current = -1;
  let frame = 0;
  let nearby = true;

  function updateStage() {
    frame = 0;
    if (!layout.matches) return;

    const height = window.innerHeight;
    const marker = height * (desktop.matches ? .48 : .81);
    const centers = captions.map(caption => {
      const {top, height} = caption.getBoundingClientRect();
      return top + height / 2;
    });
    let scene = last;
    for (let index = 0; index < last; index++) {
      if (marker >= centers[index + 1]) continue;
      scene = index + clamp((marker - centers[index]) / (centers[index + 1] - centers[index]));
      break;
    }

    // Each document holds still around its reading position.
    const outgoing = Math.floor(scene);
    const incoming = Math.min(outgoing + 1, last);
    const cross = clamp((scene - outgoing - .18) / .64);
    const turn = cross * cross * (3 - 2 * cross);
    const active = turn < .5 ? outgoing : incoming;

    if (current !== active) {
      chapters[current]?.classList.remove('is-current');
      chapters[active].classList.add('is-current');
      count.textContent = (active + 1) + ' / ' + chapters.length;
      current = active;
    }

    for (const [index, paper] of images.entries()) {
      paper.hidden = index !== outgoing && index !== incoming;
      if (paper.hidden) continue;
      const offset = index === outgoing ? -turn : 1 - turn;
      const depth = Math.abs(offset);
      paper.style.setProperty('--paper-x', (offset * 32) + '%');
      paper.style.setProperty('--paper-y', (depth * 8) + '%');
      paper.style.setProperty('--paper-z', (depth * -300) + 'px');
      paper.style.setProperty('--paper-yaw', (offset * -68) + 'deg');
      paper.style.setProperty('--paper-roll', (offset * 12) + 'deg');
      paper.style.setProperty('--paper-scale', 1 - depth * .3);
      paper.style.setProperty('--paper-opacity', (1 - depth) ** .65);
    }
    stage.style.setProperty('--wall-drift', (-scene * 16) + 'px');
    stage.style.setProperty('--floor-glide', (scene * 32) + 'px');
    stage.style.setProperty('--shutter-x', ((.5 - turn) * 450) + '%');
    stage.style.setProperty('--shutter-opacity', Math.min(1, Math.sin(Math.PI * turn) * 2.3));
    meter.style.setProperty('--progress', (scene / last * 100) + '%');
  }

  function scheduleStage() {
    if (layout.matches && !frame) frame = requestAnimationFrame(updateStage);
  }

  function setLayout() {
    stage.hidden = !layout.matches;
    section.classList.toggle('is-cinematic', layout.matches);
    if (layout.matches && !images.length) {
      images = chapters.map(chapter => chapter.querySelector('.feature-document').cloneNode(true));
      display.append(...images);
    }
    scheduleStage();
  }

  function setPointer(event) {
    if (!finePointer.matches || !layout.matches) return;
    const bounds = stage.getBoundingClientRect();
    stage.style.setProperty('--look-x', ((event.clientX - bounds.left) / bounds.width - .5) * 9 + 'deg');
    stage.style.setProperty('--look-y', ((event.clientY - bounds.top) / bounds.height - .5) * -7 + 'deg');
  }

  stage.addEventListener('pointermove', setPointer);
  stage.addEventListener('pointerleave', () => {
    stage.style.removeProperty('--look-x');
    stage.style.removeProperty('--look-y');
  });
  const hero = document.querySelector('.recognition-hero');
  const heroLayers = [['back', -12], ['copy', 6], ['art', 17]];
  hero.addEventListener('pointermove', event => {
    if (!finePointer.matches || motion.matches) return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    for (const [layer, distance] of heroLayers) {
      hero.style.setProperty('--hero-' + layer + '-x', (x * distance) + 'px');
      hero.style.setProperty('--hero-' + layer + '-y', (y * distance) + 'px');
    }
  });
  hero.addEventListener('pointerleave', () => {
    for (const [layer] of heroLayers) {
      hero.style.removeProperty('--hero-' + layer + '-x');
      hero.style.removeProperty('--hero-' + layer + '-y');
    }
  });

  for (const thumb of document.querySelectorAll('.credential-gallery a')) {
    thumb.addEventListener('pointermove', event => {
      if (!finePointer.matches || motion.matches || event.pointerType !== 'mouse') return;
      const bounds = thumb.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      thumb.style.setProperty('--thumb-pitch', (y * -10) + 'deg');
      thumb.style.setProperty('--thumb-yaw', (x * 10) + 'deg');
    });
    thumb.addEventListener('pointerleave', () => {
      thumb.style.removeProperty('--thumb-pitch');
      thumb.style.removeProperty('--thumb-yaw');
    });
  }

  layout.addEventListener('change', setLayout);
  window.addEventListener('scroll', () => {
    if (nearby) scheduleStage();
  }, { passive: true });
  window.addEventListener('resize', scheduleStage);
  window.addEventListener('load', scheduleStage, { once: true });
  setLayout();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) scheduleStage();
    }, { rootMargin: '180px' }).observe(section);

    const reveals = new IntersectionObserver((entries) => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.add('visible');
        reveals.unobserve(target);
      }
    }, { threshold: .1, rootMargin: '0px 0px -32px' });
    document.querySelectorAll('[data-reveal]').forEach(item => reveals.observe(item));
    document.body.classList.add('reveal-ready');
  }
})();
