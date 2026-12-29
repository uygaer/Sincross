# Sincross+

**A single-player FPS game about movement, aim and timing.** Built for desktop browsers with JavaScript, WebGL 2, HTML, GLSL and Web Audio. Play in **English or Turkish**.

[![Play in Browser](https://img.shields.io/badge/PLAY_IN_BROWSER-238636?style=for-the-badge&logo=itchdotio&logoColor=white)](https://uygaer.github.io/Sincross/)
[![Download HTML](https://img.shields.io/badge/DOWNLOAD_HTML-30363D?style=for-the-badge&logo=github&logoColor=white)](https://github.com/uygaer/Sincross/releases/download/v1.2.2/Sincross-v1.2.2.html)

*No installation required · Free to play*

**v1.2.2** · [Movement code](src/simulation.js) · [Route tests](tests/routes.cjs) · [Release notes](CHANGELOG.md)

> [!IMPORTANT]
> **Play in Fullscreen.** Use the in-game **Fullscreen** button and allow keyboard lock if prompted. Otherwise, pressing **Ctrl+W** to crouch and move forward can close the browser tab. If your browser doesn’t support keyboard lock, rebind crouch before playing.

<p align="center">
  <img src="./sincross-banner.jpg" width="720" alt="Sincross Arena FPS">
</p>

## Play

[Play directly in your browser](https://uygaer.github.io/Sincross/) or download the standalone HTML build from the [latest release](https://github.com/uygaer/Sincross/releases/latest). Both versions include all runtime assets and require a desktop browser with WebGL 2.

**Language** · Turkish is the default. Select **EN** in the main menu to switch to English. You can also use **Settings → General → Language**. The change takes effect immediately. Your browser remembers your choice.

For a quick first run, select **Aretias / Mendirek / Boztepe → Warmup → Play**. Explore the expanded routes, cover positions and vertical traversal in the redesigned arenas. Try the same routes in **Assault** with bots returning fire.

| Mode | Objective |
| --- | --- |
| Survival | Clear eight stages on one life. Recover 10 HP per kill and 20 HP between stages, up to 100 HP. |
| Assault | Chain kills to score points in 60, 90 or 120 seconds. |
| Warmup | Practice with unlimited time and bots that hold their fire. |
| Reflex | Hit 24 targets across speed, tracking and single-shot drills. |
| Parkour | Complete two different circuits. Return to the last gate with R while holding the knife. |

### Customizable Controls

| Action | Input |
| --- | --- |
| Move Forward / Backward, Left / Right | W / S, A / D |
| Jump | Space |
| Sprint | Left Shift |
| Crouch Only | Left Ctrl |
| Crouch & Slide | C (only while sprinting) |
| Vault | T (near a ledge) |
| Lean Right / Lean Left | E / Q |
| Fire | LMB |
| Aim Down Sights / ADS | RMB |
| MP7A1 / GX-9 / Knife / UZO / Showgun | 1 / 2 / 3 / 4 / 5 |
| Reload | R |
| Fire Mode | B |
| Inspect Weapon | F |
| Performance Overlay | O |
| Pause Menu | Esc |

## Gameplay & Mechanics

Aim & Movement is a big part of Sincross+. Chain bunny hops to carry momentum, slide into cover, vault over obstacles, or counter-strafe to line up a precise shot. Try finding your own routes through each arena and see how much faster you can get.

**Gunplay** is built around timing and control. Each weapon has its own animations, recoil, and handling. Aim down sights, control your spray, and follow the bullet tracers to see where your shots land. Headshots reward precision, while movement and sustained fire affect accuracy.

Bots take cover, peek around corners, and reposition based on where they last saw you. Try switching from Warmup to Assault and see how differently the same arena plays when enemies start shooting back.

**Performance** has been a priority throughout development, with a focus on responsive controls and consistent movement across different frame rates. An optional performance overlay displays FPS, frame time, 1% lows, and movement speed.

## Developer's Note

I've spent thousands of hours playing FPS games over the years. Somewhere along the way, I found myself paying just as much attention to how a game feels as to how well I was playing it.

The timing of a counter-strafe, the momentum of a well-executed bunny hop, the way a weapon feels when you fire it. These are the little things that made me want to build a game of my own.

Sincross is my attempt to bring some of my favorite mechanics together and explore what makes an FPS enjoyable to play.

I'm still very much at the beginning of my journey as a game developer. With the help of AI and other development tools, I was able to turn this idea into a playable project. I'll keep learning by experimenting, playing the game, and improving it wherever I can.

I still have a lot to learn and plenty to improve, but I'm proud of how far this project has come.

**· [boppin](https://steamcommunity.com/id/boppin/)**

## Run the tests

With Node.js 24, run the following command from the repository root. No package installation is required.

```sh
node tests/run.cjs
```

The ten suites cover movement and combat, accuracy, mantling, multi-level traversal complete parkour runs, bot tactics, wave transitions, the death camera and Warmup training options. GitHub Actions runs the same command for pushes and pull requests.

## Repository scope

The [source directory](src/) contains gameplay, input, interface, rendering, audio and animation implementation for portfolio review. The playable [release HTML](https://github.com/uygaer/Sincross/releases/latest) is the original standalone export. This public source snapshot deliberately excludes generated runtime asset banks, original GLB models, audio recordings, textures and authoring files. It is not a complete runnable build project; the published HTML includes the runtime data needed to play. Editing a module changes the gameplay tests that load it.

