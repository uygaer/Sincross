# Sincross+

**A single-player FPS about movement, aim and timing.** Built for desktop browsers with JavaScript, WebGL 2, GLSL and Web Audio. Play in **English or Turkish**.

**v0.13.2** · [Download Sincross (HTML)](https://github.com/uygaer/Sincross/releases/download/v0.13.2/Sincross-v0.13.2.html) · [Movement code](src/simulation.js) · [Route tests](tests/routes.cjs) · [Release notes](CHANGELOG.md)

> [!IMPORTANT]
> **Play in fullscreen.** Use the in-game **Fullscreen** button and allow keyboard lock if prompted. Otherwise, pressing **Ctrl+W** to crouch and move forward can close the browser tab. If your browser doesn’t support keyboard lock, rebind crouch before playing.

<p align="center">
  <img src="./Sincross-social.jpg" width="720" alt="Sincross Arena FPS">
</p>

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

## Gameplay & Mechanics

Movement is a big part of Sincross. Chain bunny hops to carry momentum, slide into cover, vault over obstacles, or counter-strafe to line up a precise shot. Try finding your own routes through each arena and see how much faster you can get.

**Gunplay** is built around timing and control. Each weapon has its own animations, recoil, and handling. Aim down sights, control your spray, and follow the bullet tracers to see where your shots land. Headshots reward precision, while movement and sustained fire affect accuracy.

Bots take cover, peek around corners, and reposition based on where they last saw you. Try switching from Warmup to Assault and see how differently the same arena plays when enemies start shooting back.

**Performance** has been a priority throughout development, with a focus on responsive controls and consistent movement across different frame rates. An optional performance overlay displays FPS, frame time, 1% lows, and movement speed.

## Developer's Note

I've spent thousands of hours playing FPS games over the years. Somewhere along the way, I found myself paying just as much attention to how a game feels as to how well I was playing it.

The timing of a counter-strafe, the momentum of a well-executed bunny hop, the way a weapon feels when you fire it. These are the little things that made me want to build a game of my own.

Sincross is my attempt to bring some of my favorite mechanics together and explore what makes an FPS enjoyable to play.

I'm still very much at the beginning of my journey as a game developer. With the help of AI and other development tools, I was able to turn this idea into a playable project. I'll keep learning by experimenting, playing the game, and improving it wherever I can.

I still have a lot to learn and plenty to improve, but I'm proud of how far this project has come.

**Uygar Güner · boppin**

## Run the tests

With Node.js 24, run the following command from the repository root. No package installation is required.

```sh
node tests/run.cjs
```

The five suites cover movement and combat, accuracy, mantling, multi-level traversal and complete parkour runs. GitHub Actions runs the same command for pushes and pull requests.

## Repository scope

The [source directory](src/) contains the language module and the gameplay modules used by the tests, including [bot tactics](src/tactics.js), [mode rules](src/modes.js) and [input mapping](src/controls.js). The [demo](docs/index.html) is a standalone export. Editing a module changes the tests that load it. The demo is built separately from the development project, which also contains the rendering pipeline, model exporters and original artwork.

I used OpenAI Codex to help implement the code, procedural artwork, documentation and tests. See [credits and third-party licenses](CREDITS.md) and [usage terms](LICENSE.md).
