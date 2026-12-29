// All drawing. Reads the game state and never changes it.
// Shapes are drawn in tile units: 1 is the width of one maze tile.
globalThis.App = globalThis.App || {};

App.render = (function () {
  const HUD_ROWS = 2; // space above the maze for the title and counter
  const FONT = "Georgia, 'Times New Roman', serif";

  // Repeatable "random" number 0..1, so decoration never flickers.
  function noise(a, b, c) {
    const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function pick(list, n) {
    return list[Math.floor(n * list.length)];
  }

  function circle(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function polygon(ctx, points, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.closePath();
    ctx.fill();
  }

  // ---- Maze tiles -------------------------------------------------------
  // Each function draws one tile whose top-left corner is at 0,0.
  // "same" tells which neighbours this piece joins up with.

  function drawPath(ctx, theme, col, row) {
    rect(ctx, 0, 0, 1, 1, theme.path);
    for (let i = 0; i < 5; i++) {
      const size = 0.05 + noise(col, row, i) * 0.09;
      rect(ctx, noise(col, row, i + 10) * 0.86, noise(col, row, i + 20) * 0.86,
        size * 1.5, size, pick(theme.pathSpeck, noise(col, row, i + 30)));
    }
  }

  const wallStyles = {
    hedge: function (ctx, theme, col, row, same) {
      const c = theme.hedge;
      const inset = 0.1;
      const x0 = same.left ? 0 : inset, x1 = same.right ? 1 : 1 - inset;
      const y0 = same.up ? 0 : inset, y1 = same.down ? 1 : 1 - inset;
      if (!same.down) rect(ctx, x0, y1 - 0.06, x1 - x0, 0.14, c.shadow);
      rect(ctx, x0, y0, x1 - x0, y1 - y0, c.base);
      for (let i = 0; i < 16; i++) {
        const r = 0.07 + noise(col, row, i) * 0.07;
        const x = x0 + r * 0.6 + noise(col, row, i + 40) * (x1 - x0 - r * 1.2);
        const y = y0 + r * 0.6 + noise(col, row, i + 80) * (y1 - y0 - r * 1.2);
        circle(ctx, x, y, r, pick(c.leaves, noise(col, row, i + 120)));
      }
    },

    fence: function (ctx, theme, col, row, same) {
      const c = theme.fence;
      rect(ctx, 0, 0, 1, 1, theme.ground);
      if (same.left || same.right) {
        rect(ctx, 0, 0.36, 1, 0.07, c.iron);
        rect(ctx, 0, 0.74, 1, 0.07, c.iron);
        for (let i = 0; i < 3; i++) {
          const x = 0.17 + i / 3;
          rect(ctx, x - 0.035, 0.24, 0.07, 0.66, c.iron);
          polygon(ctx, [[x - 0.09, 0.27], [x, 0.06], [x + 0.09, 0.27]], c.tip);
        }
      } else {
        rect(ctx, 0.45, 0, 0.1, 1, c.iron);
        for (let i = 0; i < 2; i++) {
          const y = 0.25 + i / 2;
          polygon(ctx, [[0.36, y], [0.5, y - 0.17], [0.64, y], [0.5, y + 0.1]], c.tip);
        }
      }
    },

    grave: function (ctx, theme, col, row) {
      const c = theme.grave;
      rect(ctx, 0, 0, 1, 1, theme.ground);
      rect(ctx, 0.12, 0.8, 0.76, 0.12, theme.hedge.shadow);
      const stone = function (grow, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0.5, 0.4, 0.26 + grow, Math.PI, 0);
        ctx.lineTo(0.76 + grow, 0.86);
        ctx.lineTo(0.24 - grow, 0.86);
        ctx.closePath();
        ctx.fill();
      };
      stone(0.05, c.edge);
      stone(0, c.stone);
      rect(ctx, 0.46, 0.27, 0.08, 0.34, c.edge);
      rect(ctx, 0.36, 0.36, 0.28, 0.08, c.edge);
      for (let i = 0; i < 4; i++) {
        circle(ctx, 0.22 + i * 0.18, 0.86, 0.06 + noise(col, row, i) * 0.05, c.moss);
      }
    },

    stone: function (ctx, theme, col, row) {
      const c = theme.stone;
      rect(ctx, 0, 0, 1, 1, c.mortar);
      for (let line = 0; line < 2; line++) {
        const y = line * 0.5 + 0.03;
        const split = line === 0 ? 0.62 : 0.34;
        [[0.02, split - 0.04], [split + 0.02, 0.96 - split]].forEach(function (b, i) {
          rect(ctx, b[0], y, b[1], 0.43, noise(col, row, line * 2 + i) > 0.5 ? c.base : c.light);
          rect(ctx, b[0], y + 0.36, b[1], 0.07, c.base);
        });
      }
    }
  };

  function drawCryptFloor(ctx, theme, col, row, withCoffin) {
    const c = theme.crypt;
    rect(ctx, 0, 0, 1, 1, c.floor);
    rect(ctx, 0, 0.96, 1, 0.04, c.line);
    rect(ctx, 0.96, 0, 0.04, 1, c.line);
    if (!withCoffin) return;
    polygon(ctx, [[0.32, -0.05], [0.68, -0.05], [0.84, 0.3], [0.66, 1.1], [0.34, 1.1], [0.16, 0.3]], c.coffin);
    polygon(ctx, [[0.37, 0.02], [0.63, 0.02], [0.75, 0.31], [0.61, 1.03], [0.39, 1.03], [0.25, 0.31]], c.coffinLid);
    rect(ctx, 0.47, 0.18, 0.06, 0.48, c.coffin);
    rect(ctx, 0.36, 0.3, 0.28, 0.06, c.coffin);
  }

  function drawGate(ctx, theme) {
    const c = theme.crypt;
    rect(ctx, 0, 0, 1, 1, c.floor);
    for (let i = 0; i < 5; i++) rect(ctx, 0.08 + i * 0.2, 0.1, 0.06, 0.8, c.gate);
    rect(ctx, 0, 0.2, 1, 0.08, c.gate);
    rect(ctx, 0, 0.72, 1, 0.08, c.gate);
  }

  function drawMaze(ctx, state, theme) {
    const symbolAt = function (col, row) {
      return state.grid[row] ? state.grid[row][col] : undefined;
    };
    // Fences only join other fences; every other wall joins any wall.
    const joins = function (style, col, row) {
      const other = theme.walls[symbolAt(col, row)];
      return style === "fence" ? other === "fence" : other !== undefined;
    };
    // Paths and crypt floor go first so wall edges and coffins sit on top.
    for (let layer = 0; layer < 2; layer++) {
      for (let row = 0; row < state.rows; row++) {
        for (let col = 0; col < state.cols; col++) {
          const symbol = symbolAt(col, row);
          const style = theme.walls[symbol];
          ctx.save();
          ctx.translate(col, row);
          if (layer === 0) {
            if (symbol === "c") drawCryptFloor(ctx, theme, col, row, false);
            else drawPath(ctx, theme, col, row);
          } else if (style) {
            wallStyles[style](ctx, theme, col, row, {
              up: joins(style, col, row - 1), down: joins(style, col, row + 1),
              left: joins(style, col - 1, row), right: joins(style, col + 1, row)
            });
          } else if (symbol === "=") {
            drawGate(ctx, theme);
          } else if (symbol === "c" && col % 2 === 1 &&
                     symbolAt(col, row - 1) === "c" && symbolAt(col, row + 1) === "c") {
            drawCryptFloor(ctx, theme, col, row, true);
          }
          ctx.restore();
        }
      }
    }
  }

  // ---- Souls and characters ---------------------------------------------
  // Drawn around their own center at 0,0.

  function drawSoul(ctx, theme, clock, seed) {
    const c = theme.soul;
    const sway = Math.sin(clock * 3 + seed) * 0.05;
    ctx.translate(0, Math.sin(clock * 2 + seed * 1.7) * 0.05);
    circle(ctx, 0, 0, 0.27, "rgba(" + c.glow + ",0.13)");
    circle(ctx, 0, 0, 0.19, "rgba(" + c.glow + ",0.22)");
    // A little flame-shaped wisp
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(-0.11, 0.03);
    ctx.quadraticCurveTo(-0.1, -0.1, sway, -0.24);
    ctx.quadraticCurveTo(0.1, -0.1, 0.11, 0.03);
    ctx.arc(0, 0.03, 0.11, 0, Math.PI);
    ctx.fill();
    circle(ctx, 0, 0.04, 0.055, c.core);
  }

  function drawGravekeeper(ctx, player, clock) {
    const stride = player.moving ? Math.sin(clock * 16) : 0;
    const side = player.dir === "left" ? -1 : 1;
    const faceX = player.dir === "left" || player.dir === "right" ? 0.07 : 0;
    const back = player.dir === "up";

    ctx.save();
    ctx.scale(side, 1);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 0.47, 0.34, 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    rect(ctx, -0.18, 0.32 - Math.max(0, stride) * 0.08, 0.14, 0.14, "#1c1512");
    rect(ctx, 0.05, 0.32 - Math.max(0, -stride) * 0.08, 0.14, 0.14, "#1c1512");

    ctx.translate(0, -Math.abs(stride) * 0.035);

    // Shovel across the back
    const shovel = function () {
      ctx.save();
      ctx.rotate(-0.5);
      rect(ctx, -0.025, -0.52, 0.05, 0.8, "#80603c");
      rect(ctx, -0.09, -0.68, 0.18, 0.2, "#aab2c2");
      ctx.restore();
    };
    if (!back) shovel();

    // Coat, belt and scarf
    polygon(ctx, [[-0.19, -0.1], [0.19, -0.1], [0.29, 0.37], [-0.29, 0.37]], "#574a78");
    polygon(ctx, [[-0.19, -0.1], [-0.02, -0.1], [-0.06, 0.37], [-0.29, 0.37]], "#453a62");
    rect(ctx, -0.23, 0.12, 0.46, 0.06, "#241d30");
    rect(ctx, -0.18, -0.13, 0.36, 0.09, "#b8493f");

    // Head
    if (back) {
      circle(ctx, 0, -0.23, 0.17, "#cfc9bd");
    } else {
      circle(ctx, faceX, -0.23, 0.17, "#e6bd98");
      circle(ctx, faceX, -0.13, 0.11, "#d8d3c8"); // beard
      circle(ctx, faceX * 1.9 - 0.06, -0.24, 0.026, "#20161a");
      circle(ctx, faceX * 1.9 + 0.06, -0.24, 0.026, "#20161a");
    }

    // Wide-brimmed hat
    ctx.fillStyle = "#2c2738";
    ctx.beginPath();
    ctx.ellipse(faceX * 0.6, -0.33, 0.32, 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    polygon(ctx, [[-0.17, -0.34], [-0.11, -0.58], [0.12, -0.55], [0.18, -0.34]], "#393349");
    rect(ctx, -0.16, -0.41, 0.33, 0.06, "#b8493f");

    if (back) shovel();

    // Arm and lantern
    ctx.translate(0.32, 0.05);
    ctx.rotate(stride * 0.12);
    rect(ctx, -0.15, -0.05, 0.17, 0.08, "#574a78");
    circle(ctx, 0.02, 0.17, 0.2, "rgba(255,190,95,0.3)");
    rect(ctx, -0.01, 0, 0.03, 0.08, "#2a2320");
    rect(ctx, -0.07, 0.07, 0.16, 0.2, "#2a2320");
    rect(ctx, -0.045, 0.1, 0.11, 0.14, "#ffd27a");
    circle(ctx, 0.01, 0.18, 0.035, "#fff6d8");
    ctx.restore();
  }

  function drawZombie(ctx, zombie, clock) {
    const lurch = Math.sin(clock * 7);
    const side = zombie.dir === "left" ? -1 : 1;
    const sideways = zombie.dir === "left" || zombie.dir === "right";
    const back = zombie.dir === "up" && zombie.phase !== "waiting";
    const skin = "#8fbf6a", skinDark = "#6b964e", coat = "#7a4f38", coatDark = "#5b3929";

    ctx.save();
    ctx.scale(side, 1);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 0.47, 0.32, 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // One foot steps, the other drags
    rect(ctx, -0.19, 0.3, 0.13, 0.16, "#39414f");
    rect(ctx, 0.05 + lurch * 0.04, 0.3 - Math.max(0, lurch) * 0.07, 0.13, 0.16, "#39414f");
    ctx.rotate(lurch * 0.09);

    const arms = function () {
      const reach = lurch * 0.03;
      if (sideways) {
        rect(ctx, 0.05, -0.08 + reach, 0.24, 0.1, coatDark);
        rect(ctx, 0.29, -0.08 + reach, 0.17, 0.09, skin);
        rect(ctx, 0.03, 0.04 - reach, 0.2, 0.1, coat);
        rect(ctx, 0.23, 0.04 - reach, 0.17, 0.09, skinDark);
      } else {
        rect(ctx, -0.31, -0.06, 0.11, 0.2, coatDark);
        rect(ctx, 0.2, -0.06, 0.11, 0.2, coatDark);
        rect(ctx, -0.31, 0.14 + reach, 0.11, 0.13, skin);
        rect(ctx, 0.2, 0.14 - reach, 0.11, 0.13, skin);
      }
    };
    if (back) arms();

    // Torn coat with a ragged hem
    polygon(ctx, [[-0.22, -0.13], [0.22, -0.13], [0.25, 0.36], [0.14, 0.27], [0.05, 0.37],
      [-0.05, 0.28], [-0.15, 0.37], [-0.25, 0.29]], coat);
    if (!back) {
      polygon(ctx, [[-0.07, -0.13], [0.09, -0.13], [0.03, 0.17]], "#c9c2a4");
      rect(ctx, -0.17, 0.12, 0.09, 0.08, skinDark); // hole in the coat
      arms();
    }

    // Lopsided head
    ctx.translate(sideways ? 0.06 : 0, -0.3);
    ctx.rotate(0.12 + lurch * 0.06);
    rect(ctx, -0.18, -0.2, 0.36, 0.34, skin);
    rect(ctx, -0.13, 0.12, 0.26, 0.07, skinDark);
    polygon(ctx, [[-0.2, -0.12], [-0.2, -0.24], [-0.08, -0.29], [0.02, -0.23], [0.12, -0.28],
      [0.2, -0.2], [0.19, -0.12], [0.07, -0.16], [-0.05, -0.11]], "#33283a");
    if (back) {
      rect(ctx, -0.18, -0.17, 0.36, 0.2, "#33283a");
    } else {
      const look = sideways ? 0.05 : 0;
      circle(ctx, -0.08 + look, -0.02, 0.065, "#26301f");
      circle(ctx, 0.09 + look, -0.02, 0.05, "#26301f");
      circle(ctx, -0.08 + look, -0.02, 0.035, "#ffe45c");
      circle(ctx, 0.09 + look, -0.02, 0.027, "#ffe45c");
      rect(ctx, -0.08 + look, 0.09, 0.17, 0.045, "#26301f");
      rect(ctx, -0.03 + look, 0.09, 0.035, 0.025, "#efe9cf");
    }
    ctx.restore();
  }

  const enemyArt = { zombie: drawZombie };

  // ---- Light and text -----------------------------------------------------

  function drawNight(ctx, state, theme, x, y, clock) {
    const flicker = 1 + Math.sin(clock * 9) * 0.015 + Math.sin(clock * 23) * 0.01;
    const radius = 5.5 * flicker;
    // Darkness that clears near the lantern; the maze is still readable everywhere.
    let g = ctx.createRadialGradient(x, y, 0.5, x, y, radius);
    g.addColorStop(0, "rgba(" + theme.night + ",0)");
    g.addColorStop(1, "rgba(" + theme.night + "," + theme.nightStrength + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.cols, state.rows);

    g = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.75);
    g.addColorStop(0, "rgba(" + theme.lantern + ",0.34)");
    g.addColorStop(1, "rgba(" + theme.lantern + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.cols, state.rows);
  }

  function text(ctx, message, x, y, size, color, align) {
    ctx.font = size + "px " + FONT;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(message, x, y);
  }

  function messageFor(state, title) {
    if (state.mode === "ready" && state.timesCaught > 0) {
      return ["The dead caught you", "Your souls are safe", "Press a direction to continue"];
    }
    if (state.mode === "ready") {
      return [title, state.level.name, "Press an arrow key or WASD to begin", "P pause    F fullscreen"];
    }
    if (state.mode === "paused") return ["Paused", state.level.name, "Press P to continue"];
    if (state.mode === "cleared") {
      return ["The souls are at rest", "All " + state.soulsTotal + " collected", "Press Enter to play again"];
    }
    return null;
  }

  // Where a walker appears between the last two rule steps (center, in tiles).
  function positionOf(walker, blend, cols) {
    let fromX = walker.prevX;
    if (fromX - walker.x > 1) fromX -= cols;       // just wrapped through the tunnel
    else if (walker.x - fromX > 1) fromX += cols;
    return {
      x: fromX + (walker.x - fromX) * blend + 0.5,
      y: walker.prevY + (walker.y - walker.prevY) * blend + 0.5
    };
  }

  // ---- Renderer -------------------------------------------------------------

  function create(canvas, title) {
    const ctx = canvas.getContext("2d");
    const mazeCanvas = document.createElement("canvas"); // the maze, drawn once per size
    let mazeKey = "";

    // Match the canvas to the window and return the size of a tile in real pixels.
    function fit(state) {
      const ratio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(window.innerWidth * ratio));
      const height = Math.max(1, Math.round(window.innerHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      // Whole pixels keep tile edges crisp.
      return Math.max(1, Math.floor(Math.min(width / state.cols, height / (state.rows + HUD_ROWS))));
    }

    function refreshMaze(state, theme, tile) {
      const key = state.level.name + "/" + tile;
      if (key === mazeKey) return;
      mazeKey = key;
      mazeCanvas.width = state.cols * tile;
      mazeCanvas.height = state.rows * tile;
      const mazeCtx = mazeCanvas.getContext("2d");
      mazeCtx.scale(tile, tile);
      drawMaze(mazeCtx, state, theme);
    }

    // blend: 0..1 between the last two rule steps, for smooth motion.
    // clock: seconds, for idle animation only.
    function draw(state, theme, blend, clock) {
      const tile = fit(state);
      refreshMaze(state, theme, tile);
      const left = Math.floor((canvas.width - state.cols * tile) / 2);
      const top = Math.floor((canvas.height - (state.rows + HUD_ROWS) * tile) / 2) + HUD_ROWS * tile;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = theme.page;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(mazeCanvas, left, top);

      // Text uses pixel sizes; very small font sizes misbehave when scaled up.
      const hudY = top - HUD_ROWS * tile * 0.5;
      text(ctx, title, left + tile * 0.4, hudY, tile * 1.05, theme.text, "left");
      text(ctx, "Souls  " + state.soulsCollected + " / " + state.soulsTotal,
        left + (state.cols - 0.4) * tile, hudY, tile * 0.8, theme.accent, "right");

      // From here on, draw in tiles and keep everything inside the maze.
      ctx.save();
      ctx.setTransform(tile, 0, 0, tile, left, top);
      ctx.beginPath();
      ctx.rect(0, 0, state.cols, state.rows);
      ctx.clip();

      const playerAt = positionOf(state.player, blend, state.cols);
      drawNight(ctx, state, theme, playerAt.x, playerAt.y, clock);

      for (let row = 0; row < state.rows; row++) {
        for (let col = 0; col < state.cols; col++) {
          if (!state.souls[row][col]) continue;
          ctx.save();
          ctx.translate(col + 0.5, row + 0.5);
          drawSoul(ctx, theme, clock, col * 1.3 + row * 2.1);
          ctx.restore();
        }
      }

      // Drawn three times so both halves show while passing through the tunnel.
      const animationClock = state.mode === "playing" ? clock : 0;
      const place = function (at, tilt, drawIt) {
        [-state.cols, 0, state.cols].forEach(function (shift) {
          ctx.save();
          ctx.translate(at.x + shift, at.y - 0.04);
          ctx.rotate(tilt);
          drawIt();
          ctx.restore();
        });
      };
      // When caught, the gravekeeper topples over.
      const fall = state.mode === "caught"
        ? Math.min(1, (state.config.caughtSeconds - state.caughtTimeLeft) * 2.5) : 0;
      place(playerAt, -fall * Math.PI / 2, function () {
        drawGravekeeper(ctx, state.player, animationClock);
      });
      state.enemies.forEach(function (enemy) {
        place(positionOf(enemy, blend, state.cols), 0, function () {
          enemyArt[enemy.kind](ctx, enemy, animationClock);
        });
      });
      ctx.restore();

      const lines = messageFor(state, title);
      if (lines) {
        const cx = left + state.cols * tile / 2;
        const cy = top + state.rows * tile / 2;
        const boxW = 17 * tile, boxH = (lines.length * 1.5 + 2) * tile;
        ctx.fillStyle = "rgba(8,8,18,0.9)";
        ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = Math.max(1, tile * 0.06);
        ctx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
        lines.forEach(function (line, i) {
          const lineY = cy + (i - (lines.length - 1) / 2) * 1.5 * tile;
          if (i === 0) text(ctx, line, cx, lineY, tile * 1.45, theme.accent, "center");
          else text(ctx, line, cx, lineY, tile * 0.78, i === 1 ? theme.text : theme.textDim, "center");
        });
      }
    }

    return { draw: draw };
  }

  return { create: create };
})();
