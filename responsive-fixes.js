// Shared progressive enhancements for responsive gallery navigation.
(() => {
  const menuButton = document.querySelector('[data-menu]');
  const primaryNav = document.querySelector('#site-nav');

  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuButton || !primaryNav || menuButton.getAttribute('aria-expanded') !== 'true') return;
    menuButton.setAttribute('aria-expanded', 'false');
    primaryNav.classList.remove('open');
    if (restoreFocus) menuButton.focus();
  };

  if (menuButton && primaryNav) {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu({ restoreFocus: true });
    });

    primaryNav.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });

    window.matchMedia('(min-width: 1121px)').addEventListener('change', (event) => {
      if (event.matches) closeMenu();
    });
  }

  const galleries = document.querySelectorAll('.credential-gallery');
  if (!galleries.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function addGalleryPlayback(gallery, controls) {
    const label = gallery.dataset.galleryPlayback;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'credential-gallery-control gallery-playback';
    toggle.setAttribute('aria-controls', gallery.id);
    controls.prepend(toggle);

    const speed = 24; // CSS pixels per second.
    let playing = false;
    let frame = 0;
    let lastTime;
    let position = 0;
    let inView = !('IntersectionObserver' in window);

    function updateLabel() {
      const action = playing ? 'Pause' : 'Play';
      toggle.textContent = action;
      toggle.setAttribute('aria-label', action + ' ' + label + ' gallery');
    }

    function suspend() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = undefined;
    }

    function pause() {
      if (!playing) return;
      playing = false;
      suspend();
      updateLabel();
    }

    function animate(time) {
      const end = gallery.scrollWidth - gallery.clientWidth;
      if (lastTime !== undefined) position += Math.min(time - lastTime, 40) * speed / 1000;
      lastTime = time;
      gallery.scrollLeft = Math.min(position, end);
      if (position >= end) {
        pause();
        return;
      }
      frame = requestAnimationFrame(animate);
    }

    function updateFrame() {
      if (playing && inView && !document.hidden) {
        if (!frame) frame = requestAnimationFrame(animate);
      } else {
        suspend();
      }
    }

    function updateAvailability() {
      toggle.hidden = reducedMotion.matches || gallery.scrollWidth <= gallery.clientWidth + 2;
      if (toggle.hidden) pause();
    }

    toggle.addEventListener('click', () => {
      if (playing) {
        pause();
        return;
      }
      const end = gallery.scrollWidth - gallery.clientWidth;
      gallery.classList.add('gallery-free-scroll');
      position = gallery.scrollLeft >= end - 2 ? 0 : gallery.scrollLeft;
      gallery.scrollTo({ left: position, behavior: 'instant' });
      playing = true;
      updateLabel();
      updateFrame();
    });

    gallery.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') pause();
    });
    gallery.addEventListener('pointerdown', pause);
    gallery.addEventListener('focusin', pause);
    gallery.addEventListener('wheel', event => {
      if (event.deltaX || event.shiftKey) pause();
    }, { passive: true });
    document.addEventListener('visibilitychange', updateFrame);
    window.addEventListener('resize', updateAvailability);
    reducedMotion.addEventListener('change', updateAvailability);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updateFrame();
      }).observe(gallery);
    }
    updateLabel();
    updateAvailability();
    return pause;
  }

  galleries.forEach((gallery, index) => {
    const galleryId = gallery.id || `credential-gallery-${index + 1}`;
    gallery.id = galleryId;
    gallery.tabIndex = 0;

    const shell = document.createElement('div');
    shell.className = 'credential-gallery-shell';
    gallery.parentNode.insertBefore(shell, gallery);
    shell.appendChild(gallery);

    const controls = document.createElement('div');
    controls.className = 'credential-gallery-controls';
    controls.setAttribute('aria-label', 'Gallery navigation');

    const previous = document.createElement('button');
    previous.className = 'credential-gallery-control';
    previous.type = 'button';
    previous.setAttribute('aria-controls', galleryId);
    previous.setAttribute('aria-label', 'Show previous gallery item');
    previous.innerHTML = '<span aria-hidden="true">&#8592;</span>';

    const next = document.createElement('button');
    next.className = 'credential-gallery-control';
    next.type = 'button';
    next.setAttribute('aria-controls', galleryId);
    next.setAttribute('aria-label', 'Show next gallery item');
    next.innerHTML = '<span aria-hidden="true">&#8594;</span>';

    controls.append(previous, next);
    shell.insertBefore(controls, gallery);
    const pausePlayback = gallery.hasAttribute('data-gallery-playback') ? addGalleryPlayback(gallery, controls) : undefined;

    const updateControls = () => {
      const maxScroll = Math.max(0, gallery.scrollWidth - gallery.clientWidth);
      previous.disabled = gallery.scrollLeft <= 2;
      next.disabled = gallery.scrollLeft >= maxScroll - 2;
    };

    const scrollGallery = (direction) => {
      pausePlayback?.();
      gallery.scrollBy({
        left: direction * Math.max(gallery.clientWidth * .82, 280),
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    };

    previous.addEventListener('click', () => scrollGallery(-1));
    next.addEventListener('click', () => scrollGallery(1));
    gallery.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);
    updateControls();
  });
})();
