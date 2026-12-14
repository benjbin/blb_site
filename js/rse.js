/* Qualité & RSE : section épinglée. Chaque certification occupe un écran ; le sceau se remplit,
   tourne, change d'icône et de couleur au fil du défilement. */
(function () {
  var sec = document.getElementById('rse');
  if (!sec || !sec.classList.contains('rs')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var track = sec.querySelector('.rs-track');
  var steps = sec.querySelectorAll('.rs-step');
  var icons = sec.querySelectorAll('.rs-icons svg');
  var rings = sec.querySelectorAll('.rs-rt');
  var bars = sec.querySelectorAll('.rs-prog i');
  var N = steps.length;

  // fond et couleur d'accent de chaque étape
  var BG = [[10, 26, 58], [6, 46, 44], [24, 26, 70], [9, 48, 30]];
  var AC = [[124, 196, 240], [111, 220, 170], [169, 182, 255], [143, 227, 154]];

  // titres découpés en lettres sous masque
  steps.forEach(function (li) {
    var h = li.querySelector('h3'), txt = h.textContent;
    h.setAttribute('aria-label', txt);
    h.textContent = '';
    Array.from(txt).forEach(function (ch, i) {
      var o = document.createElement('span'), s = document.createElement('span');
      o.className = 'ch';
      o.setAttribute('aria-hidden', 'true');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.style.setProperty('--i', i);
      o.appendChild(s);
      h.appendChild(o);
    });
  });
  // tracé progressif des icônes
  sec.querySelectorAll('.rs-icons path, .rs-icons circle').forEach(function (p) { p.setAttribute('pathLength', '1'); });

  sec.classList.add('rs-on');

  function clamp(v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); }
  function seg(v, a, b) { return clamp((v - a) / (b - a)); }
  function easeO(t) { return 1 - Math.pow(1 - t, 3); }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function rgb(c) { return 'rgb(' + c.join(',') + ')'; }

  var S0 = 0.08, SP = 0.2;           // début des étapes, durée de chacune
  var active = -1, cur = -1, target = 0;

  function readTarget() {
    var r = track.getBoundingClientRect(), span = track.offsetHeight - window.innerHeight;
    target = clamp(-r.top / Math.max(1, span));
  }

  function render(p) {
    var s = sec.style;
    var inn = easeO(seg(p, -0.02, S0));
    s.setProperty('--in', inn.toFixed(3));
    s.setProperty('--kin', inn.toFixed(3));

    var x = (p - S0) / SP;                         // position continue en étapes
    var k = clamp(Math.floor(x), 0, N - 1);
    // couleur : fondu pendant les 25 % finaux de chaque étape
    var f = clamp(x - k), ci = k, blend = k < N - 1 ? easeIO(seg(f, 0.75, 1)) : 0;
    var bg = mix(BG[ci], BG[Math.min(N - 1, ci + 1)], blend), ac = mix(AC[ci], AC[Math.min(N - 1, ci + 1)], blend);
    s.setProperty('--bg', rgb(bg));
    s.setProperty('--ac', rgb(ac));

    // anneau : se remplit sur chaque étape ; rotation continue du texte
    // l'arc se trace, puis continue sa course et s'efface avant l'étape suivante (pas de saut)
    var fill = x < 0 ? 0 : easeIO(seg(f, 0.05, 0.7)), drain = k < N - 1 ? easeIO(seg(f, 0.78, 1)) : 0;
    s.setProperty('--off', (1 - fill - drain).toFixed(4));
    s.setProperty('--rot', (-p * 300).toFixed(2) + 'deg');
    // grand numéro en arrière-plan
    s.setProperty('--nidx', (k + easeIO(seg(f, 0.8, 1)) * (k < N - 1 ? 1 : 0)).toFixed(4));

    bars.forEach(function (b, i) { b.style.setProperty('--f', clamp(x - i).toFixed(3)); });
    s.setProperty('--eco', easeO(seg(p, 0.9, 0.98)).toFixed(3));

    var a = x < -0.15 ? -1 : k;
    if (a !== active) {
      active = a;
      steps.forEach(function (li, i) {
        li.classList.toggle('is-active', i === a);
        li.classList.toggle('is-done', a > -1 && i < a);
      });
      icons.forEach(function (ic, i) { ic.classList.toggle('on', i === a); });
      rings.forEach(function (rt, i) { rt.classList.toggle('on', i === Math.max(0, a)); });
    }
  }

  var running = false;
  function loop() {
    readTarget();
    if (cur < 0) cur = target;
    cur += (target - cur) * 0.14;
    if (Math.abs(target - cur) < 0.0004) cur = target;
    render(cur);
    if (running) requestAnimationFrame(loop);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var vis = es.some(function (e) { return e.isIntersecting; });
      if (vis && !running) { running = true; requestAnimationFrame(loop); } else if (!vis) running = false;
    }, { rootMargin: '20% 0px' }).observe(sec);
  }
  readTarget(); cur = target; render(cur);
})();
