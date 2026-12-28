## Authorship

A portfolio project by Uygar Güner (UYGAER). Gameplay direction, priorities and feedback by Uygar. Code, procedural artwork, documentation and tests were developed with OpenAI Codex assistance. The project draws inspiration from minimalist FPS prototypes including @bushsoftware’s work. 

The two Karambit variants use [Hand With Gloves](https://sketchfab.com/3d-models/hand-with-gloves-5a6a434b8ec943ffacc581358781eecb) by [JUST (@teenjust500)](https://sketchfab.com/teenjust500) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adaptation separates the hands, retargets the fingers, fits the grips and uses the original UVs with compressed textures and an optional grey tint. Retain this attribution when sharing the adapted model.

Barlow Condensed by the Barlow Project Authors is distributed under the [SIL Open Font License 1.1](fonts/OFL.txt).


### Fade model

[Karambit fade](https://sketchfab.com/3d-models/karambit-fade-b4ead4fae7e940489f62db71aac62c9e) by [Niilo Poutanen](https://sketchfab.com/niilo.poutanen) carries [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/) in its metadata. The original GLB is included in **assets/karambit_fade.glb** and embedded byte-for-byte in the standalone file as consecutive Base64 chunks. The game positions the prop about the finger ring and lights it in the viewmodel pass. The Classic knife uses separate procedural geometry.


### UZO assets

- [Uzi — First Person Animations 2026 Remake](https://sketchfab.com/3d-models/uzi-first-person-animations-2026-remake-73266e9f1eb949b69a3ab11d8f636048) by [1Matzh](https://sketchfab.com/1Matzh), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted the rig to a compact skin palette, packed the textures, resampled the original tracks and adapted timing and camera framing.
- Rebuild the optional asset cache with Python, NumPy, SciPy and Pillow using `python art/122/bake.py`. The normal build uses the included cache and needs none of those third-party dependencies.

### Additional motion and geometry credits

The following GLB metadata identifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include separating weapon geometry, resampling skeletal motion, adapting camera framing, packing material atlases and transferring motion to the existing UZO arms.

- [MP7A1 Animations](https://sketchfab.com/3d-models/mp7a1-animations-0a55689855594f2496c2debdb7e6f5bc) by TheParaziT (https://sketchfab.com/TheParaziT)
- [Xiri X4 Animations](https://sketchfab.com/3d-models/xiri-x4-animations-9c66f74e346e4c5e8b1d4e5fcddc8a37) by TheParaziT (https://sketchfab.com/TheParaziT)
- [Animated Shotgun](https://sketchfab.com/3d-models/animated-shotgun-e048ba220f9e49c29a3e808cddc22a0a) by [JUST](https://sketchfab.com/teenjust500), CC BY 4.0. Showgun uses the receiver, pump, shell and source motion.
- [FPS butterfly knife](https://sketchfab.com/3d-models/fps-butterfly-knife-fc1dcc17f9434540a7165255dfa7f66a) by BURNER (https://sketchfab.com/Alexander_Ovelar)

## Movement audio

- Walking on Concrete Ver. 2 by freeeverythingxx (268513). Six selected, cleaned and level-matched footfalls.
- Paper Slide Short by oxidvideos (478835). Trimmed and filtered for sliding.

## Additional sound recordings

Supplied recordings, edited for timing, level balance and seamless playback.

- `atmosphere_1_48kHz_16bit_14.77s_01_s17.wav`
- `click_48kHz_16bit_0.28s_02_s27.wav`
- `gold_4_48kHz_16bit_0.68s_01_s29.wav`
- `heartbeat_slow_reverb_48kHz_16bit_1.8s_01_s38.wav`
- `knife_draw_48kHz_16bit_0.47s_01_s32.wav`
- `foley_pistol_mag_detach.wav`
- `foley_pistol_mag_insert.wav`
- `foley_pistol_slide_rack.wav`
- `foley_pistol_slide_release.wav`
- `foley_safety_on.wav`
- `foley_shotgun_load_shell.wav`
- `foley_shotgun_pump_cycle.wav`
- `foley_smg_m45_load.wav`
- `foley_smg_ppsh_bolt_lock.wav`
- `SMG_Reload_Mix_(Fortnite_Sound)_–_Weapon_Sound_Effect.wav` (UZO draw only, 2.380–2.855 s).

## Version 0.14.0 recordings

User-supplied excerpts, edited for isolation, timing and level.

- `butterfly_balisong_sound_effect.wav` (inspection)
- `Draw_sounds_or_grenade_equip–_Weapon_Sound_Effects.wav` (GX-9 and MP7A1 draw)
- `Suppressed_Weapon_Sound[cut_10sec].mp3` (MP7A1 shot)
- `Hunting_Rifle_Reload_Mix_(Fortnite_Sound)_–_Weapon_Sound_Effect.wav` (MP7A1 magazine and bolt)
- `SMG_-_Sound_Effect_(Roblox).wav` (UZO single shot, edited for 75 ms spacing)

## Version 0.14.1 recordings

- `pistol-sound-effect.wav` (GX-9 report and decay)
- `Shotgun_sound_effect_pack.wav` (Showgun report after 10 s)
- `Pistol_ADS⧸Aim_Out_(Fortnite_Sound)_–_Weapon_Sound_Effect.wav` (aim transitions)

Source names identify the supplied files. They do not establish redistribution rights.

## v1.0 environments

The Giresun Island and Boztepe environments are original procedural interpretations of the Black Sea coast. Geographic and visual references include the provincial cultural directorates for [Giresun](https://giresun.ktb.gov.tr/TR-396396/giresun-adasi-ii-derece-arkeolojik-sit-alani.html) and [Ordu](https://ordu.ktb.gov.tr/TR-130410/boztepe-altinorduordu.html). No reference photos are embedded.

The stereo environmental takes `shore.wav`, `yard.wav` and `hill.wav` were generated with OpenAI Sound for this project and edited for level, timing and looping.
