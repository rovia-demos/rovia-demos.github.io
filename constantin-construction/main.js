(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => matchMedia('(max-width: 900px)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* hauteur d'écran : mesurée une fois ; au doigt on ne recalcule qu'au changement de largeur,
     à la souris (fenêtre redimensionnée) on suit aussi la hauteur pour éviter une bande sous le hero */
  let H = innerHeight, lastW = innerWidth, lastH = innerHeight;
  const onWidth = [];
  addEventListener('resize', () => {
    if (innerWidth === lastW && (!fine || innerHeight === lastH)) return;
    lastW = innerWidth; lastH = innerHeight; H = innerHeight;
    document.documentElement.style.setProperty('--vh', H / 100 + 'px');
    onWidth.forEach(f => f());
  });

  /* ---------- en-tête ---------- */
  const top = $('#top');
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

  /* ---------- titres : mots qui montent ---------- */
  $$('.sec-t').forEach(h => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(' '); return; }
          const w = document.createElement('span'), s = document.createElement('span');
          w.className = 'w'; s.textContent = t; s.style.setProperty('--i', i++); w.append(s); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    h.setAttribute('aria-label', h.textContent);
    walk(h);
    $$('.w', h).forEach(w => w.setAttribute('aria-hidden', 'true'));
  });

  /* ---------- apparitions : déclenchées un peu avant l'entrée à l'écran ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px 12% 0px' });
  $$('.reveal, .sec-t, .sf__img, .g__b').forEach(el => io.observe(el));

  /* ---------- effets liés au défilement (une seule boucle) ---------- */
  const fx = [];
  let ticking = false;
  const runFx = () => { ticking = false; fx.forEach(f => f()); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(runFx); } }, { passive: true });
  onWidth.push(runFx);
  const clamp = v => Math.max(0, Math.min(1, v));

  // en-tête opaque après le hero
  fx.push(() => top.classList.toggle('is-solid', scrollY > 60));

  // sécurité : tout ce qui est à l'écran ou déjà dépassé s'affiche, même après un défilement très rapide
  let pending = $$('.reveal, .sec-t, .sf__img, .g__b');
  fx.push(() => {
    if (!pending.length) return;
    pending = pending.filter(el => {
      if (el.classList.contains('is-in')) return false;
      if (el.getBoundingClientRect().top < H * 1.1) { el.classList.add('is-in'); io.unobserve(el); return false; }
      return true;
    });
  });

  // phrase d'intro : les mots s'allument au défilement
  $$('[data-words]').forEach(el => {
    const words = el.textContent.trim().split(/[ \t\n]+/); // garde les espaces insécables (« Marseille : »)
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => `<span class="wd" aria-hidden="true">${w}</span>`).join(' ');
    const spans = $$('.wd', el);
    if (reduce) return;
    fx.push(() => {
      const r = el.getBoundingClientRect();
      const p = clamp((H * 0.88 - r.top) / (r.height + H * 0.35));
      const k = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < k));
    });
  });

  // grands mots en filigrane des savoir-faire : glissent doucement
  if (!reduce) $$('.sf__n').forEach(n => {
    const b = n.closest('.sf__b');
    fx.push(() => {
      const r = b.getBoundingClientRect();
      if (r.bottom < -200 || r.top > H + 200) return;
      n.style.setProperty('--sx', ((r.top + r.height / 2 - H / 2) * -0.18).toFixed(1) + 'px');
    });
  });

  // frise : la ligne avance avec le défilement
  const frise = $('#frise'), steps = $$('.frise__s');
  if (frise && !reduce) fx.push(() => {
    const r = frise.getBoundingClientRect();
    const p = clamp((H * 0.8 - r.top) / (r.height + H * 0.2));
    frise.style.setProperty('--p', p.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('is-on', p >= (mobile() ? i / steps.length : i / (steps.length - 1)) - 0.001));
  });

  // avis : un avis à la fois, le suivant arrive en grand pendant le défilement
  const rv = $('#avis'), items = $$('.rv__item'), rvI = $('#rv-i'), rvBar = $('#rv-bar');
  if (rv && !reduce) {
    let cur = -1;
    fx.push(() => {
      const r = rv.getBoundingClientRect();
      const total = rv.offsetHeight - H;
      const p = clamp(-r.top / total);
      const idx = Math.min(items.length - 1, Math.floor(p * items.length));
      if (idx === cur) return;
      cur = idx;
      items.forEach((it, i) => { it.classList.toggle('is-on', i === idx); it.classList.toggle('is-past', i < idx); });
      rvI.textContent = String(idx + 1).padStart(2, '0');
      rvBar.style.width = (idx + 1) / items.length * 100 + '%';
    });
  }

  runFx();

  /* ---------- compteur de la note ---------- */
  $$('[data-count]').forEach(el => {
    if (reduce) return;
    const end = parseFloat(el.dataset.count);
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now();
      const step = t => { const p = Math.min(1, (t - t0) / 1400), k = 1 - Math.pow(1 - p, 3); el.textContent = (end * k).toFixed(1).replace('.', ','); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.5 }).observe(el);
  });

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
