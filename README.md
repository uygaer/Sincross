# Sincross+

**A single-player FPS about movement, aim and timing.** Built for desktop browsers with JavaScript, WebGL 2, GLSL and Web Audio. The in-game interface is in Turkish.

**v0.13.1** · [Download the HTML demo](https://github.com/uygaer/Sincross/releases/download/v0.13.1/Sincross-v0.13.1-Demo.html) · [Movement code](src/simulation.js) · [Route tests](tests/routes.cjs) · [Release notes](CHANGELOG.md)

> [!IMPORTANT]
> **Play in fullscreen.** Use the in-game **Tam Ekran** button and allow keyboard lock if prompted. Otherwise, pressing **Ctrl+W** to crouch and move forward can close the browser tab. If your browser doesn’t support keyboard lock, rebind crouch before playing.

## Play

Download the HTML build and open it in a desktop browser with WebGL 2. If you downloaded the repository, extract it first and open `docs/index.html`. The file includes all runtime assets. In GitHub's file viewer, use **Download raw file** to get the HTML.

For a quick first run, choose **Mendirek → Isınma → Başla**. Take the stairs on the right, follow the yellow edges across the container roofs, then drop into the lane below. Try the same route in **Akın** with bots returning fire.

| Mode | Objective |
| --- | --- |
| Akın | Chain eliminations in a 60, 90 or 120 second round. |
| Isınma | Practice with unlimited time and bots that hold their fire. |
| Reflex | Hit 24 targets across speed, tracking and single-shot drills. |
| Survival | Survive eight waves on one life. Each elimination restores up to 10 HP. |
| Parkour | Complete two different circuits. Return to the last gate with R while holding the knife. |

### Recommended controls

To use this layout, open **Ayarlar → Tuş Atamaları** and bind lean left to **Q** and the performance overlay to **O**.

| Action | Input |
| --- | --- |
| Move, sprint, jump | WASD, Shift, Space |
| Crouch only | Left Ctrl |
| Crouch or slide while sprinting | V |
| Mantle near a ledge | T |
| Lean left / right | Q / E |
| Fire, aim | Left or right mouse button |
| Switch equipment, reload, change fire mode, inspect | 1–5, R, B, F |
| Pause | Esc |
| Toggle performance overlay | O |

## Geliştirme Notları

**Counter-strafing.** Reversing input should help the player stop without immediately sending them backward. In [groundMove](src/simulation.js), the brake only removes velocity against the requested direction. The ordinary acceleration step handles the change of direction. The [handling tests](tests/handling.cjs) measure how spread responds as the player slows down.

**Playing above and below cover.** On Mendirek, a bridge needs to stop shots through its floor while leaving the lane below open. [Arena geometry](src/arena.js) defines both the underside and the walking surface. The [crossing tests](tests/crossings.cjs) walk both routes and check head clearance, sight lines and impacts. Bots navigate at ground level.

**Repeatable movement.** The simulation splits frame time into steps of at most 1/240 second. The [parkour test](tests/routes.cjs) uses input and camera movement to complete both laps at simulated 60, 144 and 280 Hz. These are test frequencies, not GPU benchmarks.

## Run the tests

With Node.js 24, run the following command from the repository root. No package installation is required.

```sh
node tests/run.cjs
```

The five suites cover movement and combat, accuracy, mantling, multi-level traversal and complete parkour runs. GitHub Actions runs the same command for pushes and pull requests.

## Repository scope

The [source directory](src/) contains the gameplay modules used by the tests, including [bot tactics](src/tactics.js), [mode rules](src/modes.js) and [input mapping](src/controls.js). The [demo](docs/index.html) is a standalone export. Editing a module changes the tests that load it. The demo is built separately from the development project, which also contains the rendering pipeline, model exporters and original artwork.

**Project by Uygar Güner (UYGAER).** I set the gameplay direction and tuned the project through playtesting and feedback. I used OpenAI Codex to help implement the code, procedural artwork, documentation and tests. See [credits and third-party licenses](CREDITS.md) and [usage terms](LICENSE.md).
