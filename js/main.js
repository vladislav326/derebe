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
  gsap.set(heroImg, { scale: ZOOM ? zoomScale() + .12 : 1.3 });
  if (!ZOOM) gsap.set('.hero__title .ln > span, .hero__eyebrow span', { yPercent: 110 });
  gsap.set('.hero__bottom', { autoAlpha: 0, y: 20 });
  gsap.set('.nav', { yPercent: -100, autoAlpha: 0 });

  // Zoom hero: the name starts as one line in the middle, then each word travels to its corner
  const nameA = $('.hn--a'), nameB = $('.hn--b');
  let spread = 0;
  function nameStart() {
    gsap.set([nameA, nameB], { x: 0, y: 0, scale: 1 });
    const fs = parseFloat(getComputedStyle($('.hero__name')).fontSize);
    const ra = nameA.getBoundingClientRect(), rb = nameB.getBoundingClientRect();
    const s = Math.min(.82, (portrait() ? 40 : Math.min(84, innerWidth * .056)) / fs);
    const gap = fs * s * .28, W = s * (ra.width + rb.width) + gap;
    const cx = innerWidth / 2, cy = innerHeight / 2 + (portrait() ? 40 : 60);
    spread = Math.min(innerWidth * .06, 90);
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
      .to('.intro__bg', { scale: 1.02, duration: 3.2, ease: 'power1.out' }, 0)
      .from('.intro__foot', { autoAlpha: 0, duration: 1 }, 1.2);

    if (ZOOM) intro.timeScale(1.7);
    Promise.all([imgReady, fontsReady, new Promise(r => intro.eventCallback('onComplete', r))])
      .then(reveal);

    // Part 2: the mist parts, a window opens onto the clear view, then fills the screen
    function reveal() {
      const tl = gsap.timeline({ onComplete: finishIntro });
      if (ZOOM) {
        // one continuous move: window opens on the pool, the camera pulls all the way back, then the page appears
        tl.to('.mark--intro', { autoAlpha: 0, y: -24, scale: .9, duration: .45, ease: 'power3.in' })
          .to('.intro__foot', { autoAlpha: 0, duration: .5 }, '<')
          .addLabel('open', '-=.2')
          .to(nameA, { x: '-=' + spread, duration: .9, ease: 'power3.inOut' }, 'open')
          .to(nameB, { x: '+=' + spread, duration: .9, ease: 'power3.inOut' }, 'open')
          .to('.hero__media', { ...windowClip(), duration: .9, ease: 'expo.out' }, 'open')
          .to(heroImg, { scale: zoomScale(), duration: .9, ease: 'power2.out' }, 'open')
          .addLabel('go', '-=.15')
          .to('.hero__media', { '--ct': '0%', '--cx': '0%', duration: 1.5, ease: 'expo.inOut' }, 'go')
          .to('.hero__media', { '--cr': '0px', duration: 1.3, ease: 'power3.inOut' }, 'go')
          .to(heroImg, { scale: 1, duration: 3.2, ease: 'power2.inOut' }, 'go')
          .to([nameA, nameB], { x: 0, y: 0, scale: 1, duration: 2, ease: 'expo.inOut' }, 'go+=.1')
          .to('.intro__bg, .intro__mist', { autoAlpha: 0, duration: 1.2, ease: 'power2.inOut' }, 'go+=.3')
          .to('.hero__shade', { autoAlpha: 1, duration: 1.6, ease: 'power1.inOut' }, 'go+=1')
          .to('.hero__meta', { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 'go+=2')
          .to('.hero__bottom', { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out' }, 'go+=2.2')
          .to('.nav', { yPercent: 0, autoAlpha: 1, duration: 1, ease: 'expo.out' }, 'go+=2.3');
        return;
      }
      tl.to('.intro__center', { autoAlpha: 0, y: -30, scale: .96, duration: .8, ease: 'power3.in' })
        .to('.intro__foot', { autoAlpha: 0, duration: .5 }, '<')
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

  if (reduce) return;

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
  $$('.eyebrow.num, .lead, .chips, .wings, .amen, .places li, .phones, .form, .maplink').forEach(el => {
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
    main.addEventListener('mouseenter', () => { enter(); drift.play(); });
    main.addEventListener('mouseleave', () => { leave(); drift.pause(); });
    return () => { main.classList.remove('is-rippling'); drift.kill(); };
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
