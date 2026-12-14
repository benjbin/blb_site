/* Prestations : apparition des lignes, vitrine 3D (une boucle vidéo par prestation)
   - ordinateur : la ligne survolée (ou, sans survol, celle au centre de l'écran) pilote la vitrine
   - mobile : chaque ligne a sa propre vidéo, lue seulement quand elle est à l'écran */
(function () {
  var list = document.querySelector('.sx');
  if (!list) return;
  var rows = Array.prototype.slice.call(list.querySelectorAll('.sx-row'));
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reduce && 'IntersectionObserver' in window) {
    list.classList.add('sx-js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', (rows.indexOf(e.target) * 0.09).toFixed(2) + 's');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    rows.forEach(function (r) { io.observe(r); });
  }

  function play(v) { if (reduce) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  var view = document.querySelector('.sx-view');
  var vids = view ? Array.prototype.slice.call(view.querySelectorAll('video')) : [];
  var cap = view && view.querySelector('.sx-cap');
  var dots = view ? view.querySelectorAll('.sx-dots li') : [];
  var cur = 0, hovering = false, visible = false, timer;

  function setActive(i) {
    rows.forEach(function (r, k) { r.classList.toggle('act', k === i); });
    if (i === cur || !vids.length) return;
    var prev = vids[cur], next = vids[i];
    if (next.preload !== 'auto') { next.preload = 'auto'; next.load(); }
    next.currentTime = 0;
    if (visible) play(next);
    prev.classList.add('out'); prev.classList.remove('on');
    next.classList.remove('out'); next.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(function () {
      vids.forEach(function (v) { if (v !== vids[cur]) { v.classList.remove('out'); v.pause(); } });
    }, 820);
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    if (cap) {
      cap.classList.add('sw');
      setTimeout(function () {
        cap.querySelector('b').textContent = '0' + (i + 1);
        cap.querySelector('span').textContent = rows[i].querySelector('.sx-t').textContent.trim();
        cap.classList.remove('sw');
      }, 180);
    }
    cur = i;
  }

  var desktop = window.matchMedia && matchMedia('(min-width: 901px)');
  if (view) {
    // préchargement discret des 3 autres boucles une fois la section proche
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        visible = e.isIntersecting;
        if (visible && desktop.matches) {
          play(vids[cur]);
          vids.forEach(function (v) { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } });
        } else vids.forEach(function (v) { v.pause(); });
      });
    }, { rootMargin: '10% 0px' }).observe(list.parentNode);

    rows.forEach(function (row, i) {
      row.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch' || !desktop.matches) return;
        hovering = true; setActive(i);
      });
      row.addEventListener('focusin', function () { setActive(i); });
    });
    list.addEventListener('pointerleave', function () { hovering = false; onScroll(); });

    // sans survol : la ligne la plus proche du centre de l'écran
    var ticking = false;
    function onScroll() {
      if (hovering || !desktop.matches || !visible) return;
      var mid = innerHeight / 2, best = 0, bd = 1e9;
      rows.forEach(function (r, k) {
        var b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid);
        if (d < bd) { bd = d; best = k; }
      });
      setActive(best);
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); }
    }, { passive: true });
    rows[0].classList.add('act');
  }

  // mobile : vidéos dans les lignes, chargées et lues seulement à l'écran
  var thumbs = list.querySelectorAll('video.sx-thumb');
  if ('IntersectionObserver' in window) {
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (desktop.matches) return;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; v.preload = 'auto'; }
          play(v);
        } else v.pause();
      });
    }, { threshold: 0.4 });
    thumbs.forEach(function (v) { tio.observe(v); });
  }
})();
