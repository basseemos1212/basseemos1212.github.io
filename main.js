(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  const html = document.documentElement;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------- language ---------- */
  function setLang(l) {
    html.lang = l; html.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent = el.dataset[l]; });
    renderArchive(l);
    localStorage.setItem('bo-lang', l);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  document.querySelector('.lang').addEventListener('click', () => setLang(html.lang === 'ar' ? 'en' : 'ar'));

  /* ---------- archive + animated project cards ---------- */
  const list = document.getElementById('archive');
  function renderArchive(l) {
    list.innerHTML = '';
    (window.PROJECTS || []).forEach((p, i) => {
      const li = document.createElement('li');
      li.dataset.i = i;
      li.innerHTML = `<time>${p.y}</time><h3></h3><p></p><span class="tag"></span><div class="stack"></div>`;
      li.querySelector('h3').textContent = p[l][0];
      li.querySelector('p').textContent = p[l][1];
      li.querySelector('.tag').textContent = p.tag[l === 'ar' ? 1 : 0];
      fillStack(li.querySelector('.stack'), p, l);
      list.appendChild(li);
    });
  }

  // the project's tools as chips: the shared stack first, then what is particular to this project
  // (marked .own). Plain strings read the same in both languages; pairs are [English, Arabic].
  function fillStack(box, p, l) {
    box.innerHTML = '';
    const common = window.STACK_COMMON || [];
    const own = (p.stack || []).filter(s => !common.includes(s));
    [...common.map(s => [s, false]), ...own.map(s => [s, true])].forEach(([s, isOwn], i) => {
      const chip = document.createElement('span');
      chip.textContent = Array.isArray(s) ? s[l === 'ar' ? 1 : 0] : s;
      chip.style.setProperty('--i', i);
      if (isOwn) chip.className = 'own';
      box.appendChild(chip);
    });
  }

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<canvas width="680" height="440"></canvas><div class="chips"></div><b></b>';
  document.body.appendChild(card);
  const cv = card.querySelector('canvas'), cx = cv.getContext('2d');
  const chips = card.querySelector('.chips');
  let active = null, raf = 0, t0 = 0;

  list.addEventListener('pointerover', e => {
    const li = e.target.closest('li'); if (!li) return;
    const next = window.PROJECTS[li.dataset.i];
    if (next !== active) {
      // a new project: the chips drop in again, one after another
      fillStack(chips, next, html.lang === 'ar' ? 'ar' : 'en');
      card.style.setProperty('--hue', next.hue);
      chips.classList.remove('play'); void chips.offsetWidth; chips.classList.add('play');
    }
    active = next;
    card.querySelector('b').textContent = active[html.lang === 'ar' ? 'ar' : 'en'][0];
    card.classList.add('on');
    if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(draw); }
  });
  list.addEventListener('pointerleave', () => { card.classList.remove('on'); active = null; });
  list.addEventListener('pointermove', e => { card.style.left = e.clientX + 'px'; card.style.top = e.clientY + 'px'; });

  // each motif is a small looping film made from the project's own idea
  function draw(now) {
    if (!active) { raf = 0; return; }
    const t = (now - t0) / 1000, W = cv.width, H = cv.height, h = active.hue;
    const g = cx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, `hsl(${h} 45% 9%)`); g.addColorStop(1, `hsl(${h + 30} 35% 4%)`);
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const glow = `hsl(${h} 90% 62%)`;
    cx.lineWidth = 2;

    if (active.motif === 'route') {
      // a delivery / trip route being driven
      cx.strokeStyle = `hsl(${h} 30% 30%)`; cx.setLineDash([10, 10]);
      cx.beginPath(); const path = x => H * .55 + Math.sin(x / 90 + 1) * 70 + Math.sin(x / 37) * 18;
      for (let x = 30; x <= W - 30; x += 6) x === 30 ? cx.moveTo(x, path(x)) : cx.lineTo(x, path(x));
      cx.stroke(); cx.setLineDash([]);
      const k = (t * .22) % 1, px = 30 + k * (W - 60);
      cx.strokeStyle = glow; cx.beginPath();
      for (let x = 30; x <= px; x += 6) x === 30 ? cx.moveTo(x, path(x)) : cx.lineTo(x, path(x));
      cx.stroke();
      [30, W - 30].forEach(x => { cx.fillStyle = glow; cx.beginPath(); cx.arc(x, path(x), 7, 0, 7); cx.fill(); });
      cx.shadowBlur = 30; cx.shadowColor = glow; cx.fillStyle = '#fff';
      cx.beginPath(); cx.arc(px, path(px), 9, 0, 7); cx.fill(); cx.shadowBlur = 0;
    } else if (active.motif === 'grid') {
      // product tiles arriving in a store
      const c = 6, r = 3, s = 74, gx = (W - c * s) / 2, gy = 60;
      for (let i = 0; i < c * r; i++) {
        const a = Math.max(0, Math.min(1, (t * 1.4 - i * .09) % 4));
        const x = gx + (i % c) * s, y = gy + Math.floor(i / c) * s + (1 - a) * 30;
        cx.globalAlpha = a; cx.strokeStyle = i % 5 === 0 ? glow : `hsl(${h} 25% 40%)`;
        cx.strokeRect(x + 6, y + 6, s - 12, s - 12);
        cx.fillStyle = `hsl(${h} 40% ${12 + (i % 3) * 4}%)`; cx.fillRect(x + 12, y + 12, s - 24, s - 34);
      }
      cx.globalAlpha = 1;
    } else if (active.motif === 'bars') {
      // an investment curve
      const n = 14, bw = (W - 80) / n;
      for (let i = 0; i < n; i++) {
        const v = (.25 + i / n * .6 + Math.sin(t * 2 + i) * .05) * (H - 120);
        cx.fillStyle = i === n - 1 ? glow : `hsl(${h} 30% ${20 + i * 1.5}%)`;
        cx.fillRect(40 + i * bw + 6, H - 50 - v, bw - 12, v);
      }
    } else if (active.motif === 'gate') {
      // cars passing a highway gate
      for (let lane = 0; lane < 4; lane++) {
        const y = 80 + lane * 80; cx.strokeStyle = `hsl(${h} 20% 22%)`; cx.beginPath(); cx.moveTo(0, y + 40); cx.lineTo(W, y + 40); cx.stroke();
        for (let k = 0; k < 3; k++) {
          const x = ((t * (90 + lane * 30) + k * 260 + lane * 70) % (W + 120)) - 60;
          const passed = x > W / 2; cx.fillStyle = passed ? glow : `hsl(${h} 20% 45%)`;
          cx.fillRect(x, y + 10, 46, 18);
        }
      }
      cx.fillStyle = glow; cx.fillRect(W / 2 - 2, 50, 4, H - 100);
    } else {
      // pulse: notifications, bookings, messages arriving
      for (let k = 0; k < 4; k++) {
        const p = ((t * .5 + k / 4) % 1);
        cx.strokeStyle = `hsla(${h} 90% 62% / ${1 - p})`;
        cx.beginPath(); cx.arc(W / 2, H / 2 - 10, 20 + p * 190, 0, 7); cx.stroke();
      }
      cx.shadowBlur = 40; cx.shadowColor = glow; cx.fillStyle = glow;
      cx.beginPath(); cx.arc(W / 2, H / 2 - 10, 14, 0, 7); cx.fill(); cx.shadowBlur = 0;
    }
    raf = requestAnimationFrame(draw);
  }

  /* ---------- start ---------- */
  setLang(localStorage.getItem('bo-lang') || 'en');

  // play the real-work clips only while they are on screen
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target; if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .2 });
  document.querySelectorAll('.proof video').forEach(v => io.observe(v));

  if (reduce || !window.gsap) { document.querySelector('.bars')?.remove(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ lerp: .085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); lenis.scrollTo(a.getAttribute('href'), { duration: 1.6 });
  }));

  // opening: the letterbox opens and the name rises
  gsap.timeline({ delay: .2 })
    .to('.bars .top', { yPercent: -100, duration: 1.6, ease: 'expo.inOut' }, 0)
    .to('.bars .bottom', { yPercent: 100, duration: 1.6, ease: 'expo.inOut' }, 0)
    .from('#s1 .shot', { scale: 1.14, duration: 2.4, ease: 'expo.out' }, .3)
    .from('#s1 .title span', { yPercent: 100, opacity: 0, stagger: .12, duration: 1.2, ease: 'expo.out' }, .9)
    .from('#s1 .role, #s1 .lead, #s1 .stats > div, #s1 .hint', { y: 24, opacity: 0, stagger: .08, duration: 1, ease: 'power3.out' }, 1.2)
    .add(() => document.querySelector('.bars').remove());

  // each scene: the camera slowly travels while you scroll; video scenes scrub instead
  document.querySelectorAll('.scene').forEach(sec => {
    const shot = sec.querySelector('.shot');
    const img = shot.querySelector('img');
    const copy = sec.querySelector('.copy');
    const n = +sec.dataset.scene;
    const dir = n % 2 ? 1 : -1;

    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true } });
    // kept small: every extra percent of zoom enlarges the 1080p footage and softens it
    tl.fromTo(shot, { scale: 1.06, xPercent: 1 * dir }, { scale: 1, xPercent: -1 * dir, ease: 'none' }, 0);
    // until the film exists, the start frame dissolves into the end frame of the same shot
    const end = shot.querySelector('.end');
    if (end) tl.to(end, { opacity: 1, duration: .45, ease: 'sine.inOut' }, .15);
    if (n !== 1) {
      tl.from(copy.children, { y: 60, opacity: 0, stagger: .05, duration: .25, ease: 'power2.out' }, .05);
    } else {
      tl.to('#s1 .copy, #s1 .stats, #s1 .hint', { y: -80, opacity: 0, duration: .3, ease: 'power1.in' }, .55);
    }
    tl.to(shot, { opacity: .25, duration: .2, ease: 'none' }, .8);

    // when Bassem drops media/N-name.mp4 in, the still becomes a scrubbed film
    const src = img && img.dataset.video;
    // the whole clip is loaded into memory first, so scrubbing can seek to any frame on any host
    // phones: seeking a video on every touch-scroll stutters, so the film plays by itself while its scene is on screen
    if (src && phone) {
      const v = document.createElement('video');
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto', poster: img.src });
      v.addEventListener('loadeddata', () => { img.replaceWith(v); end && end.remove(); }, { once: true });
      v.addEventListener('error', () => {}, { once: true });
      v.src = src; v.load();
      new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(),
        { rootMargin: '-25% 0px -25% 0px' }).observe(sec);
    } else if (src) fetch(src).then(r => {
      if (!r.ok || !(r.headers.get('content-type') || '').includes('video')) return null;
      return r.blob();
    }).then(blob => {
      if (!blob) return;
      const v = document.createElement('video');
      Object.assign(v, { src: URL.createObjectURL(blob), muted: true, playsInline: true, preload: 'auto' });
      if (!img.classList.contains('blurbg')) v.poster = img.src;
      img.replaceWith(v); end && end.remove();
      const seek = s => { const d = v.duration; if (d) v.currentTime = Math.min(d - .05, s.progress * d); };
      const st = ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: seek, onRefresh: seek });
      // metadata may arrive after the visitor has already scrolled into or past the scene
      v.addEventListener('loadedmetadata', () => seek(st));
    }).catch(() => {});

    ScrollTrigger.create({ trigger: sec, start: 'top center', end: 'bottom center',
      onToggle: s => s.isActive && document.querySelectorAll('.strip a').forEach(a => a.classList.toggle('on', +a.dataset.n === n)) });
  });

  // plain sections
  ScrollTrigger.batch('.archive li', { onEnter: els => gsap.from(els, { y: 40, opacity: 0, stagger: .05, duration: .9, ease: 'power3.out' }), once: true });
  gsap.from('.sec-head > *', { scrollTrigger: { trigger: '.work', start: 'top 70%' }, y: 50, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out' });
  gsap.to('.road', { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.journey', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  // skills: each group's tools rise in turn as the row reaches the screen
  document.querySelectorAll('.kit').forEach(kit => gsap.from(kit.querySelectorAll('h3, li'), {
    scrollTrigger: { trigger: kit, start: 'top 85%' }, y: 26, opacity: 0, stagger: .035, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity' }));
  gsap.from('.road li', { scrollTrigger: { trigger: '.road', start: 'top 80%' }, y: 40, opacity: 0, stagger: .14, duration: 1, ease: 'power3.out' });
})();
