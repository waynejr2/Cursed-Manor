// All drawing. Reads the game state and never changes it.
// Shapes are drawn in tile units: 1 is the width of one maze tile.
globalThis.App = globalThis.App || {};

App.render = (function () {
  const HUD_ROWS = 2; // space above the maze for score, lives and souls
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

  const floorStyles = {
    dirt: function (ctx, theme, col, row) {
      for (let i = 0; i < 5; i++) {
        const size = 0.05 + noise(col, row, i) * 0.09;
        rect(ctx, noise(col, row, i + 10) * 0.86, noise(col, row, i + 20) * 0.86,
          size * 1.5, size, pick(theme.pathSpeck, noise(col, row, i + 30)));
      }
    },

    // Floorboards of uneven color, with a joint in some of them
    boards: function (ctx, theme, col, row) {
      for (let i = 0; i < 4; i++) {
        rect(ctx, 0, i / 4, 1, 0.23, pick(theme.pathSpeck, noise(col, row, i)));
        if (noise(col, row, i + 9) > 0.6) rect(ctx, noise(col, row, i + 5) * 0.9, i / 4, 0.03, 0.23, theme.path);
      }
    },

    // Worn slabs, some of them cracked
    slabs: function (ctx, theme, col, row) {
      rect(ctx, 0.03, 0.03, 0.94, 0.94, pick(theme.pathSpeck, noise(col, row, 1)));
      if (noise(col, row, 2) > 0.65) {
        const x = 0.2 + noise(col, row, 3) * 0.5;
        ctx.strokeStyle = theme.path;
        ctx.lineWidth = 0.04;
        ctx.beginPath();
        ctx.moveTo(x, 0.03);
        ctx.lineTo(x + 0.15, 0.4);
        ctx.lineTo(x - 0.05, 0.7);
        ctx.stroke();
      }
    }
  };

  function drawPath(ctx, theme, col, row) {
    rect(ctx, 0, 0, 1, 1, theme.path);
    floorStyles[theme.floor](ctx, theme, col, row);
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

    // Indoor wall: a wooden top, and papered front where it faces the room.
    panel: function (ctx, theme, col, row, same) {
      const c = theme.panel;
      const x0 = same.left ? 0 : 0.08, x1 = same.right ? 1 : 0.92;
      const y0 = same.up ? 0 : 0.08;
      const front = same.down ? 1 : 0.42;
      rect(ctx, x0, y0, x1 - x0, front - y0, c.top);
      if (!same.up) rect(ctx, x0, y0, x1 - x0, 0.06, c.edge);
      if (!same.left) rect(ctx, x0, y0, 0.06, front - y0, c.edge);
      if (!same.right) rect(ctx, x1 - 0.06, y0, 0.06, front - y0, c.edge);
      if (same.down) return;
      rect(ctx, x0, front, x1 - x0, 0.56, c.paper);
      for (let x = 0.12; x < 0.9; x += 0.22) rect(ctx, x, front, 0.08, 0.4, c.stripe);
      rect(ctx, x0, front, x1 - x0, 0.05, c.edge);
      rect(ctx, x0, 0.82, x1 - x0, 0.16, c.board);
      if (noise(col, row, 4) > 0.8) {
        circle(ctx, 0.5, 0.58, 0.2, "rgba(255,200,110,0.25)");
        rect(ctx, 0.47, 0.6, 0.06, 0.14, "#efe6cf");
        circle(ctx, 0.5, 0.56, 0.05, c.candle);
      }
    },

    portrait: function (ctx, theme, col, row, same) {
      const c = theme.portrait;
      wallStyles.panel(ctx, theme, col, row, same);
      rect(ctx, 0.14, 0.04, 0.72, 0.9, c.frameDark);
      rect(ctx, 0.17, 0.07, 0.66, 0.84, c.frame);
      rect(ctx, 0.25, 0.15, 0.5, 0.68, c.canvas);
      polygon(ctx, [[0.29, 0.83], [0.38, 0.58], [0.62, 0.58], [0.71, 0.83]], c.coat);
      circle(ctx, 0.5, 0.42, 0.15, c.skin);
      rect(ctx, 0.35, 0.25, 0.3, 0.09, noise(col, row, 1) > 0.5 ? "#4a3326" : "#8d8792");
      circle(ctx, 0.445, 0.42, 0.028, c.canvas);
      circle(ctx, 0.555, 0.42, 0.028, c.canvas);
      rect(ctx, 0.45, 0.5, 0.1, 0.02, c.canvas);
    },

    // Rough stone, with a skull resting in some of the gaps.
    rock: function (ctx, theme, col, row, same) {
      const c = theme.rock;
      const x0 = same.left ? 0 : 0.07, x1 = same.right ? 1 : 0.93;
      const y0 = same.up ? 0 : 0.07, y1 = same.down ? 1 : 0.93;
      if (!same.down) rect(ctx, x0, y1 - 0.02, x1 - x0, 0.09, c.shade);
      rect(ctx, x0, y0, x1 - x0, y1 - y0, c.base);
      const midX = x0 + (x1 - x0) * (0.4 + noise(col, row, 1) * 0.2);
      const midY = y0 + (y1 - y0) * (0.4 + noise(col, row, 2) * 0.2);
      [[x0, y0, midX, midY], [midX, y0, x1, midY], [x0, midY, midX, y1], [midX, midY, x1, y1]]
        .forEach(function (b, i) {
          const g = 0.03;
          const fill = pick(c.stones, noise(col, row, i + 5));
          polygon(ctx, [[b[0] + g * 2, b[1] + g], [b[2] - g, b[1] + g * 1.6], [b[2] - g * 1.6, b[3] - g],
            [b[0] + g, b[3] - g * 1.8]], fill);
        });
      if (noise(col, row, 11) > 0.84) {
        circle(ctx, 0.5, 0.5, 0.3, c.boneDark);
        circle(ctx, 0.5, 0.45, 0.19, c.bone);
        rect(ctx, 0.4, 0.56, 0.2, 0.13, c.bone);
        circle(ctx, 0.43, 0.46, 0.05, c.boneDark);
        circle(ctx, 0.57, 0.46, 0.05, c.boneDark);
        rect(ctx, 0.47, 0.6, 0.02, 0.09, c.boneDark);
        rect(ctx, 0.53, 0.6, 0.02, 0.09, c.boneDark);
      }
    },

    // A stone coffin with a carved sleeper on its lid.
    tomb: function (ctx, theme) {
      const c = theme.tomb;
      rect(ctx, 0, 0, 1, 1, theme.rock.shade);
      polygon(ctx, [[0.3, 0.03], [0.7, 0.03], [0.88, 0.28], [0.74, 0.97], [0.26, 0.97], [0.12, 0.28]], c.edge);
      polygon(ctx, [[0.33, 0.08], [0.67, 0.08], [0.81, 0.3], [0.69, 0.9], [0.31, 0.9], [0.19, 0.3]], c.slab);
      circle(ctx, 0.5, 0.27, 0.11, c.carve);
      polygon(ctx, [[0.36, 0.42], [0.64, 0.42], [0.58, 0.84], [0.42, 0.84]], c.carve);
      rect(ctx, 0.47, 0.44, 0.06, 0.32, c.slab);
      rect(ctx, 0.39, 0.51, 0.22, 0.06, c.slab);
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

  function drawFlame(ctx, theme, clock, seed, size) {
    const c = theme.fire;
    [[1, c.outer], [0.68, c.inner], [0.36, c.core]].forEach(function (layer, i) {
      const s = size * layer[0];
      const lean = Math.sin(clock * 9 + seed + i) * 0.12 * s;
      const height = s * (1.5 + Math.sin(clock * 13 + seed * 2 + i) * 0.15);
      ctx.fillStyle = layer[1];
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0);
      ctx.quadraticCurveTo(-s * 0.55, -height * 0.5, lean, -height);
      ctx.quadraticCurveTo(s * 0.55, -height * 0.5, s * 0.5, 0);
      ctx.quadraticCurveTo(0, s * 0.35, -s * 0.5, 0);
      ctx.fill();
    });
  }

  // Holy fire: a flame in a standing bowl.
  function drawBrazier(ctx, theme, clock, seed) {
    const c = theme.fire;
    const pulse = 1 + Math.sin(clock * 4 + seed) * 0.08;
    circle(ctx, 0, -0.08, 0.72 * pulse, "rgba(" + c.glow + ",0.13)");
    circle(ctx, 0, -0.08, 0.48 * pulse, "rgba(" + c.glow + ",0.22)");
    rect(ctx, -0.04, 0.2, 0.08, 0.2, c.bowlDark);
    polygon(ctx, [[-0.2, 0.44], [0.2, 0.44], [0.08, 0.34], [-0.08, 0.34]], c.bowlDark);
    ctx.translate(0, 0.12);
    drawFlame(ctx, theme, clock, seed, 0.4);
    ctx.translate(0, -0.12);
    polygon(ctx, [[-0.3, 0.08], [0.3, 0.08], [0.16, 0.27], [-0.16, 0.27]], c.bowl);
    rect(ctx, -0.32, 0.06, 0.64, 0.06, c.bowlDark);
  }

  // What is left of a caught enemy: ash and two embers, blown back to the crypt.
  function drawAshes(ctx, theme, clock) {
    for (let i = 0; i < 6; i++) {
      const angle = clock * 5 + i * 1.05;
      circle(ctx, Math.cos(angle) * 0.2, Math.sin(angle * 1.3) * 0.14, 0.09 + (i % 3) * 0.03,
        "rgba(150,146,160,0.4)");
    }
    circle(ctx, -0.08, -0.02, 0.05, theme.fire.outer);
    circle(ctx, 0.08, -0.02, 0.05, theme.fire.outer);
    circle(ctx, -0.08, -0.02, 0.022, theme.fire.core);
    circle(ctx, 0.08, -0.02, 0.022, theme.fire.core);
  }

  // Holy fire around the gravekeeper, with a ring that runs down with the time left.
  function drawFireTimer(ctx, theme, share, warning, clock) {
    const c = theme.fire;
    const strength = warning ? 0.35 + 0.3 * Math.sin(clock * 20) : 1;
    circle(ctx, 0, 0, 0.75, "rgba(" + c.glow + "," + 0.22 * strength + ")");
    ctx.lineWidth = 0.08;
    ctx.strokeStyle = "rgba(" + c.glow + ",0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 0.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = c.inner;
    ctx.beginPath();
    ctx.arc(0, 0, 0.75, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
    ctx.stroke();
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

  function drawShadow(ctx, width) {
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(0, 0.47, width, 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Which way a character faces, as small offsets for eyes and head.
  function facing(walker) {
    return {
      side: walker.dir === "left" ? -1 : 1,
      sideways: walker.dir === "left" || walker.dir === "right",
      back: walker.dir === "up" && walker.phase !== "waiting"
    };
  }

  // A veiled mourner, drifting above the ground.
  function drawGhost(ctx, ghost, clock) {
    const f = facing(ghost);
    const drift = Math.sin(clock * 3);
    const look = f.sideways ? 0.06 : 0;
    drawShadow(ctx, 0.2);
    ctx.scale(f.side, 1);
    ctx.translate(0, -0.07 + drift * 0.04);
    circle(ctx, 0, -0.05, 0.5, "rgba(200,170,255,0.12)");

    // Gown narrowing into a trailing wisp
    const trail = f.sideways ? -0.26 : drift * 0.08;
    ctx.fillStyle = "rgba(190,168,240,0.9)";
    ctx.beginPath();
    ctx.moveTo(-0.17, -0.12);
    ctx.quadraticCurveTo(-0.34, 0.2, trail - 0.08, 0.5);
    ctx.quadraticCurveTo(trail + 0.06, 0.36, trail + 0.16, 0.44);
    ctx.quadraticCurveTo(0.32, 0.2, 0.17, -0.12);
    ctx.fill();

    // Long sleeves
    polygon(ctx, [[-0.15, -0.06], [-0.38, 0.1 + drift * 0.03], [-0.3, 0.22], [-0.12, 0.1]], "#cdbbf5");
    polygon(ctx, [[0.15, -0.06], [0.38, 0.1 - drift * 0.03], [0.3, 0.22], [0.12, 0.1]], "#cdbbf5");

    // Veil and face
    polygon(ctx, [[-0.13, -0.48], [0.13, -0.48], [0.25, -0.2], [0.27, 0.06], [-0.27, 0.06], [-0.25, -0.2]], "#e9e0ff");
    circle(ctx, 0, -0.38, 0.17, "#e9e0ff");
    if (!f.back) {
      circle(ctx, look, -0.26, 0.15, "#4a3a72");
      circle(ctx, look - 0.06, -0.28, 0.035, "#ffffff");
      circle(ctx, look + 0.06, -0.28, 0.035, "#ffffff");
      circle(ctx, look, -0.19, 0.03 + Math.abs(drift) * 0.01, "#1c1433");
    }
    // Crown of dead flowers
    for (let i = 0; i < 4; i++) {
      circle(ctx, -0.15 + i * 0.1, -0.46 - (i === 1 || i === 2 ? 0.05 : 0), 0.05, i % 2 ? "#8a4a78" : "#b0689a");
    }
  }

  function drawSkeleton(ctx, skeleton, clock) {
    const f = facing(skeleton);
    const step = Math.sin(clock * 13);
    const bone = "#efe8d2", shade = "#b5ab90", dark = "#262230";
    const look = f.sideways ? 0.05 : 0;
    drawShadow(ctx, 0.28);
    ctx.scale(f.side, 1);

    // Legs and pelvis
    rect(ctx, -0.12, 0.2, 0.06, 0.25 - Math.max(0, step) * 0.08, bone);
    rect(ctx, 0.06, 0.2, 0.06, 0.25 - Math.max(0, -step) * 0.08, bone);
    rect(ctx, -0.15, 0.41 - Math.max(0, step) * 0.08, 0.13, 0.05, shade);
    rect(ctx, 0.05, 0.41 - Math.max(0, -step) * 0.08, 0.13, 0.05, shade);
    rect(ctx, -0.14, 0.16, 0.28, 0.07, shade);
    ctx.translate(0, -Math.abs(step) * 0.03);

    // Ribs over a dark gap, so the bones read against any floor
    rect(ctx, -0.18, -0.12, 0.36, 0.28, dark);
    rect(ctx, -0.03, -0.14, 0.06, 0.32, bone);
    for (let i = 0; i < 3; i++) rect(ctx, -0.18 + i * 0.02, -0.11 + i * 0.09, 0.36 - i * 0.04, 0.05, bone);

    // Swinging arms
    [-1, 1].forEach(function (arm) {
      ctx.save();
      ctx.translate(arm * 0.2, -0.1);
      ctx.rotate(-arm * 0.35 + step * arm * 0.35);
      rect(ctx, -0.03, 0, 0.06, 0.3, bone);
      circle(ctx, 0, 0.31, 0.05, shade);
      ctx.restore();
    });

    // Skull
    circle(ctx, look * 0.5, -0.33, 0.2, bone);
    rect(ctx, -0.11 + look, -0.22, 0.22, 0.12, bone);
    if (f.back) {
      rect(ctx, -0.01, -0.45, 0.02, 0.16, shade); // crack
    } else {
      circle(ctx, -0.08 + look, -0.32, 0.065, dark);
      circle(ctx, 0.08 + look, -0.32, 0.065, dark);
      circle(ctx, -0.08 + look, -0.32, 0.028, "#ff9a3d");
      circle(ctx, 0.08 + look, -0.32, 0.028, "#ff9a3d");
      polygon(ctx, [[look, -0.27], [look + 0.03, -0.21], [look - 0.03, -0.21]], dark);
      for (let i = 0; i < 4; i++) rect(ctx, -0.085 + look + i * 0.05, -0.17, 0.018, 0.07, dark);
    }
  }

  function drawVampire(ctx, vampire, clock) {
    const f = facing(vampire);
    const sway = Math.sin(clock * 6) * 0.03;
    const look = f.sideways ? 0.05 : 0;
    const cape = "#8e1730", capeDark = "#5c0f24", hair = "#17121f", skin = "#e6dcea";
    drawShadow(ctx, 0.34);
    ctx.scale(f.side, 1);

    // Tall collar, then the cape spreading behind
    polygon(ctx, [[-0.1, -0.02], [-0.3, -0.4], [-0.02, -0.18], [0.02, -0.18], [0.3, -0.4], [0.1, -0.02]], cape);
    polygon(ctx, [[-0.17, -0.14], [0.17, -0.14], [0.38 + sway, 0.38], [0.2, 0.44], [0.08, 0.38],
      [-0.08, 0.44], [-0.2, 0.38], [-0.38 + sway, 0.42]], f.back ? cape : capeDark);

    if (f.back) {
      rect(ctx, -0.01, -0.1, 0.02, 0.48, capeDark);
    } else {
      // Suit, shirt and medallion between the folds
      polygon(ctx, [[-0.12, -0.14], [0.12, -0.14], [0.14, 0.42], [-0.14, 0.42]], "#221c2e");
      polygon(ctx, [[-0.06, -0.14], [0.06, -0.14], [0, 0.12]], "#f1ecf5");
      circle(ctx, 0, -0.03, 0.035, "#e0b04a");
      polygon(ctx, [[-0.17, -0.14], [-0.11, -0.14], [-0.17, 0.42], [-0.38 + sway, 0.42]], cape);
      polygon(ctx, [[0.17, -0.14], [0.11, -0.14], [0.17, 0.4], [0.38 + sway, 0.38]], cape);
    }

    // Head with slicked hair and a widow's peak
    circle(ctx, 0, -0.34, 0.18, hair);
    if (!f.back) {
      polygon(ctx, [[-0.15 + look, -0.38], [-0.05 + look, -0.42], [look, -0.35], [0.05 + look, -0.42],
        [0.15 + look, -0.38], [0.11 + look, -0.2], [look, -0.13], [-0.11 + look, -0.2]], skin);
      circle(ctx, -0.06 + look, -0.3, 0.032, "#ff2d3f");
      circle(ctx, 0.06 + look, -0.3, 0.032, "#ff2d3f");
      rect(ctx, -0.05 + look, -0.21, 0.1, 0.02, "#6d1326");
      polygon(ctx, [[-0.045 + look, -0.2], [-0.015 + look, -0.2], [-0.03 + look, -0.14]], "#ffffff");
      polygon(ctx, [[0.015 + look, -0.2], [0.045 + look, -0.2], [0.03 + look, -0.14]], "#ffffff");
    }
  }

  const enemyArt = {
    zombie: drawZombie, ghost: drawGhost, skeleton: drawSkeleton, vampire: drawVampire
  };

  // A small arrow showing the turn being remembered, so every key press is seen.
  function drawRememberedTurn(ctx, theme, player) {
    if (player.wanted === player.dir) return;
    const angle = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[player.wanted];
    ctx.rotate(angle);
    polygon(ctx, [[0.62, -0.17], [0.86, 0], [0.62, 0.17], [0.69, 0]], theme.accent);
  }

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

  function hasWon(state, ui) {
    return state.mode === "cleared" && !ui.nextLevel;
  }

  function number(value) {
    return value.toLocaleString("en-US");
  }

  // Lines for the message box, or null. ui is described at draw().
  function messageFor(state, ui) {
    const result = ui.isRecord ? "A new best score!" : "Best " + number(ui.best);
    switch (state.mode) {
      case "ready":
        if (state.timesCaught === 0) {
          return [state.level.name, "Level " + ui.levelNumber + " of " + ui.levelCount,
            "Press a direction to begin"].concat(ui.practice ? ["Practice: score not saved"] : []);
        }
        return ["The dead caught you", state.lives === 1 ? "Last life" : state.lives + " lives left",
          "Press a direction to continue"];
      case "paused":
        return ["Paused", "P to continue", "Q to give up     M " + (ui.muted ? "unmute" : "mute")];
      case "gameover":
        return ["The manor claims you", "Score " + number(state.score), result,
          "Enter to try again     Q for title"];
      case "cleared":
        if (!ui.nextLevel) return null; // the victory screen shows instead
        return ["The souls are at rest", "Score " + number(state.score),
          "Next: " + ui.nextLevel, "Press Enter to go on"];
      default:
        return null;
    }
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

  // The grave a ghost is passing through, if any, and how deep it is inside:
  // just above 0 at the edge, 1 at the center.
  function graveAround(state, at) {
    const col = Math.floor(at.x);
    const y = at.y - 0.5;
    let found = null;
    [Math.floor(y), Math.ceil(y)].forEach(function (row) {
      if (!state.grid[row] || state.grid[row][col] !== "G") return;
      const depth = 1 - Math.hypot(at.x - 0.5 - col, y - row);
      if (depth > 0) found = { col: col, row: row, depth: depth };
    });
    return found;
  }

  function drawHauntedGrave(ctx, theme, grave) {
    const x = grave.col + 0.5, y = grave.row + 0.5;
    const g = ctx.createRadialGradient(x, y, 0.1, x, y, 1);
    g.addColorStop(0, "rgba(" + theme.haunt + "," + 0.85 * grave.depth + ")");
    g.addColorStop(1, "rgba(" + theme.haunt + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  // ---- Renderer -------------------------------------------------------------

  function create(canvas, title) {
    const ctx = canvas.getContext("2d");
    const mazeCanvas = document.createElement("canvas"); // the maze, drawn once per size
    let mazeKey = "";
    let popups = []; // points floating up from where they were earned
    const spriteCanvas = document.createElement("canvas"); // for recoloring one character

    // Draw a character bleached toward one color. Its shape stays recognizable.
    function drawTinted(tile, color, amount, drawIt) {
      const size = tile * 2;
      if (spriteCanvas.width !== size) {
        spriteCanvas.width = size;
        spriteCanvas.height = size;
      }
      const s = spriteCanvas.getContext("2d");
      s.setTransform(1, 0, 0, 1, 0, 0);
      s.clearRect(0, 0, size, size);
      s.save();
      s.setTransform(tile, 0, 0, tile, tile, tile);
      drawIt(s);
      s.restore();
      s.globalCompositeOperation = "source-atop";
      s.globalAlpha = amount;
      s.fillStyle = color;
      s.fillRect(0, 0, size, size);
      s.globalAlpha = 1;
      s.globalCompositeOperation = "source-over";
      ctx.drawImage(spriteCanvas, -1, -1, 2, 2);
    }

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

    function noticeEvents(events, clock) {
      events.forEach(function (event) {
        if (event.points) popups.push({ text: number(event.points), x: event.x, y: event.y, born: clock });
      });
    }

    function drawHud(state, theme, ui, tile, left, top) {
      const right = left + state.cols * tile;
      const high = top - tile * 1.32, low = top - tile * 0.5;
      text(ctx, "Score  " + number(state.score), left + tile * 0.4, high, tile * 0.82, theme.text, "left");
      text(ctx, "Best  " + number(Math.max(ui.best, state.score)), left + tile * 0.4, low, tile * 0.58, theme.textDim, "left");
      text(ctx, "Souls  " + state.soulsCollected + " / " + state.soulsTotal, right - tile * 0.4, high, tile * 0.82, theme.accent, "right");
      text(ctx, "Level " + ui.levelNumber + "   " + ui.difficulty + (ui.muted ? "  (muted)" : ""), right - tile * 0.4, low, tile * 0.58, theme.textDim, "right");
      for (let i = 0; i < state.lives; i++) {
        ctx.save();
        ctx.translate(left + (state.cols / 2 + (i - (state.lives - 1) / 2) * 1.15) * tile, top - tile * 0.95);
        ctx.scale(tile * 1.15, tile * 1.15);
        drawGravekeeper(ctx, { dir: "down", moving: false }, 0);
        ctx.restore();
      }
    }

    function drawTitle(state, theme, ui, tile, clock) {
      const cx = canvas.width / 2;
      const y = function (rows) { return canvas.height / 2 + rows * tile; };
      ctx.fillStyle = "rgba(6,7,16,0.84)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      text(ctx, title, cx, y(-7), tile * 2.7, theme.accent, "center");
      text(ctx, "Gather the lost souls. Beware the undead.", cx, y(-4.8), tile * 0.82, theme.textDim, "center");

      const actor = { dir: "right", moving: true, phase: "hunting" };
      [drawGravekeeper, drawZombie, drawGhost, drawSkeleton, drawVampire].forEach(function (art, i) {
        ctx.save();
        ctx.translate(cx + (5 - i * 2.4 - (i === 0 ? 0 : 0.8)) * tile, y(-1.9));
        ctx.scale(tile * 1.9, tile * 1.9);
        art(ctx, actor, clock * 0.6);
        ctx.restore();
      });

      text(ctx, "\u25C4   " + ui.difficulty + "   \u25BA", cx, y(0.9), tile * 1.25, theme.text, "center");
      text(ctx, ui.best > 0 ? "Best  " + number(ui.best) : "No score yet", cx, y(2.1), tile * 0.72, theme.textDim, "center");
      text(ctx, "\u25B2   Level " + ui.levelNumber + ": " + state.level.name + "   \u25BC", cx, y(3.7), tile * 0.95, theme.text, "center");
      if (ui.practice) text(ctx, "Practice: score not saved", cx, y(4.75), tile * 0.65, theme.textDim, "center");
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(clock * 3);
      text(ctx, "Press Enter to begin", cx, y(6.1), tile * 1.1, theme.accent, "center");
      ctx.globalAlpha = 1;
      text(ctx, "Left / right: difficulty     Up / down: level", cx, y(7.7), tile * 0.72, theme.textDim, "center");
      text(ctx, "Move: arrows or WASD     P pause     F fullscreen     M " + (ui.muted ? "unmute" : "mute"), cx, y(8.8), tile * 0.72, theme.textDim, "center");
    }

    // Dawn over the graves, with the freed souls rising.
    function drawVictory(state, theme, ui, tile, clock) {
      const cx = canvas.width / 2;
      const y = function (rows) { return canvas.height / 2 + rows * tile; };
      const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
      sky.addColorStop(0, "#141a3a");
      sky.addColorStop(0.55, "#5b3f6b");
      sky.addColorStop(0.8, "#d9825b");
      sky.addColorStop(1, "#ffd08a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < 40; i++) {
        const rise = (noise(i, 1, 2) + clock * (0.03 + noise(i, 3, 4) * 0.04)) % 1;
        ctx.save();
        ctx.translate(noise(i, 5, 6) * canvas.width + Math.sin(clock + i) * tile * 0.4,
          canvas.height * (0.95 - rise));
        ctx.scale(tile, tile);
        ctx.globalAlpha = Math.min(1, (1 - rise) * 1.5) * 0.8;
        drawSoul(ctx, theme, clock, i);
        ctx.restore();
      }

      // The hill the gravekeeper stands on
      ctx.fillStyle = "#17131f";
      ctx.beginPath();
      ctx.ellipse(cx, canvas.height + tile * 4, Math.max(canvas.width * 0.7, tile * 14), tile * 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(cx, canvas.height - tile * 5.3);
      ctx.scale(tile * 3.2, tile * 3.2);
      drawGravekeeper(ctx, { dir: "right", moving: false }, 0);
      ctx.restore();

      text(ctx, "The curse is lifted", cx, y(-8), tile * 2, "#ffe3a8", "center");
      text(ctx, "Every lost soul is at rest", cx, y(-6.1), tile * 0.95, theme.text, "center");
      text(ctx, "Score  " + number(state.score), cx, y(-3.4), tile * 1.5, "#ffffff", "center");
      text(ctx, ui.practice ? "Practice: score not saved" : ui.isRecord ? "A new best score!" : "Best  " + number(ui.best),
        cx, y(-1.8), tile * 0.9, "#ffe3a8", "center");
      text(ctx, ui.difficulty + ",  " + state.lives + (state.lives === 1 ? " life left" : " lives left"),
        cx, y(-0.5), tile * 0.8, theme.text, "center");
      text(ctx, "Enter to play again     Q for title", cx, y(1.4), tile * 0.8, theme.text, "center");
    }

    // blend: 0..1 between the last two rule steps, for smooth motion.
    // clock: seconds, for idle animation only.
    // ui: { screen: "title" or "game", difficulty: its name, best: score,
    //       isRecord, levelNumber, levelCount, nextLevel: name or null,
    //       practice, muted }
    function draw(state, theme, blend, clock, ui) {
      const tile = fit(state);
      refreshMaze(state, theme, tile);
      const left = Math.floor((canvas.width - state.cols * tile) / 2);
      const top = Math.floor((canvas.height - (state.rows + HUD_ROWS) * tile) / 2) + HUD_ROWS * tile;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = theme.page;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(mazeCanvas, left, top);

      if (ui.screen === "title") {
        popups = [];
        drawTitle(state, theme, ui, tile, clock);
        return;
      }
      if (hasWon(state, ui)) {
        drawVictory(state, theme, ui, tile, clock);
        return;
      }
      drawHud(state, theme, ui, tile, left, top);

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

      state.fires.forEach(function (fire) {
        ctx.save();
        ctx.translate(fire.col + 0.5, fire.row + 0.5);
        drawBrazier(ctx, theme, clock, fire.col + fire.row);
        ctx.restore();
      });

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
      const fireRules = state.config.holyFire;
      const fireEnding = state.fireLeft < fireRules.warningSeconds;
      if (state.fireLeft > 0) {
        place(playerAt, 0, function () {
          drawFireTimer(ctx, theme, state.fireLeft / fireRules.seconds, fireEnding, animationClock);
        });
      }
      // When caught, the gravekeeper topples over. After the last life, for good.
      let fall = 0;
      if (state.mode === "gameover") fall = 1;
      else if (state.mode === "caught") {
        fall = Math.min(1, (state.config.caughtSeconds - state.caughtTimeLeft) * 2.5);
      }
      place(playerAt, -fall * Math.PI / 2, function () {
        drawGravekeeper(ctx, state.player, animationClock);
      });
      if (state.mode === "playing") {
        place(playerAt, 0, function () { drawRememberedTurn(ctx, theme, state.player); });
      }
      state.enemies.forEach(function (enemy) {
        const at = positionOf(enemy, blend, state.cols);
        const grave = enemy.kind === "ghost" ? graveAround(state, at) : null;
        if (grave) drawHauntedGrave(ctx, theme, grave);
        place(at, 0, function () {
          if (grave) ctx.globalAlpha = 1 - grave.depth * 0.5;
          const art = enemyArt[enemy.kind];
          const artClock = enemy.resting ? 0 : animationClock;
          if (enemy.phase === "returning") {
            drawAshes(ctx, theme, animationClock);
          } else if (App.game.isFleeing(state, enemy)) {
            // Flickers back to normal colors as the fire runs out.
            const normal = fireEnding && Math.floor(state.fireLeft * 8) % 2 === 1;
            ctx.translate(normal ? 0 : Math.sin(animationClock * 45) * 0.025, 0);
            drawTinted(tile, theme.fleeing, normal ? 0 : 0.72, function (s) { art(s, enemy, artClock); });
            if (!normal) {
              ctx.translate(0.02, -0.4);
              drawFlame(ctx, theme, animationClock, enemy.home.col, 0.2);
            }
          } else {
            art(ctx, enemy, artClock);
          }
        });
      });
      ctx.restore();

      popups = popups.filter(function (popup) { return clock - popup.born < 1; });
      popups.forEach(function (popup) {
        const age = clock - popup.born;
        ctx.globalAlpha = 1 - age * age;
        text(ctx, popup.text, left + (popup.x + 0.5) * tile, top + (popup.y - 0.3 - age) * tile,
          tile * 0.8, theme.text, "center");
        ctx.globalAlpha = 1;
      });

      const lines = messageFor(state, ui);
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

    return { draw: draw, noticeEvents: noticeEvents };
  }

  return { create: create };
})();
