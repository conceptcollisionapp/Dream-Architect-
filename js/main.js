/* ============================================================
   DREAM ARCHITECT — main.js
   Boot sequence and the eternal loop.
   ============================================================ */

(function boot() {
  Game.init();
  Dreamscape.init();
  UI.init();

  // offline progress
  const off = Game.applyOffline();
  if (off && (off.gains.wonder >= 1 || off.gains.joy >= 1 || off.gains.curiosity >= 1)) {
    UI.offlineModal(off);
  }

  // first-time welcome
  if (Game.state.lifetimeWonder === 0 && Game.state.stats.weaves === 0) {
    const m = UI.modal(`
      <h2>You Are the Dream Architect</h2>
      <p>Somewhere, someone just fell asleep — and the place they landed is <i>yours to build</i>.</p>
      <p><b>Click anywhere in the dream</b> to weave ✦ Wonder by hand.
      Spend it on impossible architecture, which produces emotion on its own.
      Dreamers will drift in; their presence amplifies everything.</p>
      <p>When nightmares come — and they will come — face them.
      Listen to what they truly need: warmth, light, or a new shape.</p>
      <p>And when you have shaped enough Wonder… greet the Dawn, and begin again, more lucid than before.</p>
      <div class="modal-btns"><button class="mb-yes">Begin to dream</button></div>`);
    m.box.querySelector('.mb-yes').addEventListener('click', m.close);
  }

  let lastUi = 0;
  let lastSave = 0;
  let lastCanvas = performance.now();

  function loop(now) {
    Game.frame(now);

    const cdt = Math.min(0.1, (now - lastCanvas) / 1000);
    lastCanvas = now;
    Dreamscape.frame(now, cdt);

    if (now - lastUi > 200) {
      UI.update();
      lastUi = now;
    }
    if (now - lastSave > 15000) {
      Game.save();
      lastSave = now;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => Game.save());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      Game.save();
    } else {
      // rAF pauses while hidden; treat long absences as offline dreaming
      Game._lastFrame = performance.now();
      const away = Game.applyOffline();
      if (away && (away.gains.wonder >= 1 || away.gains.joy >= 1 || away.gains.curiosity >= 1)) {
        UI.offlineModal(away);
        UI.dirty = true;
      }
    }
  });
})();
