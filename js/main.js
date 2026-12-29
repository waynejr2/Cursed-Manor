// Connects the pieces: owns the canvas, the clock, which screen is showing,
// the current game and the saved data.
(function () {
  const config = App.config;
  const canvas = document.getElementById("game");
  const renderer = App.render.create(canvas, config.title);
  const stepMs = 1000 / config.stepsPerSecond;
  const difficultyIds = config.difficulties.map(function (d) { return d.id; });
  const save = App.storage.load(difficultyIds, config.defaultDifficulty);

  let screen = "title"; // or "game"
  let state = newGame();
  let isRecord = false; // did the game just finished beat the best score?
  let lastTime = null;
  let unspentMs = 0;

  document.title = config.title;
  App.audio.setMuted(save.muted);

  function difficulty() {
    return config.difficulties[difficultyIds.indexOf(save.difficulty)];
  }

  function newGame() {
    return App.game.createGame(App.levels[0], App.game.applyDifficulty(config, difficulty()));
  }

  function startGame() {
    state = newGame();
    isRecord = false;
    screen = "game";
  }

  function changeDifficulty(step) {
    const count = difficultyIds.length;
    save.difficulty = difficultyIds[(difficultyIds.indexOf(save.difficulty) + step + count) % count];
    App.storage.store(save);
  }

  function recordScore() {
    if (state.score <= save.best[save.difficulty]) return;
    save.best[save.difficulty] = state.score;
    isRecord = true;
    App.storage.store(save);
  }

  function toggleMuted() {
    save.muted = !save.muted;
    App.audio.setMuted(save.muted);
    App.storage.store(save);
  }

  function toggleFullscreen() {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    change.catch(function () { /* the browser refused; stay as we are */ });
  }

  function titleCommand(name) {
    if (name === "left") changeDifficulty(-1);
    else if (name === "right") changeDifficulty(1);
    else if (name === "confirm") startGame();
  }

  function gameCommand(name) {
    const over = state.mode === "gameover" || state.mode === "cleared";
    if (name === "confirm") {
      if (over) startGame();
    } else if (name === "quit") {
      if (!over && state.mode !== "paused") return;
      recordScore();
      screen = "title";
    } else {
      App.game.command(state, name);
    }
  }

  App.input.start(function (name) {
    if (name !== "focusLost") App.audio.unlock();
    if (name === "fullscreen") toggleFullscreen();
    else if (name === "mute") toggleMuted();
    else if (screen === "title") titleCommand(name);
    else gameCommand(name);
  });

  function step(clock) {
    App.game.update(state);
    if (state.events.length === 0) return;
    App.audio.play(state.events);
    renderer.noticeEvents(state.events, clock);
    if (state.mode === "gameover" || state.mode === "cleared") recordScore();
  }

  function frame(now) {
    if (lastTime !== null) {
      // After a long stall, skip ahead instead of racing to catch up.
      unspentMs += Math.min(now - lastTime, 100);
    }
    lastTime = now;
    while (unspentMs >= stepMs) {
      if (screen === "game") step(now / 1000);
      unspentMs -= stepMs;
    }
    App.audio.updateMusic(screen === "game" && state.mode === "playing", state.fireLeft > 0);
    renderer.draw(state, App.themes[state.level.theme], unspentMs / stepMs, now / 1000, {
      screen: screen,
      difficulty: difficulty().name,
      best: save.best[save.difficulty],
      isRecord: isRecord,
      muted: save.muted
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
