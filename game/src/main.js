/*
 * Lantern Cove — boot and main loop.
 * Sizes the canvas for the display's pixel ratio, seeds the world
 * (deterministically in screenshot mode), and runs update + draw.
 */
(function () {
  'use strict';

  var LC = window.LC;
  var canvas = document.getElementById('game');

  if (!canvas || !canvas.getContext) {
    document.body.className = 'no-canvas';
    return;
  }
  var ctx = canvas.getContext('2d');

  function fitCanvas() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = LC.W * dpr;
    canvas.height = LC.H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  var seed = LC.query.seed ? parseInt(LC.query.seed, 10) : (Math.random() * 1e9) | 0;
  LC.newGame(seed);
  var shotMode = LC.query.shot ? LC.applyShot(LC.query.shot) : false;
  LC.initInput(canvas);

  var last = performance.now();
  var frames = 0;

  function frame(now) {
    var dt = LC.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    /* Screenshot compositions run in gentle slow-motion so the staged
     * moment (leap, needle, card) holds while water and light still live. */
    LC.update(shotMode ? dt * 0.08 : dt);

    ctx.save();
    if (LC.state.shake > 0) {
      var s = LC.state.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    LC.drawScene(ctx);
    LC.drawUi(ctx);
    ctx.restore();

    frames += 1;
    if (frames === 3) window.__lcReady = true;
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
})();
