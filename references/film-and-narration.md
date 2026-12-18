# Film mode and narration

## Contents
1. Shot format
2. Film structure and the protagonist introduction
3. Timing: clip lengths drive shot lengths
4. Timeline, keys and seeking
5. Take over the camera, resume the film
6. Camera inside a shot
7. Audio sync
8. Writing the narration
9. Piper TTS: setup and bake
10. Pronunciation lexicon and phoneme check

## 1. Shot format

The film is a list of shots in `src/film/shots.js`. Each shot sets the simulation time, the
time rate, the view, the camera and the text. Example (field names are a suggestion):

```js
export const SHOTS = [
  { id: '04', ch: 'Alone',                 // ch starts a new chapter with this title
    view: 'scene', on: 'protagonist',       // camera relative to this actor
    a: [210, 95, 9], b: [60, 120, 14],      // camera start/end: [ahead, right, up] in metres
    look: [10, 0, 12], fov: [40, 36],
    t0: T(7, 55), rate: 30,                 // sim time at shot start; sim seconds per film second
    min: 12,                                // minimum length in seconds
    say: 'Spoken text, numbers written as words.',
    sub: 'Subtitle text with digits. | Second subtitle page.' },
  { id: 'w1', ch: 'The ship', view: 'studio', rate: 0,
    marks: [{ p: [-117.4, -16, 15], b: [117.4, -16, 15], t: '234.9 m', at: 4.2 }],   // dimension line, appears at 4.2 s
    data: [['Type', 'Battleship'], ['Launched', '3 October 1936']],
    say: '...', sub: '...' },
];
```

- `t0` can be derived from the simulation instead of typed in: "4.5 s before the first
  main-battery salvo after 19:05" or "2.2 s before the next shell of actor X after 17:30", so a
  shot stays on its event when the firing plan changes.
- `rate: 0` freezes the simulation (studio shots, explanations on the map).
- A shot can carry an archive photograph: `plate: { img: 'survivors', from: 1.5, to: 9, fit: 'full' }`.
  The picture, its caption and its credit come from `public/archive/credits.json`; position and
  opacity are a function of the shot time. Rules and layout are in `references/archive-images.md`.
- Map shots interpolate map camera parameters from `a` to `b` and may follow a list of actors.

## 2. Film structure and the protagonist introduction

A structure that worked for a one-day event (35 shots, about 9½ minutes):

1. Setting, two or three map shots: place, date, situation, who is involved, and **why the
   protagonist acts at all** (the order, the pressure, what happened in the weeks before). The
   first version of the example skipped this and started with the departure.
2. **Protagonist introduction** in the studio view, within the first minute: four or five
   shots of 10–15 s, each with one theme (overview and main dimensions; main armament or main
   equipment, compared with the opponent; secondary features; protection or structure, with a
   cutaway; propulsion or what decides the outcome). Each shot has a data panel and labels that
   appear as the narrator mentions them.
3. Chapters along the timeline, each opening with a map shot that shows where everyone is.
4. The decisive moment, followed closely.
5. The end, quiet: losses as numbers, rescue, the site today. A final map shot.

Chapter titles are short and factual. A chapter start fades longer than a normal cut.

## 3. Timing: clip lengths drive shot lengths

Bake the narration first (section 9), then:

```js
shot.dur = Math.max(shot.min, durations[shot.id] + 2.6);   // 1 s lead-in, ~1.6 s after the voice
shot.at = sum of all previous dur;                         // start of the shot on the film timeline
film.total = sum of all dur;
```

Start and length of every shot are fixed before playback. That is what makes the timeline
seekable: a film position maps to (shot, offset) by a search over `at`.

Fades: fade in about 0.5 s (1.1 s at a chapter start), fade out about 0.4 s before a cut (1 s
before a chapter start or the end). No fades while paused or dragging.

## 4. Timeline, keys and seeking

- A film bar at the bottom, divided into chapters (segments with titles on hover), current
  position, and time "m:ss / m:ss". Click or drag jumps; while dragging, the picture follows
  and the voice is silent.
- Keys in the film: Space play/pause; ← / → ±5 s; Shift + ← / → previous / next shot (previous
  goes to the start of the current shot first if more than ~2.5 s in); F take the camera /
  back to film; Esc leave the film.
- `seek(filmTime)`: find the shot, set `tau = filmTime − shot.at`, set the simulation time to
  `shot.t0 + tau * shot.rate`, set view and camera. Because the simulation is a function of
  time, nothing else is needed.
- Deep link `?film=<shot index or id>`.

## 5. Take over the camera, resume the film

The switch is a two-state control ("Film | Explore") at a fixed place that both modes share,
for example top centre. It shows which mode is active. One key toggles it.

While the film runs:
- Camera input is rejected, not interpreted as "the viewer wants out". Pointer down, wheel and
  movement keys on the canvas and on the map do nothing. Only the switch, its key and Esc leave
  the film. A wheel event must still call `preventDefault`, or the page scrolls.
- Keys that belong to free mode (map, camera modes, time-lapse) are ignored.
- A rejected drag may flash the switch once, so the viewer learns where to go. Do not flash on
  wheel events; a trackpad produces them constantly.

Leaving the film:
1. Remember `{ shot, tau: tau − 0.6 }` (a little earlier, so the viewer hears the sentence
   start again).
2. Pause the voice, reset the time rate to ×1, clear fades.
3. Put the free camera where the viewer was looking: orbit the shot's actor at the current
   distance (clamped to a sensible range) and bearing. From the studio, go back to the scene and
   orbit the protagonist.
4. The "Film" side of the switch now says where it will resume ("Film · resume at m:ss").

Back to film: jump to the remembered position and continue. Starting the film from the start
screen clears it.

Every action of free mode that used to end the film (jump to an event, change the rate, open the
map) goes through one function that leaves the film first. The camera's input handlers call a
different one that only asks "is the film running?" and returns. Mixing the two is how the
accidental exit came about.

## 6. Camera inside a shot

- Camera and look-at points are given in the actor's frame (ahead, right, up) and moved from
  `a` to `b` with an eased progress (a blend of linear and ease-in-out reads calmer than either).
- Smooth the actor's heading for the camera, otherwise the picture swings with every course
  change.
- Add a very small sway (a few cm, slow sines) for a hand-held feel at sea; none in the studio.
- Static scenes (wreck, site today) use a fixed world frame captured at shot start.
- After building, check every shot against the computed positions: is the subject in frame at
  that time? (Grill session 3 found several shots looking at empty sea.)

## 7. Audio sync

One `<audio>` element plays the current shot's clip; a second one preloads the next.

```js
const want = tau - 1;                               // voice starts 1 s into the shot
if (dragging || paused || want < 0 || want >= clipLength) pause();
else {
  if (Math.abs(audio.currentTime - want) > 0.45 && cooldown <= 0) { audio.currentTime = want; cooldown = 1.5; }
  if (audio.paused) audio.play();
}
```

The film clock leads, the audio follows. The cooldown stops the audio from being re-seeked
every frame while it buffers. After any jump the same code puts the voice at the right word.
Browsers block audio until the first user gesture: start the film from a button.

## 8. Writing the narration

- One to three short sentences per shot, 7–15 s of speech. 35 shots had about 115 sentences in
  the example.
- Say what the picture shows, then why it matters. Do not narrate what is obvious on screen.
- **Every figure names its owner and unit.** Not "they weigh 330 kg ... 721 kg" but "her shells
  weigh 330 kg ... the shells of the Duke of York weigh 721 kg". Before baking, extract every
  number from the script into a list (shot, number, what it refers to, source) and compare
  across shots; conflicting-looking figures need the owner said aloud.
- Disputed facts are called disputed in the text ("a shell, according to other sources a
  torpedo").
- Spoken text (`say`): numbers as words, no abbreviations, no symbols. Subtitles (`sub`): digits
  and units, `|` splits subtitle pages. Keep both in sync when editing.
- Language: the user's language. Pick a Piper voice for it and check its licence on the voice's
  model card (the German voice "Thorsten" is CC0). Say in the info dialog that the voice is
  synthetic.

## 9. Piper TTS: setup and bake

Requirements: `uv` (for `uvx`), `ffmpeg`, `ffprobe`. Download a voice (model and its
`.onnx.json` config) into a folder outside version control:

```
uvx --from piper-tts python -m piper.download_voices de_DE-thorsten-high --download-dir voices
```

Bake with `scripts/bake-voice.mjs` (copy it with `narration.mjs` into `tools/`):

```
node tools/bake-voice.mjs --script src/film/shots.js --model voices/de_DE-thorsten-high.onnx \
  --lexicon src/film/lexicon.json --out public/voice --durations src/film/durations.json
```

What it does per shot: apply the lexicon; split into sentences; synthesise each sentence with
`piper -m <model> --length-scale 1.1 -f <wav>` (text on stdin); join with `apad=pad_dur=0.5`
after each sentence and `concat`; then `highpass=f=70`, `acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160`,
`loudnorm=I=-17:TP=-1.5`; encode AAC 96 kbit/s at 44.1 kHz to `<id>.m4a`; read the duration
with `ffprobe` into `durations.json`. `--only 03,w2` re-bakes single shots.

Re-bake after every text change, then reload: shot lengths follow.

## 10. Pronunciation lexicon and phoneme check

A voice trained on one language reads foreign names by its own rules. In the example the
German voice said "Duhke of York" and "Be-Ypsilon" for the admiral "Bey". Process:

1. Run `scripts/check-phonemes.mjs` on the whole script with `--words` (and `--names` for the
   actors from research). It prints each sentence as phonemes and each name as the voice reads it.
2. For every wrong name, add an IPA entry to `src/film/lexicon.json`:

   ```json
   { "Duke of York": "djˈuːk əv jˈɔɾk", "Bey": "bˈaɪ", "Fraser": "frˈeɪzɜ", "Norfolk": "nˈɔɾfək" }
   ```

   Use stress marks (ˈ) like the voice's own output. Use only sounds the voice produces for its
   own language: an English "th" or "w" in a German voice comes out garbled. Approximate with
   the nearest native sound (the example uses the German ɾ for English r).
3. Run the check again. It flags: phonemes the model has no id for (dropped silently),
   punctuation directly after a `]]` block, digits, and lexicon sounds that never occur in the
   ordinary narration.
4. Bake and **listen** to every clip with a lexicon name. Reading phonemes is not hearing them;
   if you cannot listen, say so in the report.

Piper details the scripts handle for you, and why:
- Text inside `[[ … ]]` is read as raw phonemes.
- A punctuation mark right after `]]` is dropped, and with it the pause. The lexicon step moves
  it inside the block: `York,` → `[[ jˈɔɾk, ]]`.
- A sentence that starts with a `[[ ]]` block runs into the previous sentence without a pause.
  Synthesising each sentence separately and adding the pause with ffmpeg fixes that.
- Longer names are replaced first, so "Duke of York" is not broken up by an entry for "York".
