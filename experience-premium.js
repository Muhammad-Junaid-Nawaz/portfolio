(() => {
  const nav = document.querySelector('.career-nav');
  const header = document.querySelector('[data-header]');
  const chapters = [...nav.querySelectorAll('a')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  let currentLink;
  let pending = false;

  function updateChapter() {
    pending = false;
    const guide = Math.max(header.getBoundingClientRect().bottom, nav.getBoundingClientRect().bottom) + 32;
    let nextLink = chapters[0].link;
    for (const { link, section } of chapters) {
      if (section.getBoundingClientRect().top > guide) break;
      nextLink = link;
    }
    if (nextLink === currentLink) return;
    currentLink?.removeAttribute('aria-current');
    nextLink.setAttribute('aria-current', 'location');
    currentLink = nextLink;
  }

  function scheduleUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateChapter);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate, { once: true });
  updateChapter();
})();
