// Game rules. Works on plain data: no drawing, keyboard or browser calls,
// so this file can be translated to another language on its own.
//
// Outside code uses: createGame, tuneConfig, command, update,
// isFleeing.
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
  const GRAVE = "G";
  const GHOST_BLOCKED = "#FS=c"; // everything but graves

  // ---- Maze -----------------------------------------------------------

  function wrapCol(state, col) {
    return (col + state.cols) % state.cols;
  }

  // blocked: the maze symbols this walker may not enter
  function canEnter(state, col, row, blocked) {
    if (row < 0 || row >= state.rows) return false;
    return !blocked.includes(state.grid[row][wrapCol(state, col)]);
  }

  function isGrave(state, col, row) {
    return state.grid[row][wrapCol(state, col)] === GRAVE;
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

  // A copy of the settings adjusted for one entry of config.difficulties and
  // for how hard the level is.
  function tuneConfig(config, difficulty, level) {
    const speedUp = difficulty.enemySpeed * level.enemySpeed;
    const enemies = {};
    Object.keys(config.enemies).forEach(function (kind) {
      const settings = Object.assign({}, config.enemies[kind]);
      ["speed", "graveSpeed", "retreatSpeed"].forEach(function (key) {
        if (settings[key]) settings[key] = Math.min(settings[key] * speedUp, config.maxEnemySpeed);
      });
      enemies[kind] = settings;
    });
    return Object.assign({}, config, {
      enemies: enemies,
      holyFire: Object.assign({}, config.holyFire, {
        seconds: difficulty.fireSeconds * level.fireTime
      })
    });
  }

  // mode is one of: "ready", "playing", "paused", "caught", "cleared", "gameover"
  // carried: { score, lives } from the level before, or nothing for a new game.
  function createGame(level, config, carried) {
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
      score: carried ? carried.score : 0,
      lives: carried ? carried.lives : config.lives,
      burnCombo: 0,       // enemies caught during the current holy fire
      // What happened in the latest step, for sound and effects. Each has a type:
      // "soul", "fire", "burn", "caught", "gameover" or "cleared".
      events: [],
      fires: [],          // holy fire not yet taken: { col, row }
      fireLeft: 0,        // seconds of holy fire remaining, 0 when not burning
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
        if (symbol === "o") state.fires.push({ col: col, row: row });
      }
    }
    state.cryptExit = findCryptExit(state);
    placeWalkers(state);
    return state;
  }

  // Put everyone at their starting places. Souls and fires taken stay taken.
  function placeWalkers(state) {
    state.fireLeft = 0;
    for (let row = 0; row < state.rows; row++) {
      const col = state.grid[row].indexOf("P");
      if (col >= 0) state.player = createWalker(col, row, state.config.playerSpeed);
    }
    state.enemies = state.level.enemies.map(function (start) {
      const settings = state.config.enemies[start.kind];
      const enemy = createWalker(start.col, start.row, settings.speed);
      enemy.kind = start.kind;
      enemy.home = start.home;
      enemy.wandering = false;
      enemy.moodLeft = settings.chaseSeconds; // until it swaps chasing and wandering
      enemy.retreating = false;               // vampire only
      enemy.graveRestLeft = 0;                // ghost only
      enemy.resting = false;                  // skeleton only
      enemy.paceLeft = settings.dashSeconds || 0;
      enemy.dir = "up";
      // "waiting" in the crypt, "leaving" it, then "hunting". If caught during
      // holy fire: "returning" to the crypt, then "waiting" again.
      enemy.phase = "waiting";
      enemy.coffin = { col: start.col, row: start.row };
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
      wantedNext: null,   // a second turn, pressed before the first was taken
      justTurned: false,  // true from a turn until the next tile
      moving: false,
      progress: 0,        // 0..1 of the way to the next tile
      cutX: 0, cutY: 0,   // distance off the path while cutting a corner
      speed: speed,
      x: col, y: row,     // exact position in tiles
      prevX: col, prevY: row
    };
  }

  // ---- Movement -------------------------------------------------------

  function towardZero(value, amount) {
    if (value > 0) return Math.max(0, value - amount);
    return Math.min(0, value + amount);
  }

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
        w.justTurned = false;
      }
    }
    w.cutX = towardZero(w.cutX, w.speed * state.stepSeconds);
    w.cutY = towardZero(w.cutY, w.speed * state.stepSeconds);
    w.x = w.col + DIRS[w.dir].dx * w.progress + w.cutX;
    w.y = w.row + DIRS[w.dir].dy * w.progress + w.cutY;
  }

  // Turn around on the spot, even part of the way between two tiles.
  function turnBack(state, w) {
    if (w.progress > 0) {
      w.col = wrapCol(state, w.col + DIRS[w.dir].dx);
      w.row += DIRS[w.dir].dy;
      w.progress = 1 - w.progress;
    }
    w.dir = DIRS[w.dir].opposite;
    w.justTurned = false;
  }

  // At the center of a tile: take the remembered turn if it is open,
  // otherwise carry on, otherwise stop.
  function choosePlayerDirection(state, p) {
    const wanted = DIRS[p.wanted];
    const ahead = DIRS[p.dir];
    if (canEnter(state, p.col + wanted.dx, p.row + wanted.dy, WALLS_AND_CRYPT)) {
      if (p.dir !== p.wanted) p.justTurned = true;
      p.dir = p.wanted;
      p.moving = true;
    } else if (!canEnter(state, p.col + ahead.dx, p.row + ahead.dy, WALLS_AND_CRYPT)) {
      p.moving = false;
    }
  }

  // Is there an opening toward dirName, "tiles" ahead of the walker's current
  // tile (negative is behind), with a clear path to it?
  function openingAt(state, w, dirName, tiles) {
    const along = DIRS[w.dir];
    const turn = DIRS[dirName];
    const sign = tiles < 0 ? -1 : 1;
    for (let i = 1; i <= Math.abs(tiles); i++) {
      if (!canEnter(state, w.col + along.dx * i * sign, w.row + along.dy * i * sign, WALLS_AND_CRYPT)) {
        return false;
      }
    }
    return canEnter(state, w.col + along.dx * tiles + turn.dx,
      w.row + along.dy * tiles + turn.dy, WALLS_AND_CRYPT);
  }

  // Turn without being exactly at the center of the opening. The walker is put
  // on the new path at once, and cutX/cutY hold how far off it is; that shrinks
  // to nothing as it moves, which rounds the corner.
  function cutCorner(state, p, atNextTile) {
    const ahead = DIRS[p.dir];
    const past = atNextTile ? p.progress - 1 : p.progress; // beyond the opening
    if (atNextTile) {
      p.col = wrapCol(state, p.col + ahead.dx);
      p.row += ahead.dy;
    }
    p.cutX += ahead.dx * past;
    p.cutY += ahead.dy * past;
    p.dir = p.wanted;
    p.progress = 0;
    p.justTurned = true;
  }

  function isTurn(p, name) {
    return name !== p.dir && name !== DIRS[p.dir].opposite;
  }

  function enemyNear(state, col, row, tiles) {
    return state.enemies.some(function (enemy) {
      return enemy.phase === "hunting" && !isFleeing(state, enemy) && Math.hypot(enemy.x - col, enemy.y - row) < tiles;
    });
  }

  // Decide what a direction key means at the moment it is pressed.
  function pressDirection(state, name) {
    const p = state.player;

    // Two quick turns: finish the one about to happen, then take this one.
    const turnIsNext = p.moving && p.progress > 0 && isTurn(p, p.wanted) &&
      openingAt(state, p, p.wanted, 1);
    if (turnIsNext && name !== p.wanted && name !== DIRS[p.dir].opposite) {
      p.wantedNext = name;
      return;
    }

    p.wanted = name;
    p.wantedNext = null;
    if (!p.moving || !isTurn(p, name)) return;

    const comingUp = openingAt(state, p, name, 1) || openingAt(state, p, name, 2);
    const here = openingAt(state, p, name, 0);
    if (p.progress === 0 && here) return; // taken on the next step anyway

    // Just past the opening: turn now. (Straight after a turn, "here" is the
    // corridor just left, so an opening ahead is the likelier meaning.)
    if (here && p.progress <= state.config.lateTurn && !(p.justTurned && comingUp)) {
      cutCorner(state, p, false);
      return;
    }

    // Further past it, and no such turn ahead: step back to it.
    if (comingUp) return;
    let back = null;
    if (here) back = 0;
    else if (!p.justTurned && openingAt(state, p, name, -1)) back = 1;
    if (back === null || p.progress + back > state.config.goBackTiles) return;
    const missedCol = p.col - DIRS[p.dir].dx * back;
    const missedRow = p.row - DIRS[p.dir].dy * back;
    if (enemyNear(state, missedCol, missedRow, state.config.goBackSafeTiles)) return;
    turnBack(state, p);
  }

  function movePlayer(state) {
    const p = state.player;

    // Turning back is allowed anywhere, not only at tile centers.
    if (p.progress > 0 && p.wanted === DIRS[p.dir].opposite) turnBack(state, p);
    if (p.progress > 0 && isTurn(p, p.wanted) &&
        1 - p.progress <= state.config.earlyTurn && openingAt(state, p, p.wanted, 1)) {
      cutCorner(state, p, true);
    }

    moveWalker(state, p, choosePlayerDirection);

    if (p.wantedNext && p.justTurned && p.progress > 0) {
      p.wanted = p.wantedNext;
      p.wantedNext = null;
    }
  }

  function collectSoul(state) {
    const col = wrapCol(state, Math.round(state.player.x));
    const row = Math.round(state.player.y);
    if (!state.souls[row][col]) return;
    state.souls[row][col] = false;
    state.soulsCollected++;
    state.score += state.config.points.soul;
    state.events.push({ type: "soul" });
    if (state.soulsCollected === state.soulsTotal) {
      state.mode = "cleared";
      state.score += state.config.points.lifeLeft * state.lives;
      state.events.push({ type: "cleared" });
    }
  }

  // ---- Holy fire ------------------------------------------------------

  function isFleeing(state, enemy) {
    return state.fireLeft > 0 && (enemy.phase === "hunting" || enemy.phase === "leaving");
  }

  function takeFire(state) {
    const at = tileOf(state.player);
    const index = state.fires.findIndex(function (fire) {
      return fire.col === at.col && fire.row === at.row;
    });
    if (index < 0) return;
    state.fires.splice(index, 1);
    state.fireLeft = state.config.holyFire.seconds;
    state.burnCombo = 0;
    state.score += state.config.points.fire;
    state.events.push({ type: "fire", points: state.config.points.fire, x: at.col, y: at.row });
    state.enemies.forEach(function (enemy) {
      if (enemy.phase === "hunting") turnEnemyBack(state, enemy);
    });
  }

  function burn(state, enemy, settings) {
    const rewards = state.config.points.burn;
    const points = rewards[Math.min(state.burnCombo, rewards.length - 1)];
    state.burnCombo++;
    state.score += points;
    state.events.push({
      type: "burn", points: points, combo: state.burnCombo, x: enemy.x, y: enemy.y
    });
    enemy.phase = "returning";
    enemy.speed = settings.returnSpeed;
    enemy.resting = false;
    enemy.retreating = false;
  }

  // First step of the shortest route back to the coffin, through the gate.
  function chooseWayHome(state, enemy) {
    const goal = enemy.coffin;
    if (enemy.col === goal.col && enemy.row === goal.row) {
      enemy.phase = "waiting";
      enemy.waitLeft = state.config.holyFire.riseSeconds;
      enemy.moving = false;
      enemy.dir = "up";
      return;
    }
    // Spread out from the coffin until the enemy is reached.
    const seen = {};
    const queue = [goal];
    seen[goal.col + "," + goal.row] = true;
    for (let i = 0; i < queue.length; i++) {
      const tile = queue[i];
      for (const name of DIR_NAMES) {
        const col = wrapCol(state, tile.col + DIRS[name].dx);
        const row = tile.row + DIRS[name].dy;
        if (col === enemy.col && row === enemy.row) {
          enemy.dir = DIRS[name].opposite;
          enemy.moving = true;
          return;
        }
        const key = col + "," + row;
        if (seen[key] || !canEnter(state, col, row, WALLS)) continue;
        seen[key] = true;
        queue.push({ col: col, row: row });
      }
    }
  }

  // ---- Enemies --------------------------------------------------------

  function tileOf(walker) {
    return { col: Math.round(walker.x), row: Math.round(walker.y) };
  }

  // The tile each kind of enemy is trying to reach while chasing.
  // It may lie inside a wall or off the map: it only sets a direction.
  const TARGETS = {
    // Straight for the player.
    zombie: function (state) {
      return tileOf(state.player);
    },

    // Where the player is about to be.
    ghost: function (state) {
      const ahead = state.config.enemies.ghost.aheadTiles;
      const at = tileOf(state.player);
      const dir = DIRS[state.player.dir];
      return { col: at.col + dir.dx * ahead, row: at.row + dir.dy * ahead };
    },

    // The far side of the player from the zombie, so the two close in together.
    skeleton: function (state) {
      const at = tileOf(state.player);
      const zombie = state.enemies.find(function (e) { return e.kind === "zombie"; });
      if (!zombie) return at;
      const dx = state.player.x - zombie.x;
      const dy = state.player.y - zombie.y;
      const length = Math.hypot(dx, dy);
      if (length === 0) return at;
      const reach = Math.min(length, state.config.enemies.skeleton.reachTiles);
      return {
        col: Math.round(at.col + dx / length * reach),
        row: Math.round(at.row + dy / length * reach)
      };
    },

    // Straight for the player from afar, directly away when retreating.
    vampire: function (state, enemy) {
      return enemy.retreating ? awayFromPlayer(state, enemy) : tileOf(state.player);
    }
  };

  function awayFromPlayer(state, enemy) {
    const at = tileOf(state.player);
    return {
      col: enemy.col + (enemy.col - at.col) * 10,
      row: enemy.row + (enemy.row - at.row) * 10
    };
  }

  // A ghost inside a grave, or just coming out, finishes crossing instead.
  function turnEnemyBack(state, enemy) {
    if (!isGrave(state, enemy.col, enemy.row)) turnBack(state, enemy);
  }

  // Each enemy swaps between chasing and wandering on its own schedule, and
  // turns back when it does: the player's cue that it changed its mind.
  function updateMood(state, enemy, settings) {
    enemy.moodLeft -= state.stepSeconds;
    if (enemy.moodLeft > 0) return;
    enemy.wandering = !enemy.wandering;
    enemy.moodLeft = enemy.wandering ? settings.wanderSeconds : settings.chaseSeconds;
    turnEnemyBack(state, enemy);
  }

  // Hunting or fleeing, a ghost is slow inside a grave and must rest after it.
  function hauntGraves(state, ghost, settings) {
    const at = tileOf(ghost);
    if (isGrave(state, at.col, at.row)) {
      ghost.speed = settings.graveSpeed;
      ghost.graveRestLeft = settings.graveRestSeconds;
    } else {
      ghost.graveRestLeft -= state.stepSeconds;
    }
  }

  // Ways of moving that only one kind of enemy has. Run every step while hunting.
  const HABITS = {
    skeleton: function (state, enemy, settings) {
      enemy.paceLeft -= state.stepSeconds;
      if (enemy.paceLeft > 0) return;
      enemy.resting = !enemy.resting;
      enemy.paceLeft = enemy.resting ? settings.restSeconds : settings.dashSeconds;
    },

    vampire: function (state, enemy, settings) {
      const dx = state.player.x - enemy.x;
      const dy = state.player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      if (!enemy.retreating && distance < settings.retreatTiles) {
        enemy.retreating = true;
        const approaching = dx * DIRS[enemy.dir].dx + dy * DIRS[enemy.dir].dy > 0;
        if (approaching) turnEnemyBack(state, enemy);
      } else if (enemy.retreating && distance > settings.returnTiles) {
        enemy.retreating = false;
      }
      enemy.speed = enemy.retreating ? settings.retreatSpeed : settings.speed;
    }
  };

  function mayEnterGrave(state, ghost, dirName) {
    const dir = DIRS[dirName];
    const col = ghost.col + dir.dx;
    const row = ghost.row + dir.dy;
    const playerDistance = Math.hypot(state.player.x - col, state.player.y - row);
    return ghost.graveRestLeft <= 0 &&
      playerDistance > state.config.enemies.ghost.graveSafeTiles &&
      canEnter(state, col + dir.dx, row + dir.dy, GHOST_BLOCKED); // a way out
  }

  // Take whichever opening is closest to the target in a straight line.
  // Enemies do not turn back while choosing, which is what lets a player shake them off.
  function chooseEnemyDirection(state, enemy) {
    const exit = state.cryptExit;
    if (enemy.phase === "leaving" && enemy.col === exit.col && enemy.row === exit.row) {
      enemy.phase = "hunting";
    }
    const leaving = enemy.phase === "leaving";
    let target;
    if (leaving) target = exit;
    else if (isFleeing(state, enemy)) target = awayFromPlayer(state, enemy);
    else if (enemy.wandering && !enemy.retreating) target = enemy.home;
    else target = TARGETS[enemy.kind](state, enemy);
    let blocked = WALLS_AND_CRYPT;
    if (leaving) blocked = WALLS;
    else if (enemy.kind === "ghost") blocked = GHOST_BLOCKED;
    const back = DIRS[enemy.dir].opposite;

    let best = null;
    let bestDistance = Infinity;
    DIR_NAMES.forEach(function (name) {
      const col = enemy.col + DIRS[name].dx;
      const row = enemy.row + DIRS[name].dy;
      if (name === back || !canEnter(state, col, row, blocked)) return;
      if (isGrave(state, col, row) && !mayEnterGrave(state, enemy, name)) return;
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
    if (enemy.phase === "returning") {
      moveWalker(state, enemy, chooseWayHome);
      return;
    }
    if (enemy.phase === "waiting") {
      if (state.fireLeft > 0) return; // nobody rises while holy fire burns
      enemy.waitLeft -= state.stepSeconds;
      if (enemy.waitLeft > 0) return;
      enemy.phase = "leaving";
    }
    const settings = state.config.enemies[enemy.kind];
    enemy.speed = settings.speed;
    if (isFleeing(state, enemy)) {
      enemy.speed = state.config.holyFire.fleeSpeed;
      enemy.resting = false;
      enemy.retreating = false;
    } else if (enemy.phase === "hunting") {
      updateMood(state, enemy, settings);
      if (HABITS[enemy.kind]) HABITS[enemy.kind](state, enemy, settings);
      if (enemy.resting) return;
    }
    if (enemy.kind === "ghost") hauntGraves(state, enemy, settings);
    moveWalker(state, enemy, chooseEnemyDirection);
  }

  function checkCaught(state) {
    const p = state.player;
    const fire = state.config.holyFire;
    const caught = state.enemies.some(function (enemy) {
      if (enemy.phase === "returning") return false;
      let dx = Math.abs(enemy.x - p.x);
      dx = Math.min(dx, Math.abs(state.cols - dx)); // measured through the tunnel too
      const distance = Math.hypot(dx, enemy.y - p.y);
      if (isFleeing(state, enemy)) {
        if (distance < fire.burnDistance) burn(state, enemy, fire);
        return false;
      }
      return distance < state.config.catchDistance;
    });
    if (!caught) return;
    state.mode = "caught";
    state.timesCaught++;
    state.lives--;
    state.events.push({ type: "caught" });
    state.caughtTimeLeft = state.config.caughtSeconds;
  }

  // ---- Called from outside --------------------------------------------

  // name: "up", "down", "left", "right", "pause" or "focusLost"
  function command(state, name) {
    if (DIRS[name]) {
      if (state.mode === "ready") state.mode = "playing";
      if (state.mode === "playing") pressDirection(state, name);
    } else if (name === "pause") {
      if (state.mode === "playing") state.mode = "paused";
      else if (state.mode === "paused") state.mode = "playing";
    } else if (name === "focusLost") {
      if (state.mode === "playing") state.mode = "paused";
    }
  }

  // Advance the game by exactly one fixed step.
  function update(state) {
    state.events = [];
    [state.player].concat(state.enemies).forEach(function (w) {
      w.prevX = w.x;
      w.prevY = w.y;
    });
    if (state.mode === "caught") {
      state.caughtTimeLeft -= state.stepSeconds;
      if (state.caughtTimeLeft <= 0) {
        if (state.lives > 0) {
          placeWalkers(state);
          state.mode = "ready";
        } else {
          state.mode = "gameover";
          state.events.push({ type: "gameover" });
        }
      }
      return;
    }
    if (state.mode !== "playing") return;
    state.time += state.stepSeconds;
    movePlayer(state);
    collectSoul(state);
    if (state.mode !== "playing") return; // that was the last soul
    state.fireLeft = Math.max(0, state.fireLeft - state.stepSeconds);
    takeFire(state);
    state.enemies.forEach(function (enemy) { moveEnemy(state, enemy); });
    checkCaught(state);
  }

  return {
    createGame: createGame, tuneConfig: tuneConfig,
    command: command, update: update, isFleeing: isFleeing
  };
})();
