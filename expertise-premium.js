(() => {
  const menu = document.querySelector('.menu-button');
  const nav = document.querySelector('#site-nav');
  const smallScreen = window.matchMedia('(max-width: 1120px)');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  smallScreen.addEventListener('change', () => setMenu(false));
  document.body.classList.add('menu-ready');
  menu.hidden = false;

  const header = document.querySelector('.site-header');
  const skillNav = document.querySelector('.skill-nav');
  const sections = [...skillNav.querySelectorAll('a')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  const workflowPlate = document.querySelector('.workflow-plate');
  const workflowSteps = [...document.querySelectorAll('[data-workflow-step]')];
  const workflowMarkers = [...document.querySelectorAll('.workflow-track li')];
  const productList = document.querySelector('.product-list');
  const productRows = [...productList.querySelectorAll('.practice-row')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const expandedLayout = window.matchMedia('(min-width: 841px)');
  let current;
  let currentStep = -1;
  let currentProduct;
  let pending = false;

  function updateWorkflow(guide) {
    if (!expandedLayout.matches || reducedMotion.matches) return;
    let next = 0;
    for (const [index, step] of workflowSteps.entries()) {
      if (step.getBoundingClientRect().top > guide) break;
      next = index;
    }
    if (next === currentStep) return;
    workflowSteps[currentStep]?.classList.remove('is-current');
    workflowMarkers[currentStep]?.classList.remove('is-current');
    workflowSteps[next].classList.add('is-current');
    workflowMarkers[next].classList.add('is-current');
    workflowPlate.dataset.step = workflowSteps[next].dataset.workflowStep;
    currentStep = next;
  }

  function updateProduct(guide) {
    const range = productList.getBoundingClientRect();
    const next = range.top <= guide && range.bottom > guide
      ? productRows.find(row => row.getBoundingClientRect().bottom > guide)
      : undefined;
    if (next === currentProduct) return;
    currentProduct?.classList.remove('is-reading');
    next?.classList.add('is-reading');
    currentProduct = next;
  }

  function updateSection() {
    pending = false;
    const guide = Math.max(header.getBoundingClientRect().bottom, skillNav.getBoundingClientRect().bottom) + 32;
    updateWorkflow(window.innerHeight * .55);
    updateProduct(guide);
    let next = sections[0].link;
    for (const { link, section } of sections) {
      if (section.getBoundingClientRect().top > guide) break;
      next = link;
    }
    if (next === current) return;
    current?.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'location');
    current = next;
  }
  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateSection);
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate, { once: true });
  expandedLayout.addEventListener('change', scheduleUpdate);
  reducedMotion.addEventListener('change', scheduleUpdate);
  updateSection();

  const reel = document.querySelector('.digital-reel');
  const track = document.querySelector('.digital-track');
  const pause = document.querySelector('.digital-pause');
  let repeatedFrames;

  function updateReelPreference() {
    const enabled = !reducedMotion.matches;
    if (enabled && !repeatedFrames) {
      const frames = track.firstElementChild;
      track.style.setProperty('--reel-duration', `${Math.max(24, frames.childElementCount * 14)}s`);
      repeatedFrames = frames.cloneNode(true);
      track.append(repeatedFrames);
    }
    if (!enabled) {
      repeatedFrames?.remove();
      repeatedFrames = undefined;
    }
    reel.classList.toggle('is-enhanced', enabled);
    pause.hidden = !enabled;
  }

  pause.addEventListener('click', () => {
    const paused = reel.classList.toggle('is-paused');
    pause.textContent = paused ? 'Resume project reel' : 'Pause project reel';
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      reel.classList.toggle('is-visible', entry.isIntersecting);
    }).observe(reel);
  } else {
    reel.classList.add('is-visible');
  }
  reducedMotion.addEventListener('change', updateReelPreference);
  updateReelPreference();
  document.querySelector('[data-year]').textContent = new Date().getFullYear();
})();
