// The transactions and dates belong to the published RISE case. Each animation owns only its local DOM.
function calendar(root, scope, modal) {
  const one = (s) => root.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = all('.cal-event'),
    dot = one('.cal-loop circle'),
    track = one('.cal-loop .cal-active'),
    play = one('#play'),
    bar = one('#scrub');
  const dates = Array.from({ length: 61 }, (_, n) => new Date(Date.UTC(2026, 7, 1 + n)));
  const stamps = dates.map((d) => [
    d.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }),
    d.getUTCDate(),
    d.toLocaleString('en-US', { weekday: 'long', timeZone: 'UTC' }),
  ]);
  const marks = dates.map(() => one('.cal-ticks').appendChild(document.createElement('i')));
  const face = one('.cal-sheet'),
    page = one('.cal-paper');
  const pos = [0, 5, 60];
  let state = 0,
    distances = [0, 0, 0],
    frame = 0,
    loc = 0,
    visible = false,
    active = !reduced.matches,
    playing = false,
    elapsed = 0,
    started = 0;
  const keys = [
    [0, 0],
    [1550, 0],
    [1980, 1],
    [2230, 2],
    [2460, 3],
    [2710, 4],
    [3050, 5],
    [5100, 5],
    [5530, 6],
    [5830, 8],
    [6090, 13],
    [6350, 19],
    [6600, 25],
    [6850, 30],
    [7110, 31],
    [7370, 36],
    [7630, 42],
    [7890, 48],
    [8150, 53],
    [8450, 57],
    [8750, 58],
    [9120, 59],
    [9630, 60],
  ];
  const finish = keys[keys.length - 1][0];
  const parallel = one('.parallel');
  function position(n) {
    if (parallel) {
      parallel.style.setProperty('--progress', String(n / 60));
      parallel.style.setProperty('--short', String(Math.min(n / 5, 1)));
    }
    let j = n >= 5 ? 1 : 0,
      t = (n - pos[j]) / (pos[j + 1] - pos[j]);
    const y = distances[j] + (distances[j + 1] - distances[j]) * t;
    const length = distances[2] - distances[0];
    if (length <= 0) return;
    track.style.strokeDashoffset = 1 - (y - distances[0]) / length;
    dot.setAttribute('cy', y);
    const closest = n < 5 ? 0 : n < 60 ? 1 : 2;
    for (let i = 0; i < events.length; i++) {
      let e = events[i];
      e.classList.toggle('cal-on', n >= pos[i] - 0.01);
      const pressed = i === closest;
      e.setAttribute('aria-pressed', String(pressed));
    }
  }
  function resize() {
    const origin = one('.cal-log').getBoundingClientRect();
    let x = 0;
    distances = events.map((e) => {
      const r = e.querySelector('.cal-dot').getBoundingClientRect();
      x = r.left + r.width / 2 - origin.left;
      return r.top + r.height / 2 - origin.top;
    });
    for (const path of all('.cal-loop path'))
      path.setAttribute('d', 'M' + x + ' ' + distances[0] + 'V' + distances[2]);
    dot.setAttribute('cx', x);
    position(loc);
  }
  function clearSheets() {
    for (const el of all('.cal-turn')) {
      for (const a of el.getAnimations()) a.cancel();
      el.remove();
    }
  }
  function change(n, speed) {
    if (state === n) return;
    if (speed && !reduced.matches && page.animate) {
      const old = page.cloneNode(true);
      old.classList.add('cal-turn');
      face.appendChild(old);
      const anim = old.animate(
        [
          { transform: 'rotateX(0deg)', filter: 'brightness(1)', borderRadius: '0 0 3cqw 3cqw' },
          { transform: 'rotateX(32deg)', filter: 'brightness(1.06)', borderRadius: '0 0 8cqw 4cqw', offset: 0.53 },
          { transform: 'rotateX(91deg)', filter: 'brightness(.8)', borderRadius: '0 0 14cqw 7cqw' },
        ],
        { easing: 'cubic-bezier(.38,.03,.66,.98)', duration: speed, fill: 'forwards' },
      );
      anim.onfinish = () => old.remove();
    }
    const [month, date, day] = stamps[n];
    one('.cal-month').textContent = month;
    page.querySelector('.cal-day').textContent = date;
    page.querySelector('.cal-weekday').textContent = day;
    bar.value = n;
    bar.setAttribute('aria-valuetext', month + ' ' + date + ' · ' + n + ' days since the store review');
    for (let i = 0; i < marks.length; i++) {
      marks[i].classList.toggle('cal-on', i <= n);
      marks[i].classList.toggle('cal-chosen', i === n);
    }
    state = n;
  }
  function show(n, speed = 0) {
    loc = n;
    change(Math.round(n), speed);
    position(n);
  }
  function label() {
    const ended = elapsed >= finish;
    play.dataset.state = ended ? 'ended' : active ? 'playing' : 'stopped';
    play.title = ended ? 'Replay' : active ? 'Pause' : 'Play';
    play.setAttribute('aria-label', play.title + ' timeline');
  }
  function timeline(now) {
    if (!playing) return;
    elapsed = Math.max(0, Math.min(finish, now - started));
    let k = 1;
    while (k < keys.length - 1 && keys[k][0] < elapsed) k++;
    const [s, n] = keys[k - 1],
      [end, to] = keys[k],
      fraction = (elapsed - s) / (end - s);
    const span = end - s;
    loc = n + (to - n) * fraction;
    if (n !== to && fraction > 0.14) change(to, Math.min(330, span * 0.79));
    position(loc);
    if (elapsed >= finish) {
      active = false;
      playing = false;
      show(60);
      label();
      return;
    }
    frame = requestAnimationFrame(timeline);
  }
  function update() {
    cancelAnimationFrame(frame);
    playing = active && visible && !document.hidden && !modal.open && !scope.signal.aborted;
    if (playing) {
      started = performance.now() - elapsed;
      frame = requestAnimationFrame(timeline);
    }
    label();
  }
  function choose(n) {
    active = false;
    clearSheets();
    show(n);
    const k = keys.findIndex((p) => p[1] >= n);
    if (k > 0) {
      let [s, b] = keys[k - 1],
        [t, c] = keys[k];
      elapsed = s + ((n - b) / (c - b)) * (t - s);
    } else elapsed = 0;
    update();
  }
  play.onclick = () => {
    if (elapsed >= finish) {
      choose(0);
      active = true;
    } else active = !active;
    update();
  };
  events.forEach((b) => (b.onclick = () => choose(Number(b.dataset.value))));
  bar.oninput = () => choose(Number(bar.value));
  const watchClock = new MutationObserver(update);
  watchClock.observe(modal, { attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', update, { signal: scope.signal });
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) choose(60);
    },
    { signal: scope.signal },
  );
  const size = new ResizeObserver(resize);
  size.observe(one('.cal-log'));
  document.fonts.ready.then(() => {
    if (!scope.signal.aborted) resize();
  });
  resize();
  show(0);
  marks[0].className = 'cal-on cal-chosen';
  if (reduced.matches) choose(60);
  label();
  const visibility = new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1).intersectionRatio >= 0.33;
      update();
    },
    { threshold: [0, 0.33], root: null },
  );
  visibility.observe(one('.cal-art'));
  scope.signal.addEventListener(
    'abort',
    () => {
      clearSheets();
      cancelAnimationFrame(frame);
      size.disconnect();
      visibility.disconnect();
      watchClock.disconnect();
      play.onclick = bar.oninput = null;
      events.forEach((b) => (b.onclick = null));
      marks.forEach((mark) => mark.remove());
      change(0, 0);
    },
    { once: true },
  );
}

function wires(root, scope, reduced) {
  const q = (s, within = root) => within.querySelector(s),
    all = (s) => Array.from(root.querySelectorAll(s));
  const map = q('.map20'),
    sender = q('.origin20'),
    paths = q('.wires');
  const marks = all('.insignia'),
    narrow = matchMedia('(max-width:669px)');
  const svg = (name, attributes) => {
    const el = document.createElementNS(paths.namespaceURI, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    paths.appendChild(el);
    return el;
  };
  const routes = marks.map((mark) => ({
    mark,
    trail: svg('path', { class: 'wire', pathLength: 1 }),
    hot: svg('path', { class: 'hot', pathLength: 1 }),
    point: svg('circle', { class: 'threadfill', r: 2.7 }),
  }));
  function layout() {
    const r = map.getBoundingClientRect(),
      icon = q('svg', sender).getBoundingClientRect();
    const x = narrow.matches ? icon.left - r.left + icon.width * 0.36 : icon.left - r.left + icon.width * 0.93;
    const y = narrow.matches ? icon.top - r.top + icon.height * 0.91 : icon.top - r.top + icon.height * 0.177;
    routes.forEach(({ mark, trail, point, hot }, i) => {
      const m = mark.getBoundingClientRect(),
        u = m.left - r.left - 6,
        v = m.top - r.top + m.height / 2;
      const dx = u - x;
      const d = narrow.matches
        ? 'M' + x + ' ' + y + ' V' + (v - 15) + ' Q' + x + ' ' + v + ' ' + u + ' ' + v
        : 'M' +
          x +
          ' ' +
          y +
          ' C' +
          (x + dx * 0.48) +
          ' ' +
          y +
          ' ' +
          (u - dx * 0.48) +
          ' ' +
          v +
          ' ' +
          u +
          ' ' +
          v;
      trail.setAttribute('d', d);
      hot.setAttribute('d', d);
      point.setAttribute('cx', u);
      point.setAttribute('cy', v);
    });
  }
  let flight = [];
  function stop() {
    for (const animation of flight) animation.cancel();
    flight = [];
  }
  function send() {
    stop();
    layout();
    if (reduced.matches) return;
    routes.forEach(({ trail, mark, hot, point }, i) => {
      const delay = [0, 280, 485][i],
        duration = [975, 1030, 1165][i];
      flight.push(
        hot.animate(
          [
            { strokeDashoffset: 0.16, opacity: 0 },
            { opacity: 1, offset: 0.17 },
            { opacity: 1, offset: 0.91 },
            { strokeDashoffset: -1, opacity: 0 },
          ],
          { delay, duration, easing: 'cubic-bezier(.44,.09,.42,.95)' },
        ),
      );
      flight.push(
        trail.animate(
          [
            { strokeDashoffset: 1, opacity: 0.17 },
            { strokeDashoffset: 0, opacity: 1 },
          ],
          { delay, duration: duration * 0.88, easing: 'ease-in-out' },
        ),
      );
      flight.push(
        mark.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.109)', offset: 0.42 }, { transform: 'scale(1)' }],
          { delay: delay + duration * 0.76, duration: 430, easing: 'ease-out' },
        ),
      );
      flight.push(
        point.animate(
          [
            { opacity: 0.2, r: '2.7px' },
            { opacity: 1, r: '4px' },
            { opacity: 1, r: '2.7px' },
          ],
          { delay: delay + duration * 0.77, duration: 430 },
        ),
      );
    });
  }
  const ro = new ResizeObserver(layout);
  for (const el of [map, ...all('.route'), sender]) ro.observe(el);
  layout();
  document.fonts.ready.then(() => {
    if (!scope.signal.aborted) layout();
  });
  sender.onclick = send;
  sender.hidden = false;

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        send();
      }
    },
    { threshold: 0.18 },
  );
  observer.observe(map);
  const reset = () => {
    stop();
    sender.disabled = reduced.matches;
  };
  reduced.addEventListener('change', reset, { signal: scope.signal });
  reset();
  scope.signal.addEventListener(
    'abort',
    () => {
      stop();
      ro.disconnect();
      observer.disconnect();
      sender.onclick = null;
      paths.replaceChildren();
    },
    { once: true },
  );
}

export function startMotion(root) {
  const scope = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const accents = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        accents.unobserve(target);
        if (reduced.matches || !target.animate) continue;
        if (target.matches('mark'))
          target.animate([{ backgroundSize: '0% 92%' }, { backgroundSize: '100% 92%' }], {
            duration: 640,
            easing: 'ease-out',
          });
        else
          target.animate(
            [
              {
                opacity: 0.55,
                transform: target.matches('.paper20') ? 'translate(-3%,-9%) rotate(-7deg)' : 'translateY(16px)',
              },
              { opacity: 1 },
            ],
            { duration: 800, easing: 'cubic-bezier(.16,1,.3,1)' },
          );
      }
    },
    { threshold: 0.15 },
  );
  root.querySelectorAll('.original20 mark,.paper20,.founder,.issue').forEach((el) => accents.observe(el));
  const head = root.querySelector('header'),
    links = [...head.querySelectorAll('nav a')];
  const update = () => {
    head.classList.toggle('solid', window.scrollY > 15);
    const current = links
      .filter((a) => root.querySelector(a.hash).getBoundingClientRect().top < innerHeight * 0.44)
      .pop();
    for (const a of links) {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  };
  window.addEventListener('scroll', update, { passive: true, signal: scope.signal });
  update();
  if (root.querySelector('.map20')) wires(root, scope, reduced);
  calendar(root, scope, root.querySelector('dialog'));
  return () => {
    scope.abort();
    accents.disconnect();
  };
}
