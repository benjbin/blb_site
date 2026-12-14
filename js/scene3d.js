// Animation 3D du hero (rendu Blender) : lecture en boucle + étapes synchronisées sur la vidéo.
(function () {
  var video = document.getElementById('heroVideo');
  if (!video) return;

  var FPS = 24;
  var END = 290; // image où la livraison est terminée
  var PHASES = [[0, 'Préparation'], [18, 'Chargement'], [120, 'Transport'], [190, 'Livraison'], [290, 'Livré']];
  var phaseLabel = document.getElementById('scenePhase');
  var gaugeFill = document.getElementById('sceneGauge');
  var gaugeLabel = document.getElementById('sceneGaugeLabel');
  var gaugeTrack = document.getElementById('sceneGaugeTrack');
  var lastPct = -1;

  function update() {
    var f = video.currentTime * FPS;
    var name = PHASES[0][1];
    for (var i = 0; i < PHASES.length; i++) if (f >= PHASES[i][0]) name = PHASES[i][1];
    var pct = Math.round(Math.min(f / END, 1) * 100);
    if (phaseLabel && phaseLabel.textContent !== name) phaseLabel.textContent = name;
    if (pct !== lastPct) {
      lastPct = pct;
      if (gaugeFill) gaugeFill.style.width = pct + '%';
      if (gaugeLabel) gaugeLabel.textContent = pct + '%';
      if (gaugeTrack) gaugeTrack.setAttribute('aria-valuenow', String(pct));
    }
  }

  function loop() {
    update();
    if (!video.paused) requestAnimationFrame(loop);
  }

  video.addEventListener('play', function () { requestAnimationFrame(loop); });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    update();
    return;
  }
  var p = video.play();
  if (p && p.catch) p.catch(function () { update(); });
})();
