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
  const DIR_NAMES = ["up", "left", "down", "right"]; // order also settles ties
  const WALLS = "#FGS";
  const WALLS_AND_CRYPT = "#FGS=c";

  // ---- Maze -----------------------------------------------------------

  function wrapCol(state, col) {
    return (col + state.cols) % state.cols;
  }

  // blocked: the maze symbols this walker may not enter
  function canEnter(state, col, row, blocked) {
    if (row < 0 || row >= state.rows) return false;
    return !blocked.includes(state.grid[row][wrapCol(state, col)]);
  }

  // The gate is where enemies head when leaving the crypt: the path just above it.
  function findCryptExit(state) {
    for (let row = 0; row < state.rows; row++) {
      const col = state.grid[row].indexOf("=");
      if (col >= 0) return { col: col, row: row - 1 };
    }
    return null;
  }

  // ---- Setup ----------------------------------------------------------

  // mode is one of: "ready", "playing", "paused", "caught", "cleared"
  function createGame(level, config) {
    const state = {
      mode: "ready",
      level: level,
      config: config,
      grid: level.maze.map(function (row) { return row.split(""); }),
      cols: level.maze[0].length,
      rows: level.maze.length,
      souls: [],          // souls[row][col] is true while a soul is there
      soulsTotal: 0,
      soulsCollected: 0,
      time: 0,            // seconds of actual play
      stepSeconds: 1 / config.stepsPerSecond,
      timesCaught: 0,
      caughtTimeLeft: 0,  // counts down while mode is "caught"
      cryptExit: null,
      player: null,
      enemies: []
    };

    for (let row = 0; row < state.rows; row++) {
      state.souls.push([]);
      for (let col = 0; col < state.cols; col++) {
        const symbol = state.grid[row][col];
        state.souls[row].push(symbol === ".");
        if (symbol === ".") state.soulsTotal++;
      }
    }
    state.cryptExit = findCryptExit(state);
    placeWalkers(state);
    return state;
  }

  // Put everyone at their starting places. Collected souls stay collected.
  function placeWalkers(state) {
    for (let row = 0; row < state.rows; row++) {
      const col = state.grid[row].indexOf("P");
      if (col >= 0) state.player = createWalker(col, row, state.config.playerSpeed);
    }
    state.enemies = state.level.enemies.map(function (start) {
      const settings = state.config.enemies[start.kind];
      const enemy = createWalker(start.col, start.row, settings.speed);
      enemy.kind = start.kind;
      enemy.dir = "up";
      enemy.phase = "waiting";  // then "leaving" the crypt, then "hunting"
      enemy.waitLeft = settings.waitSeconds;
      return enemy;
    });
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

  // Move one step. choose(state, walker) is called at each tile center and
  // sets walker.dir and walker.moving.
  function moveWalker(state, w, choose) {
    let distance = w.speed * state.stepSeconds;
    while (distance > 0) {
      if (w.progress === 0) {
        choose(state, w);
        if (!w.moving) break;
      }
      const step = Math.min(distance, 1 - w.progress);
      w.progress += step;
      distance -= step;
      if (w.progress > 1 - 1e-9) {
        w.col = wrapCol(state, w.col + DIRS[w.dir].dx);
        w.row += DIRS[w.dir].dy;
        w.progress = 0;
      }
    }
    w.x = w.col + DIRS[w.dir].dx * w.progress;
    w.y = w.row + DIRS[w.dir].dy * w.progress;
  }

  // At the center of a tile: take the remembered turn if it is open,
  // otherwise carry on, otherwise stop.
  function choosePlayerDirection(state, p) {
    const wanted = DIRS[p.wanted];
    const ahead = DIRS[p.dir];
    if (canEnter(state, p.col + wanted.dx, p.row + wanted.dy, WALLS_AND_CRYPT)) {
      p.dir = p.wanted;
      p.moving = true;
    } else if (!canEnter(state, p.col + ahead.dx, p.row + ahead.dy, WALLS_AND_CRYPT)) {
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

    moveWalker(state, p, choosePlayerDirection);
  }

  function collectSoul(state) {
    const col = wrapCol(state, Math.round(state.player.x));
    const row = Math.round(state.player.y);
    if (!state.souls[row][col]) return;
    state.souls[row][col] = false;
    state.soulsCollected++;
    if (state.soulsCollected === state.soulsTotal) state.mode = "cleared";
  }

  // ---- Enemies --------------------------------------------------------

  // The tile each kind of enemy is trying to reach.
  const TARGETS = {
    zombie: function (state) {
      return { col: Math.round(state.player.x), row: Math.round(state.player.y) };
    }
  };

  // Take whichever opening is closest to the target in a straight line.
  // Enemies never turn back, which is what lets a player shake them off.
  function chooseEnemyDirection(state, enemy) {
    const exit = state.cryptExit;
    if (enemy.phase === "leaving" && enemy.col === exit.col && enemy.row === exit.row) {
      enemy.phase = "hunting";
    }
    const leaving = enemy.phase === "leaving";
    const target = leaving ? exit : TARGETS[enemy.kind](state, enemy);
    const blocked = leaving ? WALLS : WALLS_AND_CRYPT;
    const back = DIRS[enemy.dir].opposite;

    let best = null;
    let bestDistance = Infinity;
    DIR_NAMES.forEach(function (name) {
      const col = enemy.col + DIRS[name].dx;
      const row = enemy.row + DIRS[name].dy;
      if (name === back || !canEnter(state, col, row, blocked)) return;
      const dx = target.col - col;
      const dy = target.row - row;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        best = name;
        bestDistance = distance;
      }
    });
    enemy.dir = best || back;
    enemy.moving = true;
  }

  function moveEnemy(state, enemy) {
    if (enemy.phase === "waiting") {
      enemy.waitLeft -= state.stepSeconds;
      if (enemy.waitLeft > 0) return;
      enemy.phase = "leaving";
    }
    moveWalker(state, enemy, chooseEnemyDirection);
  }

  function checkCaught(state) {
    const p = state.player;
    const caught = state.enemies.some(function (enemy) {
      let dx = Math.abs(enemy.x - p.x);
      dx = Math.min(dx, Math.abs(state.cols - dx)); // measured through the tunnel too
      return Math.hypot(dx, enemy.y - p.y) < state.config.catchDistance;
    });
    if (!caught) return;
    state.mode = "caught";
    state.timesCaught++;
    state.caughtTimeLeft = state.config.caughtSeconds;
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
    [state.player].concat(state.enemies).forEach(function (w) {
      w.prevX = w.x;
      w.prevY = w.y;
    });
    if (state.mode === "caught") {
      state.caughtTimeLeft -= state.stepSeconds;
      if (state.caughtTimeLeft <= 0) {
        placeWalkers(state);
        state.mode = "ready";
      }
      return;
    }
    if (state.mode !== "playing") return;
    state.time += state.stepSeconds;
    movePlayer(state);
    collectSoul(state);
    if (state.mode !== "playing") return; // that was the last soul
    state.enemies.forEach(function (enemy) { moveEnemy(state, enemy); });
    checkCaught(state);
  }

  return { createGame: createGame, command: command, update: update };
})();
