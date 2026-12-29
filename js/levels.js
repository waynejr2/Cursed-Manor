// Level data only: mazes and which theme each one uses.
//
// Maze symbols:
//   #  wall             F  outer boundary wall
//   G  ornament wall    S  crypt wall
//   =  crypt gate (closed to the player)
//   c  crypt interior
//   .  path with a soul
//   o  path reserved for holy fire (empty until stage 4)
//   P  player start
//   (space) empty path
//
// A path that touches the left and right edges on the same row wraps around.
globalThis.App = globalThis.App || {};

App.levels = [
  {
    name: "The Manor Grounds",
    theme: "grounds",
    // Where each enemy rises, inside the crypt. Columns and rows count from 0.
    enemies: [
      { kind: "zombie", col: 9, row: 10 }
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
      "F.##G##.#####.##G##.F",
      "F...................F",
      "FFFFFFFFFFFFFFFFFFFFF"
    ]
  }
];
