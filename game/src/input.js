/*
 * Lantern Cove — mouse, touch and keyboard input.
 * One button does the fishing (hold to charge / reel, release to cast,
 * tap to hook); the rest are panel and utility keys.
 */
(function () {
  'use strict';

  var LC = window.LC;
  var L = LC.LAYOUT;

  function toGameCoords(canvas, event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * LC.W,
      y: (event.clientY - rect.top) / rect.height * LC.H
    };
  }

  function hitAction(x, y) {
    for (var i = LC.hitRegions.length - 1; i >= 0; i--) {
      var r = LC.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.action;
    }
    return null;
  }

  function runHitAction(action) {
    if (action === 'shop') LC.toggleShop();
    else if (action === 'mute') LC.audio.toggleMute();
    else if (action.indexOf('buy:') === 0) LC.buyTrack(action.slice(4));
  }

  LC.initInput = function (canvas) {
    canvas.addEventListener('pointermove', function (event) {
      var pos = toGameCoords(canvas, event);
      LC.state.aimX = LC.clamp(pos.x, L.castMinX, L.castMaxX);
    });

    canvas.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      LC.audio.unlock();
      var pos = toGameCoords(canvas, event);
      LC.state.aimX = LC.clamp(pos.x, L.castMinX, L.castMaxX);
      var action = hitAction(pos.x, pos.y);
      if (action) {
        runHitAction(action);
        return;
      }
      if (LC.state.shopOpen) return; // clicks outside the shop do nothing
      LC.pressAction();
    });

    window.addEventListener('pointerup', function () {
      LC.releaseAction();
    });
    canvas.addEventListener('pointerleave', function () {
      /* Keep charging/reeling state until a real release, but never let a
       * stuck hold survive the pointer leaving the window. */
      if (LC.state.mode === 'reeling') LC.state.holding = false;
    });
    canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });

    window.addEventListener('keydown', function (event) {
      var st = LC.state;
      if (event.repeat) {
        if (event.code === 'Space') event.preventDefault();
        return;
      }
      switch (event.code) {
        case 'Space':
        case 'Enter':
          event.preventDefault();
          LC.audio.unlock();
          if (!st.shopOpen) LC.pressAction();
          break;
        case 'KeyS':
          LC.audio.unlock();
          LC.toggleShop();
          break;
        case 'KeyH':
          LC.toggleHelp();
          break;
        case 'KeyP':
          st.paused = !st.paused;
          LC.audio.tick();
          break;
        case 'KeyM':
          LC.audio.unlock();
          LC.audio.toggleMute();
          break;
        case 'KeyL':
          st.logOpen = !st.logOpen;
          LC.audio.tick();
          break;
        case 'KeyR':
          LC.newGame((Math.random() * 1e9) | 0);
          LC.state.helpOpen = false;
          LC.toast('A new day at the cove', 'Fresh purse, fresh fish.', LC.PALETTE.gold, 2.2);
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
          if (st.shopOpen) {
            var idx = Number(event.code.slice(-1)) - 1;
            LC.buyTrack(LC.SHOP_TRACKS[idx].id);
          }
          break;
        case 'Escape':
          if (st.shopOpen) LC.toggleShop();
          else if (st.helpOpen) LC.toggleHelp();
          break;
        default:
          break;
      }
    });

    window.addEventListener('keyup', function (event) {
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault();
        LC.releaseAction();
      }
    });
  };
})();
