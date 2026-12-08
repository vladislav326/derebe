/* Деребеевата къща · landing prototype */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    window.__lenis = lenis;
    // the scrollbar stays visible during the intro, but the page must not move
    const pin = () => { if (document.body.classList.contains('is-loading') && window.scrollY) window.scrollTo(0, 0); };
    addEventListener('scroll', pin, { passive: true });
  }

  // Anchor links go through Lenis
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id === '#top' ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -10, duration: 1.6 }) : el.scrollIntoView();
  }));

  /* ---------- Mobile menu ---------- */
  const burger = $('.nav__burger'), menu = $('.menu');
  window.__closeMenu = () => closeMenu();
  function closeMenu() {
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
  }
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
  });

  /* ---------- Intro: logo over the misted view → window → full screen ---------- */
  const heroImg = $('.hero__img');
  const imgReady = new Promise(res => {
    if (heroImg.complete && heroImg.naturalWidth) return res();
    heroImg.addEventListener('load', res, { once: true });
    heroImg.addEventListener('error', res, { once: true });
  });
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();

  const portrait = () => innerHeight > innerWidth;
  // Zoom variant: the hero opens close on the infinity edge and the camera pulls back on scroll
  const ZOOM = document.body.dataset.hero === 'zoom' && !reduce;
  const zoomScale = () => portrait() ? 1.35 : 1.5;
  const windowClip = () => portrait()
    ? { '--ct': '30%', '--cx': '16%', '--cr': '999px' }
    : { '--ct': '28%', '--cx': '36%', '--cr': '999px' };

  gsap.set('.hero__media', { '--ct': '50%', '--cx': '50%', '--cr': '999px' });
  gsap.set(heroImg, { scale: ZOOM ? zoomScale() + .15 : 1.3 });
  if (!ZOOM) gsap.set('.hero__title .ln > span, .hero__eyebrow span', { yPercent: 110 });
  gsap.set('.hero__bottom', { autoAlpha: 0, y: 20 });
  gsap.set('.nav', { yPercent: -100, autoAlpha: 0 });

  // Zoom hero: the name starts as one line in the middle, then each word travels to its corner
  const nameA = $('.hn--a'), nameB = $('.hn--b');
  function nameStart() {
    gsap.set([nameA, nameB], { x: 0, y: 0, scale: 1 });
    const fs = parseFloat(getComputedStyle($('.hero__name')).fontSize);
    const ra = nameA.getBoundingClientRect(), rb = nameB.getBoundingClientRect();
    const s = Math.min(.82, (portrait() ? 40 : Math.min(84, innerWidth * .056)) / fs);
    const gap = fs * s * .28, W = s * (ra.width + rb.width) + gap;
    const cx = innerWidth / 2, cy = innerHeight / 2 + (portrait() ? 40 : 60);
    gsap.set(nameA, { x: cx - W / 2 + s * ra.width / 2 - (ra.left + ra.width / 2), y: cy - (ra.top + ra.height / 2), scale: s });
    gsap.set(nameB, { x: cx + W / 2 - s * rb.width / 2 - (rb.left + rb.width / 2), y: cy - (rb.top + rb.height / 2), scale: s });
  }
  if (ZOOM) {
    gsap.set('.hn > span', { yPercent: 115 });
    gsap.set('.hero__meta', { autoAlpha: 0, y: 12 });
    gsap.set('.hero__shade', { autoAlpha: 0 });
    fontsReady.then(() => {
      nameStart();
      gsap.to('.hn > span', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .1, delay: .15 });
    });
  }

  let heroScroll = null;
  function finishIntro() {
    document.body.classList.remove('is-loading');
    $('.intro').remove();
    lenis && lenis.start();
    heroScroll && heroScroll();
    ScrollTrigger.refresh();
    // Ken Burns
    if (!reduce && !ZOOM) gsap.to(heroImg, { scale: 1.08, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  if (reduce) {
    gsap.set('.hero__media', { '--ct': '0%', '--cx': '0%', '--cr': '0px' });
    gsap.set(heroImg, { scale: 1 });
    gsap.set('.hero__title .ln > span, .hero__eyebrow span', { yPercent: 0 });
    gsap.set('.hero__bottom, .nav', { autoAlpha: 1, y: 0, yPercent: 0 });
    finishIntro();
  } else {

    // Part 1: logo draws itself over the blurred view
    const intro = gsap.timeline();
    intro
      .to('.mark--intro circle', { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0.1)
      .to('.mark--intro .mark__ridge', { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.5)
      .to('.mark--intro .mark__water', { strokeDashoffset: 0, duration: 1, ease: 'power2.out', stagger: .15 }, 1.1)
      .to('.intro__word span', { y: 0, duration: 1.2, ease: 'expo.out' }, 0.7)
      .to('.intro__sub span', { y: 0, duration: 1.1, ease: 'expo.out' }, 0.95)
      .to('.intro__bg', { scale: 1.02, duration: 3.2, ease: 'power1.out' }, 0);

    if (ZOOM) intro.timeScale(1.7);
    Promise.all([imgReady, fontsReady, new Promise(r => intro.eventCallback('onComplete', r))])
      .then(reveal);

    // Part 2: the mist parts, a window opens onto the clear view, then fills the screen
    function reveal() {
      const tl = gsap.timeline({ onComplete: finishIntro });
      if (ZOOM) {
        // one continuous move: window opens on the pool, the camera pulls all the way back, then the page appears
        // one continuous move: the circle grows to the full screen while the camera pulls back
        const D = 3.4;
        const media = $('.hero__media'), win = { p: 0 };
        // the corners straighten exactly as the window reaches the edges
        const drawWin = () => {
          const q = 1 - win.p, half = Math.min(innerWidth, innerHeight) / 2;
          media.style.setProperty('--ct', (50 * q).toFixed(3) + '%');
          media.style.setProperty('--cx', (50 * q).toFixed(3) + '%');
          media.style.setProperty('--cr', (half * Math.pow(q, .85)).toFixed(1) + 'px');
        };
        tl.to('.mark--intro', { autoAlpha: 0, y: -20, scale: .92, duration: .5, ease: 'power2.in' })
          .addLabel('go', '-=.25')
          .fromTo(win, { p: 0 }, { p: 1, duration: D * .72, ease: 'power3.inOut', onUpdate: drawWin }, 'go')
          .fromTo(heroImg, { scale: zoomScale() + .15 }, { scale: 1, duration: D, ease: 'power2.inOut' }, 'go')
          .to([nameA, nameB], { x: 0, y: 0, scale: 1, duration: D * .7, ease: 'power3.inOut' }, 'go+=' + D * .12)
          .to('.intro__bg, .intro__mist', { autoAlpha: 0, duration: .3 }, 'go+=' + D * .72)
          .to('.hero__shade', { autoAlpha: 1, duration: D * .5, ease: 'power1.inOut' }, 'go+=' + D * .4)
          .to('.hero__meta', { autoAlpha: 1, y: 0, duration: .9, ease: 'power3.out' }, 'go+=' + D * .72)
          .to('.hero__bottom', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 'go+=' + D * .78)
          .to('.nav', { yPercent: 0, autoAlpha: 1, duration: .9, ease: 'expo.out' }, 'go+=' + D * .8);
        return;
      }
      tl.to('.intro__center', { autoAlpha: 0, y: -30, scale: .96, duration: .8, ease: 'power3.in' })
        .to('.hero__media', { ...windowClip(), duration: 1.1, ease: 'expo.out' }, '-=.15')
        .to(heroImg, { scale: 1.18, duration: 1.1, ease: 'expo.out' }, '<')
        .to('.hero__media', { '--ct': '0%', '--cx': '0%', duration: 1.6, ease: 'expo.inOut' }, '+=.25')
        .to('.hero__media', { '--cr': '0px', duration: 1.5, ease: 'power3.inOut' }, '<')
        .to(heroImg, { scale: 1, duration: 1.9, ease: 'expo.inOut' }, '<')
        .to('.intro__bg, .intro__mist', { autoAlpha: 0, duration: 1.2, ease: 'power2.inOut' }, '<+.3');
      tl.to('.hero__eyebrow span', { yPercent: 0, duration: 1, ease: 'expo.out' }, '-=.7')
        .to('.hero__title .ln > span', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .12 }, '<+.1')
        .to('.hero__bottom', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, '<+.4')
        .to('.nav', { yPercent: 0, autoAlpha: 1, duration: 1, ease: 'expo.out' }, '<');
    }
  }

  /* ---------- Scroll progress line ---------- */
  const bar = document.createElement('div');
  bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => { bar.style.transform = `scaleX(${self.progress.toFixed(4)})`; } });

  /* ---------- Nav: transparent over hero, solid after ---------- */
  const nav = $('.nav');
  const fab = $('.call-fab');
  ScrollTrigger.create({
    start: () => innerHeight * 0.85,
    onEnter: () => { nav.classList.add('is-solid'); fab.classList.add('is-visible'); },
    onLeaveBack: () => { nav.classList.remove('is-solid'); fab.classList.remove('is-visible'); },
  });
  // keep the call button out of the way of the form and footer
  ScrollTrigger.create({
    trigger: '#zapitvane', start: 'top 85%',
    onEnter: () => fab.classList.add('is-away'),
    onLeaveBack: () => fab.classList.remove('is-away'),
  });
  let lastY = 0;
  ScrollTrigger.create({
    onUpdate: self => {
      const y = self.scroll();
      const far = innerHeight;
      if (!menu.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > far && y > lastY + 2);
      if (y < lastY - 2) nav.classList.remove('is-hidden');
      lastY = y;
    }
  });

  /* ---------- Back to top ---------- */
  const up = document.createElement('button');
  up.className = 'to-top'; up.type = 'button'; up.setAttribute('aria-label', 'Нагоре');
  up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(up);
  up.addEventListener('click', () => lenis ? lenis.scrollTo(0, { duration: 1.8 }) : window.scrollTo({ top: 0, behavior: 'smooth' }));
  ScrollTrigger.create({ start: () => innerHeight * 1.2, end: 'max',
    onToggle: self => up.classList.toggle('is-shown', self.isActive) });

  if (reduce) return;

  /* ---------- Images unveil as they enter (as on sunssite) ---------- */
  document.documentElement.classList.add('mo');
  const unveil = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); unveil.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .01 });
  $$('.cols figure, .rooms__img, .story, .num').forEach(el => { el.classList.add(el.matches('.num') ? 'mo-line' : 'mo-img'); unveil.observe(el); });

  /* ---------- Hero ---------- */
  if (ZOOM) {
    // after the intro: on scroll the words drift apart and the view slides away
    heroScroll = () => {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
        .to('.hero__parallax', { yPercent: 18 }, 0)
        .to(nameA, { xPercent: -14 }, 0)
        .to(nameB, { xPercent: 14 }, 0)
        .to('.hero__meta, .hero__bottom', { y: -60, duration: .45 }, 0);
    };
  } else
  gsap.to('.hero__parallax', {
    yPercent: 18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
  if (!ZOOM) gsap.to('.hero__content', {
    yPercent: -40, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true }
  });

  /* ---------- Headings: line by line ---------- */
  $$('.js-lines').forEach(h => {
    gsap.from($$('.ln > span', h), {
      yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: .1,
      scrollTrigger: { trigger: h, start: 'top 85%' }
    });
  });
  $$('.eyebrow.num, .lead, .chips, .wings, .amen, .places li, .info__grid li, .phones, .form, .maplink').forEach(el => {
    gsap.from(el, {
      y: 30, autoAlpha: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  /* ---------- Manifesto: words light up ---------- */
  $$('.js-words').forEach(p => {
    p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    gsap.to($$('.w', p), {
      opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  });

  /* ---------- Parallax images ---------- */
  $$('.js-parallax').forEach(el => {
    gsap.fromTo(el, { yPercent: -8 }, {
      yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
  // Pano opens up like a window
  gsap.fromTo('.pano', { '--ci': '8%' }, {
    '--ci': '0%', ease: 'none',
    scrollTrigger: { trigger: '.pano', start: 'top bottom', end: 'top 25%', scrub: true }
  });

  /* ---------- Water section ---------- */
  gsap.fromTo('.water__main', { '--cv': '100%' }, {
    '--cv': '0%', duration: 1.6, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.water__main', start: 'top 80%' }
  });
  gsap.from('.water__lens', {
    scale: .4, autoAlpha: 0, duration: 1.4, ease: 'expo.out', delay: .6,
    scrollTrigger: { trigger: '.water__main', start: 'top 80%' }
  });
  gsap.fromTo('.water__lens img', { yPercent: -10 }, {
    yPercent: 10, ease: 'none',
    scrollTrigger: { trigger: '.water', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  /* ---------- Ripple (desktop only) ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (hover: hover)', () => {
    const disp = $('#ripple feDisplacementMap');
    const turb = $('#ripple feTurbulence');
    const main = $('.js-ripple');
    const state = { s: 0, f: 0 };
    const apply = () => {
      disp.setAttribute('scale', state.s.toFixed(1));
      turb.setAttribute('baseFrequency', `${(0.008 + state.f * 0.002).toFixed(4)} ${(0.03 + state.f * 0.006).toFixed(4)}`);
    };
    const enter = () => { main.classList.add('is-rippling'); gsap.to(state, { s: 22, duration: 1.2, ease: 'power2.out', onUpdate: apply }); };
    const leave = () => gsap.to(state, { s: 0, duration: 1.2, ease: 'power2.out', onUpdate: apply, onComplete: () => main.classList.remove('is-rippling') });
    const drift = gsap.to(state, { f: 1, duration: 4, yoyo: true, repeat: -1, ease: 'sine.inOut', onUpdate: apply, paused: true });
    // decided from the real pointer position: mouseleave never fires when the page scrolls
    // under a still mouse or when a photo opens on top, and the water kept moving
    let px = -1, py = -1, on = false;
    const check = () => {
      const r = main.getBoundingClientRect();
      const over = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom && !document.querySelector('.lb.is-open');
      if (over === on) return;
      on = over;
      if (on) { enter(); drift.play(); } else { leave(); drift.pause(); }
    };
    const move = e => { px = e.clientX; py = e.clientY; check(); };
    const out = () => { px = py = -1; check(); };
    addEventListener('mousemove', move, { passive: true });
    document.addEventListener('mouseleave', out);
    const tick = () => { if (on || px >= 0) check(); };
    lenis ? lenis.on('scroll', tick) : addEventListener('scroll', tick, { passive: true });
    document.addEventListener('lightbox', check);
    return () => {
      removeEventListener('mousemove', move); document.removeEventListener('mouseleave', out);
      lenis ? lenis.off('scroll', tick) : removeEventListener('scroll', tick);
      document.removeEventListener('lightbox', check);
      main.classList.remove('is-rippling'); drift.kill();
    };
  });

  /* ---------- Horizontal gallery (desktop pin) ---------- */
  mm.add('(min-width: 901px)', () => {
    const track = $('.hscroll__track');
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.house__pin', start: 'top top', end: () => '+=' + dist(),
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
    $$('.hcard img').forEach(img => {
      gsap.fromTo(img, { scale: 1.12 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: img, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true }
      });
    });
  });

  /* ---------- Column galleries: columns drift at different speeds ---------- */
  mm.add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)' }, ctx => {
    const amp = ctx.conditions.desk ? [60, 220, 110] : [30, 120, 0];
    $$('.js-cols').forEach(g => {
      $$('.cols__col', g).forEach((col, k) => {
        gsap.fromTo(col, { y: amp[k] }, {
          y: -amp[k], ease: 'none',
          scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
      $$('figure', g).forEach(f => {
        gsap.fromTo(f.querySelector('img'), { scale: 1.15 }, {
          scale: 1, ease: 'none',
          scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom 40%', scrub: true }
        });
      });
    });
  });

  /* ---------- Outside: background drifts ---------- */
  gsap.fromTo('.outside__bg img', { yPercent: -10 }, {
    yPercent: 10, ease: 'none',
    scrollTrigger: { trigger: '.outside', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* ---------- Footer word ---------- */
  gsap.from('.footer__word', {
    yPercent: 40, autoAlpha: 0, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.footer', start: 'top 80%' }
  });

  /* ---------- Cursor "Виж" ---------- */
  const cursor = $('.cursor');
  if (matchMedia('(hover: hover)').matches) {
    const xTo = gsap.quickTo(cursor, 'x', { duration: .5, ease: 'power3' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: .5, ease: 'power3' });
    addEventListener('mousemove', e => { xTo(e.clientX); yTo(e.clientY); });
    $$('.hcard:not(.hcard--end), .cols figure').forEach(el => {
      el.addEventListener('mouseenter', () => gsap.to(cursor, { scale: 1, duration: .5, ease: 'expo.out' }));
      el.addEventListener('mouseleave', () => gsap.to(cursor, { scale: 0, duration: .4, ease: 'power3.out' }));
    });
  }
})();

/* ---------- Multi-step inquiry form (demo, does not send) ---------- */
(() => {
  const form = document.querySelector('.form');
  if (!form) return;
  const steps = [...form.querySelectorAll('.step')];
  const prev = form.querySelector('.js-prev');
  const next = form.querySelector('.js-next');
  const bar = form.querySelector('.form__progress span');
  const label = form.querySelector('.js-step');
  let i = 0;

  // sensible date defaults
  const from = form.querySelector('[name=from]'), to = form.querySelector('[name=to]');
  const today = new Date().toISOString().slice(0, 10);
  from.min = today; to.min = today;
  from.addEventListener('change', () => { to.min = from.value; if (to.value && to.value <= from.value) to.value = ''; });

  function valid(step) {
    let ok = true;
    step.querySelectorAll('[required]').forEach(f => {
      const bad = !f.value.trim();
      f.classList.toggle('is-invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    return ok;
  }
  function show(n) {
    steps.forEach((s, k) => s.classList.toggle('is-active', k === n));
    i = n;
    const done = n === steps.length - 1;
    bar.style.width = done ? '100%' : `${((n + 1) / (steps.length - 1)) * 100}%`;
    label.textContent = done ? '✓' : n + 1;
    form.querySelector('.form__step-label').style.visibility = done ? 'hidden' : '';
    prev.hidden = n === 0 || done;
    next.hidden = done;
    next.textContent = n === steps.length - 2 ? 'Изпрати запитване' : 'Напред';
  }
  next.addEventListener('click', () => { if (valid(steps[i])) show(i + 1); });
  prev.addEventListener('click', () => show(i - 1));
  form.addEventListener('input', e => e.target.classList.remove('is-invalid'));
  form.addEventListener('submit', e => e.preventDefault());
  show(0);

  // hero booking bar: carries the dates and guests into the inquiry form
  const book = document.querySelector('.book');
  if (book) {
    const bf = book.querySelector('[name=from]'), bt = book.querySelector('[name=to]');
    bf.min = today; bt.min = today;
    bf.addEventListener('change', () => { bt.min = bf.value; if (bt.value && bt.value <= bf.value) bt.value = ''; });
    book.addEventListener('submit', e => {
      e.preventDefault();
      from.value = bf.value; to.min = bf.value || today; to.value = bt.value;
      form.querySelector('[name=guests]').value = book.querySelector('[name=guests]').value;
      show(bf.value && bt.value ? 1 : 0);
      document.querySelector('.nav a[href="#zapitvane"]').click();
    });
  }
})();

/* ---------- Lightbox: photos open over a soft blur ---------- */
(() => {
  const items = [...document.querySelectorAll('.hcard:not(.hcard--end), .cols figure, .rooms__img, .story')]
    .filter(f => f.querySelector('img'));
  if (!items.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Снимка');
  box.innerHTML = `
    <div class="lb__bg"></div>
    <figure class="lb__fig"><img class="lb__img" alt=""><figcaption class="lb__cap"></figcaption></figure>
    <button class="lb__btn lb__close" type="button" aria-label="Затвори"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="lb__btn lb__prev" type="button" aria-label="Предишна"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="lb__btn lb__next" type="button" aria-label="Следваща"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
    <p class="lb__count"></p>`;
  document.body.appendChild(box);
  const img = box.querySelector('.lb__img'), cap = box.querySelector('.lb__cap'), count = box.querySelector('.lb__count'), fig = box.querySelector('.lb__fig');
  let i = -1, open = false, lastFocus = null;

  const captionOf = f => {
    const c = f.querySelector('figcaption, .hcard__cap, h3, p');
    return (c ? c.textContent : f.querySelector('img').alt || '').replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '');
  };
  function fill(k) {
    i = (k + items.length) % items.length;
    const src = items[i].querySelector('img');
    img.src = src.currentSrc || src.src; img.alt = src.alt || '';
    cap.textContent = captionOf(items[i]);
    count.textContent = `${i + 1} / ${items.length}`;
  }
  // the photo grows out of its place on the page
  function show(k) {
    lastFocus = document.activeElement;
    fill(k); open = true;
    gsap.to('.cursor', { scale: 0, duration: .3 });
    window.__lenis && window.__lenis.stop();
    box.classList.add('is-open');
    document.dispatchEvent(new Event('lightbox'));
    const from = items[i].querySelector('img').getBoundingClientRect();
    const go = () => {
      const to = img.getBoundingClientRect();
      gsap.set(box.querySelectorAll('.lb__btn, .lb__count, .lb__cap'), { autoAlpha: 0 });
      gsap.fromTo('.lb__bg', { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, ease: 'power2.out' });
      if (!reduce && to.width) gsap.fromTo(img, {
        x: from.left + from.width / 2 - (to.left + to.width / 2), y: from.top + from.height / 2 - (to.top + to.height / 2),
        scaleX: from.width / to.width, scaleY: from.height / to.height
      }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .9, ease: 'expo.out' });
      gsap.to(box.querySelectorAll('.lb__btn, .lb__count, .lb__cap'), { autoAlpha: 1, duration: .5, delay: .35 });
      box.querySelector('.lb__close').focus({ preventScroll: true });
    };
    img.complete ? go() : img.addEventListener('load', go, { once: true });
  }
  function hide() {
    if (!open) return; open = false;
    const to = items[i].querySelector('img').getBoundingClientRect(), now = img.getBoundingClientRect();
    gsap.to(box.querySelectorAll('.lb__btn, .lb__count, .lb__cap'), { autoAlpha: 0, duration: .2 });
    gsap.to('.lb__bg', { autoAlpha: 0, duration: .5, ease: 'power2.inOut' });
    const onScreen = to.bottom > 0 && to.top < innerHeight;
    gsap.to(img, onScreen && !reduce ? {
      x: to.left + to.width / 2 - (now.left + now.width / 2), y: to.top + to.height / 2 - (now.top + now.height / 2),
      scaleX: to.width / now.width, scaleY: to.height / now.height, duration: .6, ease: 'expo.inOut'
    } : { autoAlpha: 0, duration: .3 }, );
    gsap.delayedCall(onScreen && !reduce ? .6 : .35, () => {
      box.classList.remove('is-open'); gsap.set(img, { clearProps: 'all' });
      document.dispatchEvent(new Event('lightbox'));
      window.__lenis && window.__lenis.start();
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    });
  }
  function step(d) {
    gsap.to(fig, { autoAlpha: 0, x: -30 * d, duration: .22, ease: 'power2.in', onComplete: () => {
      fill(i + d);
      const go = () => gsap.fromTo(fig, { autoAlpha: 0, x: 30 * d }, { autoAlpha: 1, x: 0, duration: .45, ease: 'expo.out' });
      img.complete ? go() : img.addEventListener('load', go, { once: true });
    } });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-gallery]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    window.__closeMenu && window.__closeMenu();
    show(0);
  }, true);
  items.forEach((f, k) => { f.style.cursor = f.style.cursor || ''; f.addEventListener('click', () => show(k)); });
  box.querySelector('.lb__close').addEventListener('click', hide);
  box.querySelector('.lb__bg').addEventListener('click', hide);
  box.querySelector('.lb__prev').addEventListener('click', () => step(-1));
  box.querySelector('.lb__next').addEventListener('click', () => step(1));
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') hide();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  // swipe on phones
  let sx = 0;
  box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
})();
