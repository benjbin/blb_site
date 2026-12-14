/* Section « À propos » pilotée au scroll, avec inertie (le mouvement suit le doigt / la molette
   puis se pose en douceur, sans à-coups) :
   1. la déclaration s'encre mot à mot (chaque mot monte, se défloute et se colore en continu) ;
   2. la photo de l'équipe BLB s'ouvre d'une pastille jusqu'au plein écran, avec un léger dézoom ;
   3. la phrase d'ambition se révèle ligne à ligne, le filet se trace, les chiffres montent et comptent ;
   4. le bloc Mobi Eco s'écrit à son tour quand il entre à l'écran, la photo d'entrepôt se dévoile.
   Sans JS ou avec « réduire les animations » : mise en page fixe, lisible. */
(function () {
  var sec = document.getElementById('about');
  if (!sec || !sec.classList.contains('ab')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = sec.querySelector('.ab-track');
  var stage = sec.querySelector('.ab-stage');
  var title = sec.querySelector('.ab-title');
  var capT = sec.querySelector('.ab-cap-t');
  var statsBox = sec.querySelector('.ab-stats');
  var stats = sec.querySelectorAll('.ab-stats li');
  var nums = sec.querySelectorAll('.ab-n');

  /* compteurs à rouleaux : chaque chiffre est une bande 0-9 qui défile (les unités tournent vite,
     les milliers lentement, comme un compteur mécanique) */
  var rolls = Array.prototype.map.call(nums, function (el) {
    var to = +el.getAttribute('data-to');
    var txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    el.textContent = '';
    var digits = txt.replace(/\D/g, '').length, k = digits, cols = [];
    Array.from(txt).forEach(function (ch) {
      if (!/\d/.test(ch)) {
        var sp = document.createElement('span');
        sp.className = 'od-sep';
        sp.setAttribute('aria-hidden', 'true');
        el.appendChild(sp);
        return;
      }
      k--;
      var od = document.createElement('span'), strip = document.createElement('span');
      od.className = 'od';
      od.setAttribute('aria-hidden', 'true');
      strip.className = 'od-s';
      for (var d = 0; d <= 10; d++) {
        var n = document.createElement('span');
        n.textContent = d % 10;
        strip.appendChild(n);
      }
      od.appendChild(strip);
      el.appendChild(od);
      cols.push({ strip: strip, od: od, pow: Math.pow(10, k), lead: k > 0 });
    });
    return { to: to, cols: cols };
  });
  function setRolls(c) {
    rolls.forEach(function (r) {
      var v = r.to * c;
      r.cols.forEach(function (col) {
        var raw = v / col.pow;
        var whole = Math.floor(raw), fr = raw - whole;
        // compteur mécanique : le chiffre reste fixe, et ne tourne que pendant la retenue (dernier 15 %)
        var t = fr > 0.85 ? (fr - 0.85) / 0.15 : 0;
        t = t * t * (3 - 2 * t);
        var d = (whole % 10) + t;
        if (c >= 1) { raw = Math.floor(r.to / col.pow + 1e-9); d = raw % 10; fr = 0; }
        col.strip.style.transform = 'translate3d(0,' + (-d / 11 * 100).toFixed(3) + '%,0)';
        // chiffre de tête : invisible tant qu'il vaut 0, il apparaît en roulant vers 1
        if (col.lead) col.od.style.opacity = (raw >= 1 ? 1 : t).toFixed(3);
      });
    });
  }
  var more = sec.querySelector('.ab-more');
  var lead = sec.querySelector('.ab-lead');
  var pills = sec.querySelectorAll('.ab-pill'), k2 = sec.querySelector('.ab-k2');

  /* découpe en mots, en gardant les balises (<em>, <strong>) */
  function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var o = document.createElement('span'), i = document.createElement('span');
          o.className = 'w';
          i.textContent = part;
          o.appendChild(i);
          frag.appendChild(o);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) split(n);
    });
  }
  function prep(el) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    split(el);
    Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
    return Array.prototype.map.call(el.querySelectorAll('.w > span'), function (s) { return s; });
  }
  var tWords = prep(title);
  var cWords = prep(capT);
  var lWords = prep(lead);

  sec.classList.add('ab-on');

  var mask = sec.querySelector('.ab-mask'), mk = sec.querySelector('.ab-mk'), ell = mk.children[1];
  function placeOrigin() {
    // mesuré à l'échelle 1 (avant la plongée), relatif au calque masque
    var m = mask.getBoundingClientRect(), l = ell.getBoundingClientRect();
    sec.style.setProperty('--mox', (l.left - m.left + l.width / 2).toFixed(1) + 'px');
    sec.style.setProperty('--moy', (l.top - m.top + l.height * 0.55).toFixed(1) + 'px');
  }
  window.addEventListener('resize', placeOrigin);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeOrigin);

  function clamp(v) { return Math.min(1, Math.max(0, v)); }
  function seg(p, a, b) { return clamp((p - a) / (b - a)); }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeO(t) { return 1 - Math.pow(1 - t, 3); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  /* mots : progression continue, un mot « déborde » sur le suivant (effet vague) */
  function inkWords(list, t, spread, opts) {
    var n = list.length;
    for (var i = 0; i < n; i++) {
      var w = easeO(clamp((t * (n + spread) - i) / spread));
      var s = list[i].style;
      s.opacity = (opts.min + (1 - opts.min) * w).toFixed(3);
      s.transform = 'translate3d(0,' + ((1 - w) * opts.dy).toFixed(3) + 'em,0)';
      s.filter = w < 1 && opts.blur ? 'blur(' + ((1 - w) * opts.blur).toFixed(2) + 'px)' : 'none';
    }
  }

  /* ---------- scène épinglée ---------- */
  var target = 0, cur = -1;
  function readTarget() {
    var r = track.getBoundingClientRect();
    var lead0 = window.innerHeight * 0.35;
    var span = r.height - stage.offsetHeight;
    target = clamp((-r.top + lead0) / (span + lead0));
  }

  function render(p) {
    var s = sec.style, vw = window.innerWidth, vh = window.innerHeight;

    // 1. surtitre + déclaration
    s.setProperty('--kin', easeO(seg(p, 0, 0.07)).toFixed(3));
    inkWords(tWords, seg(p, 0.02, 0.3), 2.2, { min: 0.12, dy: 0.35, blur: 8 });

    // 2. la déclaration s'efface, « blb » géant apparaît : la photo n'est visible qu'à travers les lettres
    s.setProperty('--tu', easeIO(seg(p, 0.24, 0.33)).toFixed(3));
    s.setProperty('--mk', easeO(seg(p, 0.27, 0.38)).toFixed(3));
    // 3. plongée dans le « l » : le masque grossit en accélérant jusqu'à disparaître hors de l'écran
    var z = seg(p, 0.42, 0.62);
    if (z === 0) placeOrigin();
    var zoom = 1 + 70 * Math.pow(z, 3.2);
    s.setProperty('--ms', zoom.toFixed(4));
    s.setProperty('--mo', (1 - seg(p, 0.6, 0.63)).toFixed(3));
    // la photo, elle, recule légèrement : effet de profondeur
    s.setProperty('--zs', (1.35 - 0.35 * easeO(seg(p, 0.3, 0.66))).toFixed(4));
    s.setProperty('--zy', ((1 - seg(p, 0.3, 1)) * 3).toFixed(3) + '%');
    var mkp = easeO(seg(p, 0.27, 0.38));
    s.setProperty('--ov', Math.max(0.55 * mkp * (1 - seg(p, 0.5, 0.6)), easeIO(seg(p, 0.56, 0.7))).toFixed(3));
    s.setProperty('--dk', (mkp * (1 - easeIO(seg(p, 0.5, 0.66)))).toFixed(3));
    s.setProperty('--tw', '0');

    // 3. ambition (mot à mot), filet, chiffres
    s.setProperty('--cap', easeO(seg(p, 0.66, 0.72)).toFixed(3));
    inkWords(cWords, seg(p, 0.67, 0.8), 3, { min: 0, dy: 0.6, blur: 6 });
    s.setProperty('--band', easeO(seg(p, 0.72, 0.8)).toFixed(3));
    s.setProperty('--line', easeIO(seg(p, 0.76, 0.86)).toFixed(3));
    stats.forEach(function (li, k) {
      li.style.setProperty('--o', easeO(seg(p, 0.77 + k * 0.025, 0.86 + k * 0.025)).toFixed(3));
    });
    var c = easeIO(seg(p, 0.78, 0.97));
    setRolls(c);
    stats.forEach(function (li) { li.style.setProperty('--f', c.toFixed(3)); });
  }

  /* ---------- bloc Mobi Eco ---------- */
  function renderMore() {
    var r = more.getBoundingClientRect(), vh = window.innerHeight;
    var q = clamp((vh - r.top) / (vh * 0.85));        // 0 : arrive en bas, 1 : bien installé
    k2.style.setProperty('--k', easeO(seg(q, 0.05, 0.3)).toFixed(3));
    more.style.setProperty('--gl', easeIO(seg(q, 0.3, 1)).toFixed(3));
    inkWords(lWords, seg(q, 0.12, 0.95), 3, { min: 0.1, dy: 0.4, blur: 5 });
    // les photos s'ouvrent dans le texte, au moment où la lecture les atteint
    Array.prototype.forEach.call(pills, function (pl, j) {
      pl.style.setProperty('--pw', easeIO(seg(q, 0.2 + j * 0.22, 0.42 + j * 0.22)).toFixed(3));
      // parallaxe : l'image glisse dans sa pilule pendant tout le passage à l'écran
      var pr = pl.getBoundingClientRect();
      pl.style.setProperty('--px', clamp(1 - (pr.top + pr.height / 2) / vh).toFixed(3));
    });
  }

  /* ---------- boucle : ne tourne que lorsque la section est à l'écran ---------- */
  var running = false;
  function loop() {
    readTarget();
    if (cur < 0) cur = target;
    cur += (target - cur) * 0.14;
    if (Math.abs(target - cur) < 0.0004) cur = target;
    render(cur);
    renderMore();
    if (running) requestAnimationFrame(loop);
  }
  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var vis = es.some(function (e) { return e.isIntersecting; });
      if (vis) start(); else running = false;
    }, { rootMargin: '30% 0px' }).observe(sec);
  } else start();
  placeOrigin();
  readTarget(); cur = target; render(cur); renderMore();
})();
