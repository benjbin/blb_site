/* Section « Notre méthode » : la séquence 3D Blender avance avec le scroll.
   120 images (rendu Blender, fond transparent) : audit, emballage, transfert, réinstallation.
   - entrée : l'objet et le titre se dévoilent pendant que la section arrive à l'écran ;
   - chaque étape occupe un quart du défilement, l'animation avance image par image ;
   - le texte de l'étape active se révèle mot à mot, et des annotations apparaissent
     autour de l'objet au fil du scroll.
   Sans JS ou avec « réduire les animations » : liste fixe avec une image par étape. */
(function () {
  var sec = document.getElementById('methode');
  if (!sec) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var COUNT = 120;
  var ZOOM = 1.22;
  var SEG = [0, 30, 60, 89, 119];          // image de début de chaque étape (+ fin)

  // annotations par étape : texte + position (% de la zone 3D) + côté du trait
  var NOTES = [
    [['Visite des deux sites', 6, 26, 'r'], ['Inventaire complet', 94, 18, 'l'], ["Contraintes d'accès", 92, 78, 'l']],
    [['Étiquetage', 6, 32, 'r'], ['Mise en cartons', 94, 14, 'l'], ['Matériel sensible protégé', 6, 78, 'r']],
    [['Véhicules sécurisés', 6, 24, 'r'], ['Géolocalisés', 94, 30, 'l'], ['Camions 20 et 50 m³', 90, 80, 'l']],
    [['Remonté à sa place', 6, 28, 'r'], ['Reconnecté', 94, 20, 'l'], ['Prêt à travailler', 92, 84, 'l']]
  ];

  var track = sec.querySelector('.mt-track');
  var stage = sec.querySelector('.mt-stage');
  var visual = sec.querySelector('.mt-visual');
  var canvas = sec.querySelector('.mt-canvas');
  var ctx = canvas.getContext('2d');
  var steps = sec.querySelectorAll('.mt-step');
  var list = sec.querySelector('.mt-steps');

  sec.classList.add('mt-on');

  /* ---------- texte : découpe en mots pour la révélation ---------- */
  function splitWords(el, stagger) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var o = document.createElement('span'), n = document.createElement('span');
      o.className = 'w';
      n.textContent = w;
      if (stagger) n.style.transitionDelay = (i * 0.022).toFixed(3) + 's';
      o.appendChild(n);
      el.appendChild(o);
      el.appendChild(document.createTextNode(' '));
    });
  }
  steps.forEach(function (s) { splitWords(s.querySelector('p'), false); });
  var stepWords = Array.prototype.map.call(steps, function (s) { return s.querySelectorAll('p .w'); });

  // grands titres d'étape : découpe en lettres (masque par mot)
  steps.forEach(function (s) {
    var h = s.querySelector('h3'), words = h.textContent.trim().split(/\s+/), n = 0;
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    words.forEach(function (w) {
      var tw = document.createElement('span');
      tw.className = 'tw';
      tw.setAttribute('aria-hidden', 'true');
      Array.from(w).forEach(function (ch) {
        var c = document.createElement('span');
        c.textContent = ch;
        c.style.transitionDelay = (0.12 + n++ * 0.022).toFixed(3) + 's';
        tw.appendChild(c);
      });
      h.appendChild(tw);
      h.appendChild(document.createTextNode(' '));
    });
  });

  // barre de progression : 4 segments, un clic amène à l'étape
  var prog = document.createElement('div');
  prog.className = 'mt-prog';
  var segs = Array.prototype.map.call(steps, function (s, k) {
    var b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<i></i>0' + (k + 1);
    b.setAttribute('aria-label', 'Aller à l\'étape ' + (k + 1));
    b.addEventListener('click', function () {
      var r = track.getBoundingClientRect(), span = r.height - stage.offsetHeight;
      window.scrollTo({ top: window.scrollY + r.top + span * (k / 4 + 0.02), behavior: 'smooth' });
    });
    prog.appendChild(b);
    return b;
  });
  list.parentNode.appendChild(prog);
  var title = sec.querySelector('.mt-title');
  splitWords(title, true);

  /* ---------- grand numéro + annotations ---------- */
  var big = document.createElement('div');
  big.className = 'mt-big';
  big.setAttribute('aria-hidden', 'true');
  big.innerHTML = '<span class="mt-big-roll"><span>01</span><span>02</span><span>03</span><span>04</span></span>';
  visual.appendChild(big);
  var roll = big.firstChild;

  var notes = NOTES.map(function (group, k) {
    return group.map(function (n) {
      var el = document.createElement('span');
      el.className = 'mt-note mt-note-' + n[3];
      el.setAttribute('aria-hidden', 'true');
      if (n[3] === 'l') el.style.right = (100 - n[1]) + '%'; else el.style.left = n[1] + '%';
      el.style.top = n[2] + '%';
      el.innerHTML = '<i></i>' + n[0];
      visual.appendChild(el);
      return el;
    });
  });

  /* ---------- chargement : images légères d'abord, puis HD (2160 px rendu) autour de l'image vue ---------- */
  var sd = new Array(COUNT), sdOk = new Array(COUNT);
  var hd = new Array(COUNT), hdOk = new Array(COUNT);
  var wantHD = false;
  function pad(i) { return ('00' + i).slice(-3); }
  function loadSD(i) {
    if (sd[i]) return;
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () { sdOk[i] = true; if (Math.abs(i - shown) < 6) needDraw = true; };
    im.src = 'assets/methode/m_' + pad(i) + '.webp';
    sd[i] = im;
  }
  var hdQueue = 0;
  function pumpHD() {
    if (!wantHD) return;
    while (hdQueue < 4) {
      var c = Math.round(smooth), pick = -1;
      for (var d = 0; d < COUNT && pick < 0; d++) {
        if (c + d < COUNT && !hd[c + d]) pick = c + d;
        else if (c - d >= 0 && !hd[c - d]) pick = c - d;
      }
      if (pick < 0) return;
      (function (i) {
        var im = new Image();
        im.decoding = 'async';
        hdQueue++;
        im.onload = function () {
          hdOk[i] = true; hdQueue--;
          if (i === Math.round(smooth)) needDraw = true;
          pumpHD();
        };
        im.onerror = function () { hdQueue--; };
        im.src = 'assets/methode/hd/m_' + pad(i) + '.webp';
        hd[i] = im;
      })(pick);
    }
  }
  var started = false;
  function startLoading() {
    if (started) return;
    started = true;
    [8, 4, 2, 1].forEach(function (step, pass) {
      setTimeout(function () { for (var i = 0; i < COUNT; i += step) loadSD(i); }, pass * 250);
    });
    setTimeout(pumpHD, 900);
  }
  loadSD(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e, o) {
      if (e[0].isIntersecting) { startLoading(); o.disconnect(); }
    }, { rootMargin: '150% 0px' }).observe(sec);
  } else startLoading();

  /* ---------- dessin ---------- */
  var shown = -1, needDraw = true;
  function nearestSD(i) {
    for (var d = 0; d < COUNT; d++) {
      if (sdOk[i - d]) return i - d;
      if (sdOk[i + d]) return i + d;
    }
    return -1;
  }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; needDraw = true; }
    var was = wantHD;
    wantHD = canvas.width * ZOOM > 1000;   // les images légères (900 px) suffisent sur les petits écrans
    if (wantHD && !was && started) pumpHD();
  }
  function draw(i) {
    var im = hdOk[i] ? hd[i] : null;
    if (!im) { var k = nearestSD(i); if (k < 0) return; im = sd[k]; }
    var cw = canvas.width, ch = canvas.height;
    var s = Math.min(cw / im.naturalWidth, ch / im.naturalHeight) * ZOOM;
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    shown = i;
  }

  /* ---------- scroll ---------- */
  var target = 0, smooth = 0, active = -1;
  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  function update() {
    var r = track.getBoundingClientRect();
    var vh = window.innerHeight;
    // entrée : 0 quand la section pointe en bas de l'écran, 1 quand elle s'épingle
    var q = clamp((vh - r.top) / (vh * 0.85));
    sec.style.setProperty('--in', q.toFixed(3));
    sec.classList.toggle('mt-in', q > 0.45);

    var span = r.height - stage.offsetHeight;
    var p = span > 0 ? clamp(-r.top / span) : 0;
    var x = Math.min(3.9999, p * 4);
    var step = Math.floor(x), local = x - step;
    target = SEG[step] + local * (SEG[step + 1] - SEG[step]);

    if (step !== active) {
      active = step;
      steps.forEach(function (s, k) {
        s.classList.toggle('is-active', k === step);
        s.classList.toggle('is-done', k < step);
      });
      roll.style.transform = 'translateY(' + (-25 * step) + '%)';
    }
    // le texte de l'étape s'écrit au fil du scroll (pas d'un coup)
    var shownWords = Math.ceil(stepWords[step].length * clamp((local - 0.06) / 0.6));
    stepWords.forEach(function (ws, k) {
      for (var j = 0; j < ws.length; j++) ws[j].classList.toggle('on', k === step && j < shownWords);
    });
    // annotations de l'étape en cours, une à une au fil du scroll
    var on = q > 0.9;
    notes.forEach(function (group, k) {
      group.forEach(function (el, j) {
        el.classList.toggle('is-on', on && k === step && local > 0.3 + j * 0.18 && (local < 0.94 || step === 3));
      });
    });
    segs.forEach(function (b, k) {
      b.querySelector('i').style.setProperty('--f', k < step ? 1 : k === step ? local.toFixed(3) : 0);
      b.classList.toggle('is-on', k <= step);
    });
  }

  function loop() {
    smooth += (target - smooth) * 0.2;
    if (Math.abs(target - smooth) < 0.05) smooth = target;
    var i = Math.round(smooth);
    if (i !== shown || needDraw) { needDraw = false; draw(i); if (wantHD && !hdOk[i]) pumpHD(); }
    requestAnimationFrame(loop);
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', function () { resize(); update(); });
  resize();
  update();
  smooth = target;
  requestAnimationFrame(loop);
})();
