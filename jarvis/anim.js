/* Couche d'animation des pages Jarvis (29/11/2026). Voir anim.css. */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* 1. Titres découpés en lettres (le texte reste lisible pour les lecteurs d'écran) */
  function splitText(el) {
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const word = document.createElement('span');
            word.className = 'word';
            [...part].forEach(ch => {
              const c = document.createElement('span');
              c.className = 'char';
              c.textContent = ch;
              c.style.setProperty('--i', i++);
              word.appendChild(c);
            });
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      });
    };
    walk(el);
  }
  if (!reduce) $$('[data-split]').forEach(splitText);

  /* 2. Apparition au défilement ; le haut de page apparaît tout de suite */
  const reveal = el => el.classList.add('in');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal]').forEach(el => { if (el.closest('.entete')) requestAnimationFrame(() => reveal(el)); else io.observe(el); });
  } else {
    $$('[data-reveal]').forEach(reveal);
  }

  /* 3. Barre de progression */
  const progress = $('#progress');
  if (progress) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max, 0, 1) : 0})`;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 4. Boutons magnétiques */
  if (finePointer && !reduce) {
    $$('.bouton').forEach(el => {
      const inner = $('.mag-inner', el);
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * .18;
        const y = (e.clientY - r.top - r.height / 2) * .18;
        el.style.transform = `translate(${x}px, ${y}px)`;
        if (inner) inner.style.transform = `translate(${x * .35}px, ${y * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; if (inner) inner.style.transform = ''; });
    });
  }

  /* 5. Grille de points derrière le titre, qui ondule et s'écarte du pointeur */
  const gc = $('#grille');
  if (gc) {
    const g = gc.getContext('2d', { alpha: true });
    let gw = 0, gh = 0, dots = [];
    const mouse = { x: -9999, y: -9999 };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      gw = gc.clientWidth; gh = gc.clientHeight;
      gc.width = gw * dpr; gc.height = gh * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const gap = innerWidth < 700 ? 30 : 38;
      for (let x = gap / 2; x < gw; x += gap)
        for (let y = gap / 2; y < gh; y += gap)
          dots.push({ x, y, r: Math.random() < .12 ? 1.8 : 1, phase: Math.random() * 7 });
    };
    size();
    window.addEventListener('resize', size);
    const parent = gc.parentElement;
    parent.addEventListener('pointermove', e => {
      const r = gc.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    parent.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    const still = () => {
      g.clearRect(0, 0, gw, gh);
      dots.forEach(d => { g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fillStyle = 'rgba(183,156,255,.18)'; g.fill(); });
    };
    if (reduce) still();
    else (function draw(t) {
      g.clearRect(0, 0, gw, gh);
      for (const d of dots) {
        const wave = Math.sin(t * .0008 + d.phase + d.x * .006) * 3.5;
        let x = d.x, y = d.y + wave;
        const dx = x - mouse.x, dy = y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 150 && dist > 0) { const force = (1 - dist / 150) * 26; x += dx / dist * force; y += dy / dist * force; }
        const near = clamp(1 - dist / 210, 0, 1);
        g.beginPath();
        g.arc(x, y, d.r + near * 1.3, 0, Math.PI * 2);
        g.fillStyle = near > .1 ? `rgba(183,156,255,${.25 + near * .7})` : `rgba(183,156,255,${d.r > 1 ? .22 : .11})`;
        g.fill();
      }
      requestAnimationFrame(draw);
    })(0);
  }
})();
