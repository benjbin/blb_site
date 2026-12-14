document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('blbForm');
  var status = document.getElementById('formStatus');
  /* Formulaire de devis.
     - Si data-endpoint est renseigné (Formspree, Getform, ou script PHP de l'hébergeur),
       la demande est envoyée directement en POST.
     - Sinon, la messagerie du visiteur s'ouvre avec un email déjà rempli pour data-to. */
  function setStatus(msg, isError) {
    status.textContent = msg;
    status.classList.toggle('is-error', !!isError);
  }
  function validate() {
    var ok = true, first = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      var box = el.closest('.cf-field, .cf-consent');
      if (box) box.classList.toggle('is-invalid', bad);
      if (bad) { ok = false; first = first || el; }
    });
    if (first) first.focus();
    return ok;
  }
  if (form) {
    form.addEventListener('input', function (e) {
      var box = e.target.closest('.cf-field, .cf-consent');
      if (box) box.classList.remove('is-invalid');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) { setStatus('Merci de compléter les champs en rouge.', true); return; }
      var d = new FormData(form);
      var v = function (k) { return (d.get(k) || '').toString().trim(); };
      var endpoint = form.dataset.endpoint;
      var btn = form.querySelector('[type=submit]');

      if (endpoint) {
        btn.disabled = true;
        setStatus('Envoi en cours…');
        fetch(endpoint, { method: 'POST', body: d, headers: { Accept: 'application/json' } })
          .then(function (r) {
            if (!r.ok) throw new Error(r.status);
            setStatus('Merci, votre demande est bien partie. Un chef de projet BLB vous recontacte.');
            form.reset();
          })
          .catch(function () {
            setStatus("L'envoi n'a pas abouti. Appelez-nous au 01 69 21 42 95 ou écrivez à " + form.dataset.to + '.', true);
          })
          .then(function () { btn.disabled = false; });
        return;
      }

      var subject = 'Demande de devis — ' + v('type') + (v('company') ? ' — ' + v('company') : '');
      var body = [
        'Type de transfert : ' + v('type'),
        'Nom : ' + v('name'),
        'Société : ' + (v('company') || '—'),
        'Email : ' + v('email'),
        'Téléphone : ' + (v('phone') || '—'),
        '',
        'Projet :',
        v('message')
      ].join('\n');
      window.location.href = 'mailto:' + form.dataset.to +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      setStatus('Votre messagerie s\'ouvre avec la demande prête : il ne reste qu\'à cliquer sur Envoyer.');
    });
  }

  // Compteurs animés du hero (panneau de métriques + badges flottants)
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var counters = document.querySelectorAll('.count');
  function animateCount(el) {
    var target = parseFloat(el.dataset.target);
    var suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = target.toLocaleString('fr-FR') + suffix; return; }
    var duration = 1800;
    var start = performance.now();
    function tick(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString('fr-FR') + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length) {
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { animateCount(entry.target); observer.unobserve(entry.target); }
        });
      }, { threshold: .3 });
      counters.forEach(function (c) { observer.observe(c); });
    } else {
      counters.forEach(animateCount);
    }
  }

  // timeline des étapes : la ligne se remplit quand elle entre à l'écran
  var tl = document.querySelector('.timeline');
  function startCycle() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var steps = tl.querySelectorAll('.tl-step');
    var i = 0;
    setTimeout(function tick() {
      steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      i = (i + 1) % steps.length;
      setTimeout(tick, 2400);
    }, 1900);
  }
  if (tl) {
    if ('IntersectionObserver' in window) {
      var tlObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { tl.classList.add('in-view'); tlObs.disconnect(); startCycle(); }
        });
      }, { threshold: .35 });
      tlObs.observe(tl);
    } else {
      tl.classList.add('in-view');
    }
  }
});
