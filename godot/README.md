# RESET 3D on Godot 4

A port of the web 3D campaign (`action/`) to Godot 4.5. Status: an early,
playable port. All 20 chapters load and can be won. Cutscenes, sound,
online co-op and the 2D mode are not ported yet.

## Open and play

1. Install Godot 4.5 (standard build, not .NET): https://godotengine.org/download
2. In the Project Manager, choose **Import** and pick `godot/project.godot`.
   The first import of the textures and models takes a minute.
3. Press **F5**. Choose a chapter from the menu.

To open a chapter directly from the command line:
`godot --path godot -- 3` (chapter 3).

Controls:
- Keyboard and mouse: WASD to move, mouse to turn the camera, J or left click to attack,
  Shift to dodge, E or right click to parry, F to use, Space to jump, C to sneak,
  Q to lock on, R for power, Esc to pause.
- Gamepad: A attack, B dodge, Y parry, X use, RB power, LB lock on, left stick press
  to sneak, Start to pause.
- Touch: on phones and tablets a stick and large buttons appear, with one smart
  button that offers a counter, takedown, pickup or power only when it helps.
  Drag on the right side of the screen to turn the camera.

Progress is saved to `user://progress.json`.

## Layout

| Path | What it holds |
| --- | --- |
| `scripts/sim.gd` | The game rules, ported line by line from `action/sim.mjs` |
| `scripts/stage.gd` | Builds the street, alleys, camp and lab from the rules' map |
| `scripts/actor.gd` | The jointed hero and zombie figures and their poses |
| `scripts/hud.gd` | Mission, health, minimap, enemy bars and touch buttons |
| `scripts/game.gd` | Menu, fixed 60 Hz rule steps, input, camera, win/lose panels |
| `data/` | Chapter quests (copied from the web game) and Thai text |
| `assets/` | Models, textures and fonts copied from `action/assets` |

## Tests

The rules must match the web game exactly. `tests/fixture.json` records maps
and a scripted 20-second run for every chapter from the JavaScript rules.

```sh
node godot/tests/make_fixture.mjs            # from the repo root, after changing action/sim.mjs
godot --headless --path godot -s res://tests/sim_test.gd
```

It prints `all Godot rule checks passed`. Screenshots of a chapter:

```sh
godot --rendering-driver opengl3 --path godot -s res://tests/shot.gd -- 1 /tmp/shots [touch]
```

## Export

The project uses the Compatibility renderer, so it runs on the web, on
Android and on older PCs. In Godot, open **Project > Export**, add a preset
(Web, Android, Windows, Linux or macOS), install the export templates when
asked, and export.
