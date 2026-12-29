// Level data only: mazes and which theme each one uses.
//
// Maze symbols:
//   #  wall             F  outer boundary wall
//   G  ornament wall: grave, portrait or tomb (only the ghost can pass)
//   S  crypt wall
//   =  crypt gate (closed to the player)
//   c  crypt interior
//   .  path with a soul
//   o  path with holy fire
//   P  player start
//   (space) empty path
//
// enemySpeed and fireTime make later levels harder. They multiply the enemies'
// speed and the length of holy fire, on top of the chosen difficulty.
//
// A path that touches the left and right edges on the same row wraps around.
globalThis.App = globalThis.App || {};

App.levels = [
  {
    name: "The Manor Grounds",
    theme: "grounds",
    enemySpeed: 1,
    fireTime: 1,
    // Where each enemy rises inside the crypt, and the corner it wanders to.
    // Columns and rows count from 0.
    enemies: [
      { kind: "zombie",   col: 9,  row: 10, home: { col: 1,  row: 1 } },
      { kind: "ghost",    col: 11, row: 10, home: { col: 19, row: 1 } },
      { kind: "skeleton", col: 7,  row: 10, home: { col: 1,  row: 19 } },
      { kind: "vampire",  col: 13, row: 10, home: { col: 19, row: 19 } }
    ],
    maze: [
      "FFFFFFFFFFFFFFFFFFFFF",
      "F.........#.........F",
      "F.#G#.###.#.###.#G#.F",
      "F...#...........#...F",
      "F##.#G#.##G##.#G#.##F",
      "F..o..#.#...#.#..o..F",
      "F.###.#.#.#.#.#.###.F",
      "F.#...............#.F",
      "F.#.#.SSSS=SSSS.#.#.F",
      "F...#.ScccccccS.#...F",
      "F##.#.ScccccccS.#.##F",
      "......ScccccccS......",
      "F##.#.SSSSSSSSS.#.##F",
      "F...#...........#...F",
      "F.###.#.#G#G#.#.###.F",
      "F.....#...#...#.....F",
      "F##.#.#G#.#.#G#.#.##F",
      "Fo..#.....P.....#..oF",
      "F.#G###.#####.###G#.F",
      "F...................F",
      "FFFFFFFFFFFFFFFFFFFFF"
    ]
  },
  {
    name: "Inside the Manor",
    theme: "manor",
    enemySpeed: 1.05,
    fireTime: 0.85,
    enemies: [
      { kind: "zombie",   col: 9,  row: 10, home: { col: 1,  row: 1 } },
      { kind: "ghost",    col: 11, row: 10, home: { col: 19, row: 1 } },
      { kind: "skeleton", col: 7,  row: 10, home: { col: 1,  row: 19 } },
      { kind: "vampire",  col: 13, row: 10, home: { col: 19, row: 19 } }
    ],
    maze: [
      "FFFFFFFFFFFFFFFFFFFFF",
      "Fo....#.......#....oF",
      "F.#G#.#.#.#.#.#.#G#.F",
      "F.......#.#.#.......F",
      "F.#####G#.#.#G#####.F",
      "..#.....#.#.#.....#..",
      "F.#.#.#.#.#.#.#.#.#.F",
      "F.#...#.......#...#.F",
      "F.#G#.SSSS=SSSS.#G#.F",
      "F.....ScccccccS.....F",
      "F##.##ScccccccS##.##F",
      "F.....ScccccccS.....F",
      "F.###.SSSSSSSSS.###.F",
      "......#.......#......",
      "F.#G#.#.#.#.#.#.#G#.F",
      "F...#.....P.....#...F",
      "F.#.#####G#G#####.#.F",
      "F.#.#...........#.#.F",
      "F.#.#.#.#.#.#.#.#.#.F",
      "Fo....#.......#....oF",
      "FFFFFFFFFFFFFFFFFFFFF"
    ]
  },
  {
    name: "The Crypt Below",
    theme: "crypt",
    enemySpeed: 1.1,
    fireTime: 0.7,
    enemies: [
      { kind: "zombie",   col: 9,  row: 12, home: { col: 1,  row: 1 } },
      { kind: "ghost",    col: 11, row: 12, home: { col: 19, row: 1 } },
      { kind: "skeleton", col: 7,  row: 12, home: { col: 1,  row: 19 } },
      { kind: "vampire",  col: 13, row: 12, home: { col: 19, row: 19 } }
    ],
    maze: [
      "FFFFFFFFFFFFFFFFFFFFF",
      "F.........#.........F",
      "F.#.#.###.#.###G#.#.F",
      "F...#.....P.....#...F",
      "F##.#.#G###.###.###.F",
      "....#.#...........#..",
      "F.#.#.#.###G#.#.#.#.F",
      "Fo..#.#.....#...#..oF",
      "F.#G#.#.###.#####G#.F",
      "F.#...#...........#.F",
      "F.#.#.SSSS=SSSS##.#.F",
      "F...#.ScccccccS.....F",
      "F.#.#.ScccccccS.#.##F",
      "F...#.ScccccccS.#...F",
      "F#G##.SSSSSSSSS.#.#.F",
      "F.....#.......#.....F",
      "F.###.#.###.#.#.#G##F",
      "....#...#.........#..",
      "F.#.#G#.#.#G#.###.#.F",
      "Fo......#..........oF",
      "FFFFFFFFFFFFFFFFFFFFF"
    ]
  }
];
