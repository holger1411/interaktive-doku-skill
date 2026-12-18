---
name: interaktive-doku
description: Builds a researched, sourced, browser-based interactive 3D documentary about a historical event, with a narrated film mode (chapters, scrubbable timeline, local TTS narrator, subtitles) and free exploration (time-lapse, own camera, map). Use this skill whenever someone asks for an interaktive Dokumentation, interaktive Doku, historische 3D-Simulation, Geschichte als 3D-Film im Browser, Rekonstruktion eines historischen Ereignisses zum Durchklicken, interactive documentary, historical simulation in the browser, 3D reconstruction of a battle, expedition, disaster, siege, flight or construction project, even if they only say "mach mir eine Simulation von <Ereignis>" or "build something like a documentary about <topic> in three.js".
---

# Interactive historical documentary

You build a browser app that tells one historical event as a 3D documentary: a narrated film
the viewer can scrub, pause and leave at any moment to explore the same scene freely, and come
back to. Everything shown is researched, sourced, and labelled as documented or reconstructed.

Work autonomously through the phases below. Do not ask the user questions you can answer by
research; record your decisions in the docs instead. Ask only if the topic itself is ambiguous
(which event, which day). **Write the docs, the narration and the final report in the user's
language.** Code identifiers may stay in English.

The quality bar is a finished product, not a tech demo: a viewer with no background should
understand what happened, why, and what is known versus reconstructed.

## Stack (default)

Vite + three.js, plain JavaScript modules, no UI framework. Static build that runs from any
web server. Narrator: Piper TTS run locally via `uvx` (no API keys, no cost). ffmpeg for audio.
Offline "bake" scripts in `tools/` turn source data into compact assets (models, terrain, audio).
Change the stack only for a reason you can name in the plan.

## Map the topic first

Every topic, not only naval battles, maps onto four parts. Fill this table at the start of
research and keep it in `docs/01-research.md`:

| Part | Question | Typical data |
|---|---|---|
| **Stage** | Where does it happen, at what scale? Terrain, sea, city, interior, airspace, orbit. | Elevation/bathymetry grids, historical maps and charts, site plans; sun, moon and weather for the exact date and place |
| **Actors** | What moves or changes? Ships, aircraft, vehicles, groups of people, a building growing. | One primary source for the geometry of each important actor (plans, surveys, official drawings), dimensions, colours/markings of that date |
| **Timeline** | What happened when? | Documented events with time, place and source; tracks or states between them; the stretches nobody recorded |
| **Protagonist** | What does the viewer need to know about the main actor to follow the story? | Technical data table, dimensions, the one or two features that decide the outcome |

Missing data is normal. Rule: **interpolate, and mark it.** Every track, position or state
carries a status (documented / interpolated / estimated) that the UI shows. Never fill a gap
silently, and never invent a precise-looking number without saying it is an estimate.

Naval specifics (charts, salvo plans, ship plans) are in `references/example-scharnhorst.md`.
Use it as a worked example, not as a template to copy.

## Phases

Create `docs/` in the project and write each phase's result there. The docs are part of the
deliverable: they show the viewer and the user how the reconstruction was made.

### 1. Research → `docs/01-research.md`
Read `references/research-and-sources.md` first. Produce: the four-part map above, a main
source, a source table (topic → source), a table of **conflicting sources with your decision**,
environment for the exact date and place, the protagonist's technical data with a source per
value, and the primary geometry source for each modelled actor. **Find the geometry source
before modelling** (plans, surveys, official drawings). Models built from memory or side
photos were off by up to 9 m in the Scharnhorst example; only the shipyard plan fixed it.
**Look for free archive images in the same phase** (`references/archive-images.md`): run
`scripts/find-images.mjs` on the articles of the event, the actors, the people and the place,
and add a table of usable pictures with archive number, licence and intended use. Real
photographs of the ship, the people and the aftermath make the reconstruction believable.

### 2. Grill sessions → `docs/02-grill-sessions.md`
At least three sessions in which you interrogate your own plan, playing both roles. Every
answer must rest on a research finding or a test, never on "sounds good". Minimum set:
1. **Story and scope** (after research): time span, what the viewer must understand, gaps,
   how to treat casualties.
2. **Technique** (before building): time model, precision, scale, models, narrator, biggest risk.
3. **At the running picture** (after the first full build): capture a still of every shot and
   ask of each: can you see what the narrator talks about? Is it too dark? What gives away the CG?
4. **Acceptance** (recommended): do UI texts match the simulation? Physically plausible?
   Does every control work?
Questions and formats are in `references/research-and-sources.md`.

### 3. Plan → `docs/03-plan.md`
Short. Build order, assets to bake, shot list outline with chapters, and an explicit
"not included" list (e.g. no multiplayer, no alternative outcomes, no player control).

### 4. Build
Read `references/architecture.md` and `references/film-and-narration.md`. Order that worked:
data (tracks, events, actor data) with the history check → models → stage → event effects →
free mode with timeline → film mode → narrator → archive plates → info dialog → polish.
Shared small parts (crew figures, flags, markings, equipment) need a variant per side and date:
in the Scharnhorst example the German crew first wore British helmets because one figure part
served every ship.

### 5. Verify
Read `references/verification.md`. Run the app; do not stop at "it compiles".

### 6. Report
Use the report template in `references/verification.md`: verified / interpolated or estimated /
not checked, each with numbers.

### 7. Improvement round (when asked to improve a finished documentary) → `docs/04-…md`
A finished documentary still has gaps its author no longer sees. The order that worked:

1. Render a still of every shot and of the models and look at them yourself first. Write down
   what is wrong before anyone else speaks.
2. If the user names other models as reviewers, give each the same brief: the stills, the
   narration text, the questions (content, graphics, model detail). Do not tell them what you
   think; a reviewer who is shown your conclusion confirms it.
3. Treat every reviewer finding as a lead. Check each factual claim against the sources before
   it enters the plan. In the example one reviewer was certain the clock times were GMT and the
   camouflage wrong; both claims were false, but the first one showed that the time zone was
   never named on screen.
4. Write a table (finding, who raised it, your check, consequence), then a plan in packages
   (content, map, graphics, models) with a backlog of what is deliberately left out.
5. Grill the plan (film length, what breaks, what must be re-baked, what may not be published
   without asking), then build, then run phase 5 again.

What reviewers found that the author had missed: the story started without saying why the
protagonist set out, the decisive technology (radar) was shown but never explained, and the map
had no scale and no distances.

## Requirements from day one

These are cheap at the start and expensive to retrofit. Each one was either a user correction
or a near miss in the Scharnhorst example.

- **The simulation is a pure function of time.** `state(t)` returns positions, orientations,
  fires, hits, damage, light, without depending on previous frames. Scrubbing, time-lapse,
  film cuts and deep links then cost nothing. Only cosmetic noise (spray, foam) may carry state.
- **Scrubbable film.** A timeline split into chapters; click or drag jumps anywhere; arrow keys
  jump ±5 s, with Shift one shot; Space pauses. The user's first complaint in the example was
  that the film could not be scrubbed or restarted.
- **One explicit switch between film and free mode.** A two-state control ("Film | Explore")
  that is visible in both modes, plus one key. While the film runs the camera is locked:
  dragging, scrolling and movement keys must not leave the film. In the example any pointer or
  wheel event on the canvas ended the film, so a stray trackpad scroll threw viewers into free
  mode and they could not tell why. Leaving keeps the moment and the view on the current actor;
  switching back resumes exactly where the viewer left, not at the start.
- **Stable from frame to frame.** Nothing may flicker or sparkle. Light flicker (flares, fires)
  runs on wall-clock time with a small amplitude; on simulation time it turns into a strobe as
  soon as a shot runs in time-lapse. The choice of the shadow-casting light and of the few
  lights a shader can take must not change from frame to frame. Everything that feeds an HDR
  pipeline with bloom is clamped, because bloom turns one wrong pixel into a star. Run the
  flicker check (`references/verification.md`) before calling the graphics done.
- **Introduce the protagonist early.** Within the first minute: a studio view with the main
  actor isolated, technical data panel, dimension lines, labels on the decisive features, and a
  cutaway if the inside matters. The user asked for this after the first version.
- **Provenance in the UI.** Each event shows its source class (official report, eyewitness,
  later literature, disputed); each actor shows where its position comes from. An info dialog
  lists sources, what is documented, what is reconstructed, where sources conflict, and what
  was deliberately changed (e.g. brightened night scenes).
- **Archive images only with a clean licence and a truthful caption.** Public domain or a
  Creative Commons licence that allows the use, stored in the project with a credit entry;
  every picture shows what, where and when, and its credit, while it is on screen. A picture
  from another year says so. No colourising, no generated or altered "historical photographs",
  no stand-ins. Details in `references/archive-images.md`.
- **Deep links** such as `?film=14` (shot) and `?free&t=16:50` (moment), useful for sharing
  and indispensable for testing.
- **Subtitles** always on screen with the narration.

## Narration rules

Details and the TTS pipeline are in `references/film-and-narration.md`. The rules that caused
real errors:

- **Every figure names what it belongs to.** "330 kg" and later "721 kg" without saying whose
  shells read as a contradiction to the user. Before baking, list every number in the script and
  compare them across shots.
- **Dump the phonemes and check every proper name** with `scripts/check-phonemes.mjs` before
  baking. A German voice read "Duke of York" as German and "Bey" as "Be-Ypsilon". Fix names
  with a pronunciation lexicon of IPA phonemes, using only sounds the voice knows from its own
  language.
- Write numbers as words in the spoken text and as digits in the subtitles.
- Narrate sentence by sentence with a pause after each (the bake script does this).
- Shot length follows the clip length, so bake the audio before final timing.
- **Check stress as well as sounds.** The German voice stressed "Radar" on the first syllable.
  Read the stress marks in the phoneme dump for every technical term and loan word.
- After baking, run a speech recogniser (a small local Whisper model is enough) over the new
  clips and compare with the script. It catches a word that comes out as a different word. It
  also mishears proper names, so confirm every hit in the phoneme dump before changing anything.
- Name the time zone of every clock time once on screen and in the info dialog.
- Where sources disagree on a turning point, say who claims what and the strongest objection,
  in one or two sentences, instead of silently picking a side.

## Tone

Sober and factual, especially for war and disaster. No glorification, no game mechanics (no
score, no "win"), no celebratory music or effects at deaths. State casualties as numbers with
their source. Do not show banned or hate symbols (e.g. no NS symbols on models or flags); they
add nothing to understanding. End quietly: what was lost, where it lies today.

## Project layout (suggested)

```
docs/            01-research.md, 02-grill-sessions.md, 03-plan.md
src/data/        geo (projection, time), tracks, actors, events: plain data with sources in comments
src/sim/         pure functions of t: actor state, effects plan, environment (sun, weather)
src/gfx/         stage, actors, effects
src/film/        shots.js, film.js, lexicon.json, durations.json (written by the voice bake)
src/ui/          controls, timeline, info and help dialogs
tools/           bake-* scripts, check-history script
public/          baked assets: models, terrain, voice/, archive/ (pictures and credits.json)
```

## Bundled scripts

Copy them into the project's `tools/` (they import `narration.mjs` from the same folder).

- `scripts/check-phonemes.mjs --script src/film/shots.js --model <voice.onnx> --lexicon src/film/lexicon.json [--names a,b] [--words]`
  prints each sentence with its phonemes, each lexicon name with and without the lexicon,
  and flags dropped phonemes, punctuation after `]]`, digits, and unfamiliar sounds.
- `scripts/bake-voice.mjs --script src/film/shots.js --model <voice.onnx> --lexicon src/film/lexicon.json --out public/voice --durations src/film/durations.json`
  writes one `.m4a` per shot and the durations JSON the film reads.
- `scripts/phonemize.py` is called by the check script.
- `scripts/flicker-check.mjs --url <app>?fix [--shots a,b] [--map out/]` steps through the
  film frame by frame and reports brightness jumps and single-frame flashing pixels per shot;
  with `--map` it marks where they sit. Needs `playwright-core` and the test hooks.
- `scripts/find-images.mjs --titles "Article|Article" [--wiki en] --out docs/images.json`
  finds pictures on Wikimedia Commons through Wikipedia and Wikidata and sorts them by licence
  (`free`, `credit`, `sharealike`, `no`) with warnings for weak licence claims;
  `--get docs/images.json --pick "File:…|File:…" --dir public/archive` downloads the chosen ones
  and writes `credits.json`; `--check public/archive` fails if a picture has no credit entry,
  was deleted from Commons, or changed its licence. Needs Node 18 or later and network access.
- `scripts/example/` has a two-shot narration and lexicon to try the scripts.

The two narration scripts accept a JSON list of `{ id, say }` or a JS module exporting `SHOTS`.

## Reference files

| File | Read when |
|---|---|
| `references/research-and-sources.md` | Phase 1 and 2: source hierarchy, tables, digitising maps, grill questions |
| `references/architecture.md` | Before writing code: time model, precision, views, assets, performance |
| `references/film-and-narration.md` | Building film mode and narrator: shot format, timeline, resume, audio sync, Piper, lexicon |
| `references/archive-images.md` | Phase 1 and 4: free photographs from archives, licence classes, truthful captions, plates in the film, release check |
| `references/verification.md` | Phase 5 and 6: history check, browser tests, flicker check, sound check, measurements, report template |
| `references/example-scharnhorst.md` | Any time: how a finished project maps onto this scheme, with numbers |
