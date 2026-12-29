// Game rules. Works on plain data: no drawing, keyboard or browser calls,
// so this file can be translated to another language on its own.
//
// Outside code uses: createGame, command, update.
globalThis.App = globalThis.App || {};

App.game = (function () {
  const DIRS = {
    up:    { dx: 0,  dy: -1, opposite: "down" },
    down:  { dx: 0,  dy: 1,  opposite: "up" },
    left:  { dx: -1, dy: 0,  opposite: "right" },
    right: { dx: 1,  dy: 0,  opposite: "left" }
  };
  const BLOCKS_PLAYER = "#FGS=c";

  // ---- Maze -----------------------------------------------------------

  function wrapCol(state, col) {
    return (col + state.cols) % state.cols;
  }

  function playerCanEnter(state, col, row) {
    if (row < 0 || row >= state.rows) return false;
    return !BLOCKS_PLAYER.includes(state.grid[row][wrapCol(state, col)]);
  }

  // ---- Setup ----------------------------------------------------------

  // mode is one of: "ready", "playing", "paused", "cleared"
  function createGame(level, config) {
    const state = {
      mode: "ready",
      level: level,
      grid: level.maze.map(function (row) { return row.split(""); }),
      cols: level.maze[0].length,
      rows: level.maze.length,
      souls: [],          // souls[row][col] is true while a soul is there
      soulsTotal: 0,
      soulsCollected: 0,
      time: 0,            // seconds of actual play
      stepSeconds: 1 / config.stepsPerSecond,
      player: null
    };

    for (let row = 0; row < state.rows; row++) {
      state.souls.push([]);
      for (let col = 0; col < state.cols; col++) {
        const symbol = state.grid[row][col];
        state.souls[row].push(symbol === ".");
        if (symbol === ".") state.soulsTotal++;
        if (symbol === "P") state.player = createWalker(col, row, config.playerSpeed);
      }
    }
    return state;
  }

  // A walker is always at a tile, or part of the way from it to the next one.
  function createWalker(col, row, speed) {
    return {
      col: col, row: row,
      dir: "left",
      wanted: "left",     // the remembered turn
      moving: false,
      progress: 0,        // 0..1 of the way to the next tile
      speed: speed,
      x: col, y: row,     // exact position in tiles
      prevX: col, prevY: row
    };
  }

  // ---- Movement -------------------------------------------------------

  // At the center of a tile: take the remembered turn if it is open,
  // otherwise carry on, otherwise stop.
  function choosePlayerDirection(state, p) {
    const wanted = DIRS[p.wanted];
    const ahead = DIRS[p.dir];
    if (playerCanEnter(state, p.col + wanted.dx, p.row + wanted.dy)) {
      p.dir = p.wanted;
      p.moving = true;
    } else if (!playerCanEnter(state, p.col + ahead.dx, p.row + ahead.dy)) {
      p.moving = false;
    }
  }

  function movePlayer(state) {
    const p = state.player;

    // Turning back is allowed anywhere, not only at tile centers.
    if (p.progress > 0 && p.wanted === DIRS[p.dir].opposite) {
      p.col = wrapCol(state, p.col + DIRS[p.dir].dx);
      p.row += DIRS[p.dir].dy;
      p.progress = 1 - p.progress;
      p.dir = p.wanted;
    }

    let distance = p.speed * state.stepSeconds;
    while (distance > 0) {
      if (p.progress === 0) {
        choosePlayerDirection(state, p);
        if (!p.moving) break;
      }
      const step = Math.min(distance, 1 - p.progress);
      p.progress += step;
      distance -= step;
      if (p.progress > 1 - 1e-9) {
        p.col = wrapCol(state, p.col + DIRS[p.dir].dx);
        p.row += DIRS[p.dir].dy;
        p.progress = 0;
      }
    }

    p.x = p.col + DIRS[p.dir].dx * p.progress;
    p.y = p.row + DIRS[p.dir].dy * p.progress;
  }

  function collectSoul(state) {
    const col = wrapCol(state, Math.round(state.player.x));
    const row = Math.round(state.player.y);
    if (!state.souls[row][col]) return;
    state.souls[row][col] = false;
    state.soulsCollected++;
    if (state.soulsCollected === state.soulsTotal) state.mode = "cleared";
  }

  // ---- Called from outside --------------------------------------------

  // name: "up", "down", "left", "right", "pause" or "focusLost"
  function command(state, name) {
    if (DIRS[name]) {
      if (state.mode === "ready") state.mode = "playing";
      if (state.mode === "playing") state.player.wanted = name;
    } else if (name === "pause") {
      if (state.mode === "playing") state.mode = "paused";
      else if (state.mode === "paused") state.mode = "playing";
    } else if (name === "focusLost") {
      if (state.mode === "playing") state.mode = "paused";
    }
  }

  // Advance the game by exactly one fixed step.
  function update(state) {
    state.player.prevX = state.player.x;
    state.player.prevY = state.player.y;
    if (state.mode !== "playing") return;
    state.time += state.stepSeconds;
    movePlayer(state);
    collectSoul(state);
  }

  return { createGame: createGame, command: command, update: update };
})();
