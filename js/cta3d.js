/* Bloc « Parlons-en » : le camion BLB (rendu 3D Blender) sort de l'obscurité au fil du défilement.
   120 images ; une version légère d'abord, puis la haute définition sur les grands écrans. */
(function () {
  var band = document.querySelector('.cta-band');
  var canvas = band && band.querySelector('.cta-canvas');
  if (!canvas || !canvas.getContext) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;                       // l'image fixe (dernière image du rendu) reste affichée

  var COUNT = 120, ctx = canvas.getContext('2d');
  var sd = new Array(COUNT), hd = new Array(COUNT), sdOk = [], hdOk = [];
  var pad = function (i) { return ('00' + (i + 1)).slice(-3); };
  var wantHD = false, started = false, cur = -1, target = 0, running = false;

  function size() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    wantHD = canvas.width > 1300;
    draw(true);
  }

  function pick(i) {
    if (wantHD && hdOk[i]) return hd[i];
    if (sdOk[i]) return sd[i];
    for (var d = 1; d < COUNT; d++) {            // image chargée la plus proche
      if (i - d >= 0 && sdOk[i - d]) return sd[i - d];
      if (i + d < COUNT && sdOk[i + d]) return sd[i + d];
    }
    return null;
  }

  var last = -1, lastImg = null;
  function draw(force) {
    var i = Math.max(0, Math.min(COUNT - 1, Math.round(cur < 0 ? 0 : cur * (COUNT - 1))));
    var img = pick(i);
    if (!img || (!force && i === last && img === lastImg)) return;
    last = i; lastImg = img;
    var cw = canvas.width, ch = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight;
    var s = Math.max(cw / iw, ch / ih);
    var w = iw * s, h = ih * s;
    var fx = cw < ch * 2 ? 0.74 : 0.8;          // si l'image est rognée, on garde la droite (le camion)
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (cw - w) * fx, (ch - h) / 2, w, h);
    band.classList.add('cta-3d');
  }

  function load(list, okList, dir, i, done) {
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () { okList[i] = true; if (done) done(); draw(true); };
    im.src = 'assets/cta/' + dir + 'c_' + pad(i) + '.webp';
    list[i] = im;
  }

  function start() {
    if (started) return;
    started = true;
    // passes 8 / 4 / 2 / 1 : l'animation est vite jouable, puis s'affine
    var order = [], seen = {};
    [8, 4, 2, 1].forEach(function (st) {
      for (var i = 0; i < COUNT; i += st) if (!seen[i]) { seen[i] = 1; order.push(i); }
    });
    if (!seen[COUNT - 1]) order.push(COUNT - 1);
    var k = 0, active = 0;
    function next() {
      while (active < 6 && k < order.length) {
        active++;
        load(sd, sdOk, '', order[k++], function () { active--; next(); if (k >= order.length && active === 0) pumpHD(); });
      }
    }
    next();
  }
  var hk = 0, hActive = 0;
  function pumpHD() {
    if (!wantHD) return;
    while (hActive < 4 && hk < COUNT) {
      hActive++;
      load(hd, hdOk, 'hd/', hk++, function () { hActive--; pumpHD(); });
    }
  }

  function readTarget() {
    var r = band.getBoundingClientRect(), vh = window.innerHeight;
    // 0 : la carte entre par le bas ; 1 : un peu après qu'elle soit centrée
    target = Math.max(0, Math.min(1, (vh - r.top) / ((vh + r.height) / 2 + vh * 0.15)));
  }

  function loop() {
    readTarget();
    if (cur < 0) cur = target;
    cur += (target - cur) * 0.16;
    if (Math.abs(target - cur) < 0.0005) cur = target;
    draw(false);
    // halo de phares quand le camion approche (images 20 à 75)
    var a = cur * (COUNT - 1);
    var fo = a < 20 ? 0 : a < 50 ? (a - 20) / 30 : a < 78 ? 1 - (a - 50) / 28 : 0;
    band.style.setProperty('--fo', (fo * 0.9).toFixed(3));
    band.style.setProperty('--fx', (40 + a * 0.4).toFixed(1) + '%');
    // synchronisé avec le rendu : arrêt du camion (image 75), puis feux de détresse (images 98-117)
    var fi = Math.round(a);
    band.classList.toggle('cta-arrived', fi >= 74);
    band.classList.toggle('cta-blink', (fi >= 98 && fi <= 101) || (fi >= 106 && fi <= 109) || (fi >= 114 && fi <= 117));
    if (running) requestAnimationFrame(loop);
  }

  // inclinaison 3D de la carte sous la souris
  if (window.matchMedia && matchMedia('(hover: hover)').matches) {
    band.addEventListener('pointermove', function (e) {
      var r = band.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      band.style.setProperty('--ty', (x * 4).toFixed(2) + 'deg');
      band.style.setProperty('--tx', (-y * 4).toFixed(2) + 'deg');
    });
    band.addEventListener('pointerleave', function () {
      band.style.setProperty('--ty', '0deg');
      band.style.setProperty('--tx', '0deg');
    });
  }

  window.addEventListener('resize', size);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var vis = es.some(function (e) { return e.isIntersecting; });
      if (vis) { start(); if (!running) { running = true; requestAnimationFrame(loop); } }
      else running = false;
    }, { rootMargin: '60% 0px' }).observe(band);
  } else start();
  size();
})();
