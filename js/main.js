// Connects the pieces: owns the canvas, the clock and the current game.
(function () {
  const config = App.config;
  const canvas = document.getElementById("game");
  const renderer = App.render.create(canvas, config.title);
  const stepMs = 1000 / config.stepsPerSecond;

  let state = App.game.createGame(App.levels[0], config);
  let lastTime = null;
  let unspentMs = 0;

  document.title = config.title;

  function toggleFullscreen() {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    change.catch(function () { /* the browser refused; stay as we are */ });
  }

  App.input.start(function (name) {
    if (name === "fullscreen") {
      toggleFullscreen();
    } else if (name === "confirm") {
      if (state.mode === "cleared") state = App.game.createGame(state.level, config);
    } else {
      App.game.command(state, name);
    }
  });

  function frame(now) {
    if (lastTime !== null) {
      // After a long stall, skip ahead instead of racing to catch up.
      unspentMs += Math.min(now - lastTime, 100);
    }
    lastTime = now;
    while (unspentMs >= stepMs) {
      App.game.update(state);
      unspentMs -= stepMs;
    }
    renderer.draw(state, App.themes[state.level.theme], unspentMs / stepMs, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
