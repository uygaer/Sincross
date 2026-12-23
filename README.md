# Sincross+

**A single-player FPS about movement, aim and timing.** Built for desktop browsers with JavaScript, WebGL 2, GLSL and Web Audio. Play in **English or Turkish**.

**v0.13.2** · [Download Sincross (HTML)](https://github.com/uygaer/Sincross/releases/download/v0.13.2/Sincross-v0.13.2.html) · [Movement code](src/simulation.js) · [Route tests](tests/routes.cjs) · [Release notes](CHANGELOG.md)

> [!IMPORTANT]
> **Play in fullscreen.** Use the in-game **Fullscreen** button and allow keyboard lock if prompted. Otherwise, pressing **Ctrl+W** to crouch and move forward can close the browser tab. If your browser doesn’t support keyboard lock, rebind crouch before playing.

## Play

Download the HTML build and open it in a desktop browser with WebGL 2. If you downloaded the repository, extract it first and open `docs/index.html`. The file includes all runtime assets. In GitHub's file viewer, use **Download raw file** to get the HTML.

**Language** · Turkish is the default. Select **EN** in the main menu to switch to English or **TR** to switch back. You can also use **Settings → General → Language** while paused. The change takes effect immediately. Your browser remembers your choice when local storage is available.

For a quick first run, select **Mendirek → Warmup → Play**. Take the stairs on the right, follow the yellow edges across the container roofs, then drop into the lane below. Try the same route in **Assault** with bots returning fire.

| Mode | Objective |
| --- | --- |
| Assault | Chain kills to score points in 60, 90 or 120 seconds. |
| Warmup | Practice with unlimited time and bots that hold their fire. |
| Reflex | Hit 24 targets across speed, tracking and single-shot drills. |
| Survival | Clear eight stages on one life. Recover up to 10 HP per kill. |
| Parkour | Complete two different circuits. Return to the last gate with R while holding the knife. |

### Recommended controls

By default, **C** is bound to **Lean Left** and **Q** to **Performance Overlay**. For the layout below, open **Settings → Key Bindings**, bind **Lean Left** to **Q** and **Performance Overlay** to **O**, then select **Apply**.

| Action | Input |
| --- | --- |
| Move Forward / Backward, Strafe Left / Right | W / S, A / D |
| Sprint / Jump | Left Shift / Space |
| Crouch Only | Left Ctrl |
| Crouch / Slide | V (slide while sprinting) |
| Mantle | T near a ledge |
| Lean Left / Lean Right | Q / E |
| Fire / Slash | Left mouse button |
| Aim Down Sights / Spin | Right mouse button |
| MP7A1 / GX-9 / Knife / UZO / Showgun | 1 / 2 / 3 / 4 / 5 |
| Reload / Fire Mode | R / B |
| Inspect Weapon / Spin | F |
| Pause | Esc |
| Performance Overlay | O |

## Development Notes

**Localization.** The [language module](src/i18n.js) handles menu labels, HUD prompts and match results. It uses different terms for a kill streak and automatic fire, and keeps Assault and Survival separate.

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

The [source directory](src/) contains the language module and the gameplay modules used by the tests, including [bot tactics](src/tactics.js), [mode rules](src/modes.js) and [input mapping](src/controls.js). The [demo](docs/index.html) is a standalone export. Editing a module changes the tests that load it. The demo is built separately from the development project, which also contains the rendering pipeline, model exporters and original artwork.

**Project by Uygar Güner (UYGAER).** I set the gameplay direction and tuned the project through playtesting and feedback. I used OpenAI Codex to help implement the code, procedural artwork, documentation and tests. See [credits and third-party licenses](CREDITS.md) and [usage terms](LICENSE.md).
