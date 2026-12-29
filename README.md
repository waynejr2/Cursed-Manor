# Cursed Manor

You are a gravekeeper with a lantern, gathering lost souls through three haunted
mazes while four undead hunt you.

**[Play now in your browser](https://waynejr2.github.io/Cursed-Manor/)** (needs a keyboard)

## How to play

Collect every soul to clear a level. You have three lives to get through the
manor grounds, the manor itself and the crypt below.

Take **holy fire** from a brazier and the undead flee for a few seconds. Catch
them while it burns for bonus points. They return to their coffins and rise again.

| Key | Action |
|---|---|
| Arrow keys or WASD | Move |
| Enter or Space | Start or continue |
| P | Pause |
| Q | Give up, while paused |
| F | Fullscreen |
| M | Mute |

On the title screen, left and right choose the difficulty, and up and down choose
the level. Starting on a later level is practice, so its score is not saved.

## The undead

- **Zombie:** slow and steady, and heads straight for you.
- **Ghost:** aims ahead of you, and drifts through tombstones, portraits and stone coffins.
- **Skeleton:** moves in dashes, and tries to trap you between itself and the zombie.
- **Vampire:** fast from afar, but backs away when you get close.

## Play offline

Choose **Code > Download ZIP**, unzip it, and double-click `index.html`. There is
nothing to install.

## Changing the game

It is plain JavaScript and HTML canvas, with no libraries or build step. All art
and sound are made in code.

| File | What it holds |
|---|---|
| `js/config.js` | Title, speeds, lives, points, difficulty |
| `js/levels.js` | Mazes |
| `js/themes.js` | Colors and style of each level |
| `js/game.js` | Rules |
| `js/render.js` | Drawing |
| `js/input.js` | Keyboard |
| `js/audio.js` | Music and sound effects |
| `js/storage.js` | Saved scores and settings |
| `js/main.js` | Connects everything |
