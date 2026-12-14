/* Motion du site BLB : apparitions au scroll, parallaxe, en-tête, barre de progression,
   boutons magnétiques et halo qui suit la souris. Rien ne bouge si l'utilisateur
   a demandé à réduire les animations. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;

  /* ---------- en-tête + barre de progression (actifs même en mouvement réduit) ---------- */
  var header = document.querySelector('header');
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  /* ---------- apparitions au scroll ---------- */
  // [sélecteur, type d'apparition, décalage entre éléments frères (s)]
  var groups = [
    ['.trust-head', 'up', 0],
    ['.svc-head > *', 'up', .08],
    ['.bento > *', 'up', .1],
    ['.method-head > *', 'up', .08],
    ['.tl-step', 'up', .12],
    ['.about-copy > :not(.about-stats)', 'up', .08],
    ['.about-stat', 'up', .1],
    ['.about-visual', 'right', 0],
    ['.rse-visual', 'left', 0],
    ['.rse-copy > :not(.cert-grid)', 'up', .08],
    ['.cert', 'up', .09],
    ['.cta-copy > *', 'up', .09],
    ['.contact-head > *', 'up', .08],
    ['.contact-shell', 'scale', 0],
    ['.cp-item', 'left', .1],
    ['.cf-types, .contact-form > .form-row, .contact-form > .cf-field, .cf-foot, .cf-assure', 'up', .07],
    ['.ft-top', 'up', 0],
    ['.footer-grid > div', 'up', .1],
    ['.sp-hero-copy > *', 'up', .07],
    ['.sp-photo', 'right', 0],
    ['.sp-facts > li', 'up', .1],
    ['.sp-block', 'up', 0],
    ['.sp-steps > li', 'up', .1],
    ['.sp-card, .sp-others', 'up', .12],
    ['.ft-mark', 'mark', 0]
  ];

  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('motion');

    var targets = [];
    groups.forEach(function (g) {
      var els = document.querySelectorAll(g[0]);
      var perParent = new Map();
      els.forEach(function (el) {
        if (el.hasAttribute('data-rv')) return;
        var i = perParent.get(el.parentNode) || 0;
        perParent.set(el.parentNode, i + 1);
        el.setAttribute('data-rv', g[1]);
        el.style.setProperty('--rv-d', (i * g[2]).toFixed(2) + 's');
        targets.push(el);
      });
    });

    // Une fois l'apparition finie, on retire l'attribut : l'élément retrouve
    // exactement ses styles d'origine (transitions de survol comprises).
    function settle(el) {
      var d = parseFloat(el.style.getPropertyValue('--rv-d')) || 0;
      setTimeout(function () {
        el.removeAttribute('data-rv');
        el.classList.remove('rv-in');
        el.style.removeProperty('--rv-d');
      }, (d + 1.3) * 1000);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('rv-in');
        io.unobserve(e.target);
        settle(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });

    // Filet de sécurité : tout ce qui est déjà au-dessus de l'écran apparaît.
    window.addEventListener('load', function () {
      targets.forEach(function (el) {
        if (el.getBoundingClientRect().bottom < 0) { el.classList.add('rv-in'); settle(el); }
      });
    });
  }

  /* ---------- parallaxe des photos ---------- */
  var pxEls = reduce ? [] : Array.prototype.slice.call(
    document.querySelectorAll('.bento-hero img, .sp-photo img, .about-main img, .about-side img, .rse-photo img, .cta-bg')
  );
  pxEls.forEach(function (el) { el.classList.add('px'); });

  /* ---------- boucle de scroll (une seule, en requestAnimationFrame) ---------- */
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (header) header.classList.toggle('is-scrolled', y > 12);

    var vh = window.innerHeight;
    pxEls.forEach(function (el) {
      var r = el.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1 environ
      var shift = Math.max(-1, Math.min(1, p)) * -26;
      el.style.translate = '0 ' + shift.toFixed(1) + 'px';
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (reduce || !finePointer) return;

  /* ---------- boutons magnétiques ---------- */
  document.querySelectorAll('.btn-primary, .cta-btn, .cf-submit, .ft-up').forEach(function (btn) {
    btn.classList.add('magnet');
    btn.addEventListener('pointermove', function (e) {
      var r = btn.getBoundingClientRect();
      var dx = (e.clientX - r.left - r.width / 2) / r.width;
      var dy = (e.clientY - r.top - r.height / 2) / r.height;
      btn.style.translate = (dx * 10).toFixed(1) + 'px ' + (dy * 8).toFixed(1) + 'px';
    });
    btn.addEventListener('pointerleave', function () { btn.style.translate = ''; });
  });

  /* ---------- halo lumineux qui suit la souris sur les cartes ---------- */
  document.querySelectorAll('.bento-card, .cert, .about-stat, .contact-panel, .sp-card').forEach(function (card) {
    var spot = document.createElement('span');
    spot.className = 'spot';
    spot.setAttribute('aria-hidden', 'true');
    card.appendChild(spot);
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
})();
