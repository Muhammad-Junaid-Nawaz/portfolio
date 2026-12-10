(() => {
  const links = [...document.querySelectorAll('.journey-nav a')];
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('[data-header]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let current = -1;
  let frame = 0;

  if (!CSS.supports('animation-timeline: view()')) {
    document.querySelectorAll('.gallery .photo').forEach(photo => photo.setAttribute('data-reveal', ''));
  }

  function updateChapter() {
    frame = 0;
    const guide = Math.max(header.getBoundingClientRect().bottom + 32, window.innerHeight * .3);
    const bounds = chapters.map(chapter => chapter.getBoundingClientRect());
    const next = bounds.findIndex(({top, bottom}) => top <= guide && bottom > guide);
    if (next !== current) {
      links[current]?.removeAttribute('aria-current');
      links[next]?.setAttribute('aria-current', 'location');
      current = next;
    }
    if (current >= 0 && motion.matches) {
      const {top, height} = bounds[current];
      const progress = Math.max(0, Math.min(1, (guide - top) / height));
      chapters[current].style.setProperty('--chapter-progress', progress);
    }
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateChapter);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate, { once: true });
  scheduleUpdate();

  const stage = document.querySelector('.orbit-stage');
  const portrait = stage.querySelector('.orbit-portrait');
  if (motion.matches) {
    portrait.decode().then(() => {
      if (!motion.matches) return;

      const revealPortrait = () => {
        if (motion.matches) portrait.classList.add('portrait-entering');
      };

      if (!('IntersectionObserver' in window)) {
        revealPortrait();
        return;
      }

      const entrance = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        entrance.disconnect();
        revealPortrait();
      }, { threshold: .1 });
      entrance.observe(portrait);
    }).catch(() => {
      // Image loading remains independent of the entrance animation.
    });
  }
  const toggle = document.querySelector('.orbit-toggle');
  const cards = [...stage.querySelectorAll('.orbit-photo')].map((card, index, list) => {
    const inner = index % 2 === 1;
    const count = inner ? Math.floor(list.length / 2) : Math.ceil(list.length / 2);
    return { card, inner, fraction: Math.floor(index / 2) / count };
  });
  let orbitFrame = 0;
  let previousTime;
  let previousScroll = window.scrollY;
  let phase = 0;
  let playing = true;
  let onScreen = !('IntersectionObserver' in window);
  let width = 0;
  let height = 0;
  let cardWidth = 0;
  let cardHeight = 0;
  let tracks;

  const tau = Math.PI * 2;
  const samples = 300;

  function makeTrack(radiusX, radiusY) {
    let x = radiusX;
    let y = 0;
    let distance = 0;
    const angles = [{ angle: 0, distance }];
    for (let index = 1; index <= samples; index++) {
      const angle = index / samples * tau;
      const nextX = Math.cos(angle) * radiusX;
      const nextY = Math.sin(angle) * radiusY;
      distance += Math.hypot(nextX - x, nextY - y);
      angles.push({ angle, distance });
      x = nextX;
      y = nextY;
    }

    // Use equal distances around the ellipse, including at its narrow ends.
    let index = 1;
    const turns = Array.from({ length: samples }, (_, step) => {
      const target = step / samples * distance;
      while (angles[index].distance < target) index++;
      const before = angles[index - 1];
      const after = angles[index];
      const mix = (target - before.distance) / (after.distance - before.distance);
      return before.angle + mix * (after.angle - before.angle);
    });
    turns.push(tau);
    return { radiusX, radiusY, turns };
  }

  function cardBounds(yaw, pitch, roll, scale) {
    const radians = Math.PI / 180;
    const yawCos = Math.cos(yaw * radians);
    const yawSin = Math.sin(yaw * radians);
    const pitchCos = Math.cos(pitch * radians);
    const pitchSin = Math.sin(pitch * radians);
    const rollCos = Math.cos(roll * radians);
    const rollSin = Math.sin(roll * radians);
    let halfWidth = 0;
    let halfHeight = 0;

    // Opposite corners have the same absolute XY coordinates.
    // Use the closer corner's perspective for a symmetric collision bound.
    for (const side of [-1, 1]) {
      const x = cardWidth * scale / 2;
      const y = cardHeight * scale / 2 * side;
      const rolledX = x * rollCos - y * rollSin;
      const rolledY = x * rollSin + y * rollCos;
      const liftedZ = rolledY * pitchSin;
      const z = Math.abs(liftedZ * yawCos - rolledX * yawSin);
      const perspective = 780 / (780 - z);
      halfWidth = Math.max(halfWidth, Math.abs(rolledX * yawCos + liftedZ * yawSin) * perspective);
      halfHeight = Math.max(halfHeight, Math.abs(rolledY * pitchCos) * perspective);
    }
    return { halfWidth, halfHeight };
  }

  function placeCard({ card, inner, fraction }) {
    const track = tracks[Number(inner)];
    const progress = fraction + phase / tau * (inner ? -.78 : 1) + (inner ? .075 : -.028);
    const sample = (progress - Math.floor(progress)) * samples;
    const index = Math.min(Math.floor(sample), samples - 1);
    const turn = track.turns[index] + (sample - index) * (track.turns[index + 1] - track.turns[index]);
    const sin = Math.sin(turn);
    const cos = Math.cos(turn);
    const depth = (sin + 1) / 2;
    const scale = .65 + .5 * depth;
    const tilt = cos * .15;
    const roll = tilt * 180 / Math.PI;
    const yaw = cos * 34;
    const pitch = sin * -15;
    const x = width / 2 + cos * track.radiusX;
    const y = height / 2 + sin * track.radiusY;
    const { halfWidth, halfHeight } = cardBounds(yaw, pitch, roll, scale);
    return { card, x, y, depth, scale, roll, yaw, pitch, halfWidth, halfHeight, fit: 1 };
  }

  function drawOrbit() {
    const positions = cards.map(placeCard);
    const gap = 6;

    // Keep a gap between the projected photo frames even when the rings line up.
    for (let index = 0; index < positions.length; index++) {
      const a = positions[index];
      for (let other = index + 1; other < positions.length; other++) {
        const b = positions[other];
        const horizontal = (Math.abs(a.x - b.x) - gap) / (a.halfWidth + b.halfWidth);
        const vertical = (Math.abs(a.y - b.y) - gap) / (a.halfHeight + b.halfHeight);
        const fit = Math.max(0, horizontal, vertical);
        a.fit = Math.min(a.fit, fit);
        b.fit = Math.min(b.fit, fit);
      }
    }

    for (const { card, x, y, depth, scale, yaw, pitch, roll, fit } of positions) {
      card.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) perspective(780px) rotateY(' + yaw + 'deg) rotateX(' + pitch + 'deg) rotateZ(' + roll + 'deg) scale(' + (scale * fit) + ')';
      card.style.zIndex = depth > .68 ? 21 + Math.round(depth * 10) : 3 + Math.round(depth * 15);
      card.style.opacity = .55 + depth * .45;
    }
  }

  function moveOrbit(time) {
    const scroll = window.scrollY;
    if (previousTime !== undefined) {
      phase += Math.min(time - previousTime, 50) * .000044 + (scroll - previousScroll) * .0019;
    }
    previousTime = time;
    previousScroll = scroll;
    drawOrbit();
    orbitFrame = requestAnimationFrame(moveOrbit);
  }

  function updateOrbit() {
    if (playing && motion.matches && onScreen && !document.hidden) {
      if (!orbitFrame) orbitFrame = requestAnimationFrame(moveOrbit);
    } else {
      cancelAnimationFrame(orbitFrame);
      orbitFrame = 0;
      previousTime = undefined;
      previousScroll = window.scrollY;
    }
    toggle.hidden = !motion.matches;
    toggle.textContent = playing ? 'Pause photo orbit' : 'Play photo orbit';
  }

  function measureOrbit() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    cardWidth = cards[0].card.offsetWidth;
    cardHeight = cards[0].card.offsetHeight;
    tracks = [makeTrack(width * .425, height * .39), makeTrack(width * .268, height * .214)];
    drawOrbit();
  }

  toggle.addEventListener('click', () => {
    playing = !playing;
    updateOrbit();
  });
  window.addEventListener('resize', measureOrbit);
  document.addEventListener('visibilitychange', updateOrbit);
  motion.addEventListener('change', updateOrbit);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updateOrbit();
    }).observe(stage);
  }
  measureOrbit();
  stage.classList.add('orbit-ready');
  updateOrbit();
})();
