(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- split lines: wrap content so it can slide up ---------- */
  $$('.split .line').forEach(l => {
    const inner = document.createElement('span');
    inner.className = 'in';
    while (l.firstChild) inner.appendChild(l.firstChild);
    l.appendChild(inner);
  });

  /* ---------- manifesto words ---------- */
  $$('[data-words]').forEach(p => {
    p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  });

  /* ---------- preloader ---------- */
  const countEl = $('.js-count');
  let n = 0;
  const start = performance.now();
  const tick = now => {
    const t = clamp((now - start) / (reduce ? 1 : 1400), 0, 1);
    n = Math.round((1 - Math.pow(1 - t, 3)) * 100);
    countEl.textContent = n;
    if (t < 1) requestAnimationFrame(tick);
    else finish();
  };
  const finish = () => {
    document.body.classList.add('loaded');
    document.body.classList.remove('is-loading');
    setTimeout(() => $$('.hero .split, .hero .reveal-up').forEach((el, i) => setTimeout(() => el.classList.add('is-in'), i * 120)), 500);
  };
  requestAnimationFrame(tick);

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('.split, .reveal-up, .member').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  $$('.member').forEach((m, i) => m.style.transitionDelay = `${(i % 3) * 0.1}s`);

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || '';
      const t0 = performance.now();
      const run = now => {
        const p = clamp((now - t0) / 1800, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))) + suf;
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
      cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------- nav hide on scroll / menu ---------- */
  const nav = $('#nav');
  const burger = $('.nav__burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
    $('.menu').setAttribute('aria-hidden', !open);
  });
  $$('.menu a').forEach(a => a.addEventListener('click', () => {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', false);
  }));

  /* ---------- cursor ---------- */
  const cursor = $('.cursor');
  const dot = $('.cursor__dot'), ring = $('.cursor__ring');
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  if (fine) {
    $$('a, button, summary').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
    });
    $$('.member, .post').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-view'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-view'));
    });
  }

  /* ---------- magnetic ---------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * 0.3}px, ${y * 0.35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- team tilt + spotlight ---------- */
  if (fine && !reduce) {
    $$('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.transform = `rotateY(${(px - .5) * 10}deg) rotateX(${(.5 - py) * 10}deg)`;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- service hover preview ---------- */
  const prev = $('.svc-preview'), prevInner = $('.svc-preview__inner');
  let px = mx, py = my, prevOn = false;
  const imgCache = {};
  $$('.svc').forEach(s => {
    const src = s.dataset.img;
    const img = new Image(); img.src = src; img.alt = '';
    imgCache[src] = img;
    s.addEventListener('mouseenter', () => {
      if (!fine) return;
      prevOn = true; prev.classList.add('on');
      const im = imgCache[src].cloneNode();
      prevInner.appendChild(im);
      requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('show')));
      const all = prevInner.querySelectorAll('img');
      if (all.length > 3) all[0].remove();
    });
  });
  $('.svc-list').addEventListener('mouseleave', () => { prevOn = false; prev.classList.remove('on'); });

  /* ---------- CTA glow follows pointer ---------- */
  const cta = $('.cta');
  cta.addEventListener('pointermove', e => {
    const r = cta.getBoundingClientRect();
    cta.style.setProperty('--gx', ((e.clientX - r.left) / r.width) * 100 + '%');
    cta.style.setProperty('--gy', ((e.clientY - r.top) / r.height) * 100 + '%');
  });

  /* ---------- scroll-driven stuff ---------- */
  const words = $$('.manifesto .w');
  const manifesto = $('.manifesto');
  const proc = $('.process'), track = $('.process__track'), bar = $('.process__bar span');
  const footBig = $('.footer__big');
  const wa = $('.wa-float');
  const marquee = $('.marquee__track');
  const parallax = $$('[data-parallax]');
  let lastY = scrollY, vel = 0, marqX = 0;

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;

    // nav hide/show
    if (!document.body.classList.contains('menu-open')) {
      nav.classList.toggle('is-hidden', y > lastY && y > 300);
    }
    vel = lerp(vel, y - lastY, 0.2);
    lastY = y;

    wa.classList.toggle('show', y > vh * 0.8);

    // manifesto words light up
    if (manifesto) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      const k = Math.floor(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < k));
    }

    // horizontal process
    if (proc && !reduce) {
      const r = proc.getBoundingClientRect();
      const total = proc.offsetHeight - vh;
      const p = clamp(-r.top / total, 0, 1);
      const max = track.scrollWidth - innerWidth;
      track.style.transform = `translate3d(${-p * max}px,0,0)`;
      bar.style.transform = `scaleX(${p})`;
    }

    // footer wordmark fill
    if (footBig) {
      const r = footBig.getBoundingClientRect();
      const p = clamp((vh - r.top) / (r.height + vh * 0.3), 0, 1);
      footBig.style.setProperty('--fill', (p * 100).toFixed(1) + '%');
    }

    // parallax
    if (!reduce) parallax.forEach(el => {
      const r = el.getBoundingClientRect();
      const c = r.top + r.height / 2 - vh / 2;
      el.style.translate = `0 ${c * +el.dataset.parallax}px`;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- RAF loop: cursor, preview, marquee ---------- */
  const loop = () => {
    rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
    if (fine) {
      dot.style.transform = `translate(${mx}px,${my}px)`;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
    }
    if (prevOn) {
      px = lerp(px, mx, 0.12); py = lerp(py, my, 0.12);
      const tilt = clamp((mx - px) * 0.08, -12, 12);
      prev.style.transform = `translate(${px + 40}px,${py - 190}px) rotate(${tilt}deg)`;
    } else { px = mx; py = my; }

    if (!reduce && marquee) {
      vel *= 0.92;
      marqX -= 0.6 + Math.abs(vel) * 0.25;
      const half = marquee.scrollWidth / 2;
      if (-marqX >= half) marqX += half;
      marquee.style.animation = 'none';
      marquee.style.transform = `translate3d(${marqX}px,0,0) skewX(${clamp(-vel * 0.3, -10, 10)}deg)`;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
