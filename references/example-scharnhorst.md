# Worked example: the Scharnhorst example

A browser documentary of the Battle of the North Cape, 26 December 1943, in which the German
battleship Scharnhorst was sunk by a British force in the polar night. Built with Vite and
three.js, German narration with Piper ("Thorsten"). Use this file to see how a finished project
maps onto the scheme in SKILL.md, and for naval specifics. Do not copy its content into a
different topic.

## Mapping onto the four parts

| Part | In this project |
|---|---|
| Stage | Barents Sea off northern Norway, about 200 km across. Sea surface from a wave spectrum, sea floor and coast from NOAA ETOPO1 (via ERDDAP), sky from the computed sun and moon for the date and place, snow showers and visibility from the reports |
| Actors | 1 German battleship, 1 British battleship, 4 cruisers, 8 destroyers of four classes, German destroyers, convoy freighters |
| Timeline | Departure 25 Dec 19:00 to end of search 26 Dec 21:00; documented from 08:40 by the official course charts |
| Protagonist | Scharnhorst: dimensions, armament compared with the opponent, armour, machinery; the decisive hit in a boiler room |

## Sources and how they were used

- **Main source**: the British commander's official despatch, published in the London Gazette
  (supplement 38038, 1947), with three course charts carrying scale and time marks. All tracks
  were digitised from these charts.
- **Geometry of the protagonist**: the shipyard's plan book for "Schiff 125", scale 1:200,
  around 1936, held by the German Federal Archives and scanned on archive.org. Frame spacing
  1 m; convention `x = frame − 114.7` (fits bow and stern at the waterline). Turrets, secondary
  guns, flak, fire control, funnel, boiler and turbine rooms placed on their frames.
  Estimated and labelled as such: later refits (new bow, funnel cap, mainmast, catapult,
  torpedo tubes, radar sets, extra light flak).
- The first model, laid out from side views and secondary data, was off by up to 9 m. The plan
  also showed that boiler room 1 is the aftmost, which moved the 18:20 hit to a different
  compartment, in agreement with another source.
- Other ships: main dimensions and side views only; the info dialog says so.
- Further sources: naval history websites for salvo times, radar and signals; gun data sites
  for shell weights, ranges and hit rates; survivors' statements in a 1956 naval journal;
  decrypted signal texts; the 2000 wreck survey; eyewitness accounts for snow, muzzle flash
  colour and lights in the water.

## Conflict table (excerpt) and decisions

| Point in dispute | Variants | Shown |
|---|---|---|
| Boiler room hit 18:20 | 14-inch shell or torpedo | Shell, called disputed |
| Broadsides fired by Duke of York | 77 or 80 | 77 broadsides, 446 shells |
| Ceasefire time | 18:24 (chart) or 18:44 (text) | 18:24 |
| Torpedo hits | 11 to 15 | 11 |
| Sinking position | Despatch dead reckoning | Wreck position; the despatch position is about 17 nm off |
| Crew | 1,968 aboard, 1,932 dead | 1,968 aboard, 36 survivors |
| Side armour | 320 or 350 mm | Narration names both |

## Environment (computed and reported)

Polar night: at the Scharnhorst's position the sun stayed at least 7.4° below the horizon all
day (computed); moon 0.4 % illuminated and below the horizon. Wind southwest force 7–8, waves
5.5–7.6 m reported, visibility 2–4 nm in snow showers, near freezing.
Consequence: two exposures, "documentary" (brightened, default) and "original darkness", and
the info dialog states the brightening.

## Simulation

- Tracks digitised per chart (pixels per nautical mile per chart, anchors at reported
  positions, seams where the same ship appears on two charts). Points without time marks are
  spread by path length. The whole set is shifted gradually onto the wreck position.
- Departure route through the fjords reconstructed along navigable water of the elevation grid
  (the first version cut across a peninsula).
- Gunfire planned once at load: for the British battleship, known shell count, broadsides and
  straddle rates; for the others, totals and time windows distributed. Hits on their documented
  times and places. Simulation result: 445 of 446 shells, 55 torpedoes fired, 11 torpedo hits.
- Everything (ships, salvos, splashes, smoke, star shells, torpedoes, list, sinking) is a
  function of t. Waves run on their own clock capped at 1.5× so time-lapse does not flicker.
- Precision: double precision on the CPU, origin snapped to a 256 m grid following the camera,
  reversed-Z depth.
- Models: a code kit of hull sections, turrets, superstructure and small parts (doors, ladders,
  boats, figures), baked to binary with per-vertex ambient occlusion. About 22 MB of models.

## Film

- **35 shots, 9:37 minutes**, 10 chapters, about 115 narrated sentences (the first two
  versions had 32 shots and 8:26 minutes). Shot length = max(minimum, clip + 2.6 s).
- Shots 1–3: map, setting, departure and the reason for the sortie (the other battleship
  disabled, the promise to attack the convoy, the order despite the gale). Then, under a minute
  in, **five studio shots**
  introducing the ship: overview with length and draught dimension lines; main guns compared
  with the opponent's (330 kg vs. 721 kg shells, each named); secondary guns, flak, torpedo
  tubes and radar; armour with a cutaway; boilers, turbines and propellers with the boiler room
  that was hit later.
- Then chapters along the day: intercepted signals, alone without destroyers, first
  engagement, twilight, the trap, the decisive hit, the end, the wreck position. One shot
  follows a single shell from the British battleship; the last shots show rescue, the wreck on
  the sea floor and a final map.
- Pronunciation lexicon with 10 entries (British ship and person names, the German admiral's
  name). Problems found: "Duke of York" read as German, "Bey" spelled out as "Be-Ypsilon",
  punctuation after a phoneme block dropped, missing pause before a sentence starting with a
  name.
- Narration fix after user feedback: "330 kg" and later "721 kg" without the owner looked like a
  contradiction; both now say whose shells.

## Free mode

Time-lapse ×1 to ×300; timeline 25 Dec 19:00 to 26 Dec 21:00 with events tagged by source class
(official report, survivors, later literature, disputed); cameras orbit, free flight, bridge,
follow a shell; ship list, name labels with distance, map, original darkness, sound. Each ship
shows whether its position is documented, interpolated or roughly estimated. After the sinking,
selecting the ship shows the wreck on the sea floor.

## History check results

- 27 distances from the despatch text: mean deviation 10.7 %, worst 54 % (one destroyer during
  the torpedo attack, 2,780 vs. 1,800 yd).
- A speed spike of 49.8 kn at a chart seam was found and fixed (maximum after fix 34.8 kn);
  short spikes around 40 kn remain at chart reading accuracy and are named as such.
- Sun altitude within 0.05° of `astronomy-engine`; one UI text had quoted the sun altitude for
  the wreck position instead of the ship's noon position and was corrected.

## Verification and what stayed open

- Production build driven with real clicks and keys at 1440, 1280, 820 and 390 px, no script
  errors.
- Early full film runs fell into periods when other programs used 65–100 % of the GPU and
  dropped to 5–30 fps, while memory, textures and shaders stayed constant: check GPU load before
  blaming the code.
- Full film run in real time on a free GPU at 1600 × 900: 579 s, all 35 shots at 60 fps, longest
  frame 17 ms (83 ms once in the first shot), narration within 0.08 s of the film clock.
- Flicker check over the whole film at 1280 × 720, 30 steps per second: no shot with more than
  11 outlier frames after the fixes (the flare shot had 179 before); the remaining outliers are
  cuts and muzzle flashes. Shots that still show many single-frame pixels are map and studio
  shots with thin bright lines moving under the camera, and the wreck with drifting particles.
- Audio was checked by playback position, by phoneme dump, by a speech recogniser and by
  spectrum, not by listening.
- Asset sizes: models 22 MB, relief 1.4 MB, narration 4.3 MB, build about 30 MB.

## Corrections during the project, in order

1. Film could not be scrubbed, and after taking the camera it could only restart from the
   beginning → chapter timeline with click/drag, arrow keys, resume at the same position.
2. Wanted the ship introduced with technical data shortly after the start → studio shots.
3. Model accuracy → shipyard plan book instead of side views.
4. Mispronounced names, and the 330/721 kg confusion → lexicon, phoneme check, owner named for
   every figure.
5. Crew figures on the German ship wore British-style flat helmets, because one shared figure
   part was used for every ship → shared small parts get a variant per side, and the stills of
   each actor are checked for details that belong to the other side.
6. Improvement round with two other models as reviewers → three new shots (why the ship sailed,
   what radar changed, the British admiral's words that evening), the disputed hit told with
   both versions, radar and visibility circles, a distance line and a scale bar on the map,
   missing anti-aircraft mounts and radar aerials on the British battleship. Two confident
   reviewer claims (times in GMT, wrong camouflage) were checked and rejected.
7. "The film jumps into interactive mode by itself" → any wheel or pointer event on the canvas
   had ended the film. Now one switch, camera locked during the film.
8. "The picture sometimes flickers" → flare brightness tied to simulation time in a time-lapse
   shot, shadow light switching between flares. Found with the frame-by-frame flicker check.
9. "Strange flashing reflections" → three causes at once: glitter of point-light highlights on
   water, an occlusion value leaving its range at triangle edges and blooming into stars, snow
   lit at full strength.
10. "Gun sounds should be a dull rumble, less of a whip crack" → lower filter start, falling
    sine partials, a rolling low tail; checked by spectrum.
11. Trailer re-rendered: the script had clicked fixed screen positions and jumped to fixed
    seconds, and both had moved. Shots are now addressed by id, buttons by their position read
    from the page.
