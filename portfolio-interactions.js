(() => {
  if (!('IntersectionObserver' in window)) return;

  const cards = [...document.querySelectorAll('[data-card-reveal]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollReveals = document.querySelectorAll('.experience-page [data-reveal], .expertise-page [data-reveal], .education-page [data-reveal], .beyond-page [data-reveal], .contact-page [data-reveal]');
  if (scrollReveals.length && !reducedMotion.matches) {
    const reveals = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('visible');
        reveals.unobserve(entry.target);
      }
    }, { threshold: .1, rootMargin: '0px 0px -32px' });
    scrollReveals.forEach(item => reveals.observe(item));
    document.body.classList.add('reveal-ready');
  }

  if (!cards.length) return;
  let observer;

  function setMotionPreference() {
    observer?.disconnect();
    if (reducedMotion.matches) {
      for (const card of cards) card.dataset.cardReveal = 'visible';
      return;
    }

    observer = new IntersectionObserver((entries) => {
      let delay = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.style.setProperty('--card-reveal-delay', Math.min(delay, 120) + 'ms');
        target.dataset.cardReveal = 'entered';
        observer.unobserve(target);
        delay += 40;
      }
    }, { rootMargin: '0px 0px -4% 0px' });

    for (const card of cards) {
      if (card.dataset.cardReveal === 'entered') continue;
      if (card.getBoundingClientRect().top < window.innerHeight - 40) {
        card.dataset.cardReveal = 'visible';
        continue;
      }
      card.dataset.cardReveal = 'waiting';
      observer.observe(card);
    }
  }

  reducedMotion.addEventListener('change', setMotionPreference);
  setMotionPreference();
})();
