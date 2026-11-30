(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => matchMedia('(max-width: 900px)').matches;

  /* hauteur d'écran mesurée au chargement ; recalcul seulement si la largeur change */
  let H = innerHeight, lastW = innerWidth;
  const onWidth = [];
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth; H = innerHeight;
    document.documentElement.style.setProperty('--vh', H / 100 + 'px');
    onWidth.forEach(f => f());
  });

  /* ---------- en-tête ---------- */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('is-solid', scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const burger = $('.burger');
  const setMenu = open => {
    top.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    $('.burger__t').textContent = open ? 'Fermer' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!top.classList.contains('is-open')));
  $$('#nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('is-open')) { setMenu(false); burger.focus(); } });

  /* ---------- vidéo du hero (une seule source chargée, selon l'écran) ---------- */
  const vid = $('.hero__video');
  if (vid && !reduce) {
    vid.src = matchMedia('(max-width: 767px)').matches ? vid.dataset.srcM : vid.dataset.srcD;
    vid.addEventListener('playing', () => vid.classList.add('is-on'), { once: true });
    const tryPlay = () => vid.play().catch(() => {});
    tryPlay();
    new IntersectionObserver(([e]) => { e.isIntersecting ? tryPlay() : vid.pause(); }).observe(vid);
  }

  /* ---------- apparitions : déclenchées avant l'entrée à l'écran ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px 15% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- avant / après ---------- */
  const pairs = [
    { k: 'soutenement', a: 'Après : mur de soutènement en pierre et terrasse de jardin', c: 'Un talus qui s’éboulait, tenu par un mur en pierre : le jardin gagne une vraie terrasse.' },
    { k: 'terrasse', a: 'Après : terrasse en dalles de pierre devant la maison', c: 'Une cour en terre battue devenue une terrasse dallée, de plain-pied avec la maison.' },
    { k: 'muret', a: 'Après : muret enduit avec chaperon et portail', c: 'Un vieux grillage rouillé remplacé par un muret enduit, coiffé d’un chaperon en pierre.' }
  ];
  const viewer = $('.ba__viewer'), range = $('.ba__range');
  const imA = $('.ba__after'), imB = $('.ba__before'), cap = $('.ba__cap');
  const setPos = v => { v = Math.max(0, Math.min(100, v)); viewer.style.setProperty('--pos', v + '%'); range.value = v; };
  range.addEventListener('input', () => setPos(+range.value));
  let drag = false;
  const fromX = x => { const r = viewer.getBoundingClientRect(); setPos((x - r.left) / r.width * 100); };
  viewer.addEventListener('pointerdown', e => { drag = true; viewer.setPointerCapture(e.pointerId); fromX(e.clientX); });
  viewer.addEventListener('pointermove', e => { if (drag) fromX(e.clientX); });
  ['pointerup', 'pointercancel'].forEach(t => viewer.addEventListener(t, () => { drag = false; }));
  const src = (k, s) => ({ src: `img/${k}-${s}-1600.webp`, srcset: `img/${k}-${s}-900.webp 900w, img/${k}-${s}-1600.webp 1600w` });
  $$('.ba__tabs button').forEach(b => b.addEventListener('click', () => {
    const p = pairs[+b.dataset.i];
    $$('.ba__tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    viewer.classList.add('is-loading');
    const A = src(p.k, 'apres'), B = src(p.k, 'avant');
    Promise.all([A, B].map(o => { const im = new Image(); im.sizes = imA.sizes; im.srcset = o.srcset; im.src = o.src; return im.decode().catch(() => {}); }))
      .then(() => { Object.assign(imA, A); imA.alt = p.a; Object.assign(imB, B); cap.textContent = p.c; viewer.classList.remove('is-loading'); setPos(50); });
  }));
  if (!reduce) {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now();
      const step = t => { const p = Math.min(1, (t - t0) / 1700); if (drag) return; setPos(50 + Math.sin(p * Math.PI * 2) * 16 * (1 - p)); if (p < 1) requestAnimationFrame(step); };
      setTimeout(() => requestAnimationFrame(step), 400);
    }, { threshold: 0.6 }).observe(viewer);
  }

  /* ---------- frise : la ligne avance avec le défilement ---------- */
  const frise = $('#frise'), steps = $$('.frise__s');
  if (frise && !reduce) {
    let ticking = false;
    const upd = () => {
      ticking = false;
      const r = frise.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (H * 0.78 - r.top) / (r.height + H * 0.2)));
      frise.style.setProperty('--p', p.toFixed(3));
      steps.forEach((s, i) => s.classList.toggle('is-on', p >= (mobile() ? i / steps.length : i / (steps.length - 1)) - 0.001));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    onWidth.push(upd);
    upd();
  }

  /* ---------- galerie : plus de photos sur mobile + visionneuse ---------- */
  const gal = $('#gal');
  $('#more-gal').addEventListener('click', () => {
    gal.classList.add('is-all');
    const next = $$('.g', gal)[4];
    if (next) next.querySelector('button').focus({ preventScroll: true });
  });
  const lb = $('#lb'), lbFig = $('#lb-fig'), lbCap = $('#lb-cap');
  let cur = 0, list = [];
  const show = i => {
    cur = (i + list.length) % list.length;
    const b = list[cur], big = new Image();
    big.src = b.dataset.full; big.alt = b.querySelector('img').alt;
    lbFig.replaceChildren(big);
    lbCap.textContent = b.parentElement.querySelector('p').textContent;
  };
  gal.addEventListener('click', e => {
    const b = e.target.closest('.g__b'); if (!b) return;
    list = $$('.g__b', gal).filter(x => x.offsetParent !== null);
    show(list.indexOf(b)); lb.showModal();
  });
  $('.lb__x').addEventListener('click', () => lb.close());
  $('.lb__prev').addEventListener('click', () => show(cur - 1));
  $('.lb__next').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target === lbFig) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); tx = null; });

  /* ---------- formulaire (démo : aucune donnée envoyée) ---------- */
  const form = $('#form'), type = $('#f-type');
  $$('[data-type]').forEach(a => a.addEventListener('click', () => { type.value = a.dataset.type; }));
  const ph = $('#f-ph'), thumbs = $('#thumbs');
  ph.addEventListener('change', () => {
    thumbs.replaceChildren(...[...ph.files].slice(0, 8).map(f => {
      const li = document.createElement('li'), im = document.createElement('img');
      im.src = URL.createObjectURL(f); im.alt = f.name; li.append(im); return li;
    }));
    const n = ph.files.length;
    $('.drop__t').textContent = n ? `${n} photo${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}` : 'Ajouter des photos de votre extérieur';
  });
  const req = ['#f-type', '#f-ville', '#f-nom', '#f-tel'].map(s => $(s));
  req.forEach(el => el.addEventListener('input', () => el.classList.remove('is-bad')));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = req.filter(el => !el.value.trim() || (el.id === 'f-tel' && el.value.replace(/\D/g, '').length < 9));
    req.forEach(el => el.classList.toggle('is-bad', bad.includes(el)));
    $('#form-err').hidden = !bad.length;
    if (bad.length) { bad[0].focus(); return; }
    form.hidden = true;
    const done = $('#done'); done.hidden = false; done.focus();
  });

  /* ---------- barre de contact mobile ---------- */
  const mbar = $('#mbar'), ctas = $('#hero-ctas');
  new IntersectionObserver(([e]) => {
    mbar.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(ctas);
})();
