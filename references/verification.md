# Verification and report

"Done" means you ran the app and looked at the result. A clean build proves nothing about the
film, the voice or the history. Keep the numbers you measure; they go into the report and the
info dialog.

## Contents
1. History check script
2. Plausibility checks
3. Stills of every shot
4. Browser test with real input
5. Full film run: frame rate, audio sync, memory
6. Production build
7. Report template

## 1. History check script

`tools/check-history.mjs` (run as `npm run check`) imports the simulation modules in Node and
compares them with documented facts. Because the simulation is a function of time, this needs
no browser. Check at least:

- **Reported distances and bearings** between actors at reported times. Print a table
  (event, reported, simulated, deviation %) and the mean and worst deviation.
- **Counts**: shots fired, salvos, torpedoes, hits, losses. Simulated totals must equal the
  documented totals you chose in the conflict table.
- **Times**: key events (first contact, opening fire, decisive hit, sinking, landing, collapse)
  happen at the documented time in the simulation.
- **Fixed points**: the end position matches the wreck or site; report the offset you applied.

Make it fail (exit code 1) on wrong counts or event times, and on distance deviations above a
threshold you set in the plan. The Scharnhorst example printed the comparison without failing;
it reached a mean deviation of 10.7 % over 27 reported distances, worst 54 % for one destroyer
during the torpedo attack. Report numbers like these honestly instead of hiding them.

## 2. Plausibility checks

Add to the check script or run once:
- Maximum speed per actor over the whole time span, with the time it occurs. Spikes above
  what the actor can do mean a seam between charts or a misread point. (The example found a
  cruiser at 49.8 kn at a chart seam; after the fix the maximum was 34.8 kn.)
- No track crosses land or walls (sample the terrain along each track).
- Computed light against an independent library: sun altitude from your own formula vs.
  `astronomy-engine` (the example agreed within 0.05°).
- Every number in the UI, info dialog and narration recomputed from the simulation or found in
  the research table. The example caught a sun altitude quoted for the wrong place.

## 3. Stills of every shot

With the test hooks (`app.manual`, `app.step`, `?film=N`), render a still of every shot at
its middle in a headless browser and look at each one (this is grill session 3). Check: subject
in frame, legible brightness, labels in the studio shots not overlapping, nothing obviously
artificial. Repeat after fixes.

## 4. Browser test with real input

Drive the production build in headless Chrome (Playwright, Puppeteer or the DevTools
protocol) with real clicks and key presses, not by calling functions:

- start screen: both buttons; loading bar reaches the end; `window.ready` becomes 1;
- film: play/pause, click and drag on the timeline, ← / →, Shift + ← / →, take the camera (F),
  move it, back to film (F) resumes at the same shot and offset, Esc;
- free mode: every time-lapse step, the timeline, every camera mode, map, labels, sound, hide UI,
  help and info dialogs;
- deep links `?film=…`, `?free&t=…`;
- window widths 1440, 1280, 820 and 390 px: nothing overlaps, controls reachable;
- the browser console has no errors or warnings from your code during all of this.

## 5. Full film run: frame rate, audio sync, memory

Play the whole film once in real time, in a browser using the real GPU, and sample every second:

- frames per second (min, median, per shot);
- audio drift: `audio.currentTime` vs. the expected position `tau − 1`; maximum drift
  should stay below the re-sync threshold (0.45 s);
- renderer memory: geometries, textures, shader programs (three.js `renderer.info`) and JS
  heap. They must stay flat; growth means a leak.

Measure honestly:
- Check the WebGL renderer string (`WEBGL_debug_renderer_info`) so you measure the real GPU,
  not a software fallback.
- Check the GPU load of other programs before measuring. In the example, full runs fell to
  5–30 fps while other programs used 65–100 % of the GPU, against 53–60 fps on a mostly free
  GPU. Do not close other people's programs to get a better number; report the condition.
- Turn off adaptive resolution (`?fix`) when you want comparable numbers.

## 6. Production build

`npm run build`, then serve `dist/` with a static server (`npm run preview`) and repeat the
browser test there. Paths must be relative (Vite `base: './'`) so the build works from any
folder or host. Check the build size and the loading time on a throttled connection.

## 7. Report template

Write the final report in the user's language. Keep it short and concrete.

```
## Result
<What was built, how to start it, film length, number of shots, chapters.>

## Verified
- History check: <n> reported distances, mean deviation <x> %, worst <y> % (<which>).
- Counts: <shots/hits/losses> match the chosen sources.
- Browser test: <what was clicked>, widths <...>, console clean.
- Full film run: <fps min/median> at <resolution>, GPU condition <...>; audio drift max <...> s;
  memory flat.
- Production build tested: yes/no.

## Interpolated or estimated
- <Track stretches, positions, hit locations, model parts not in the plans ...>

## Conflicting sources and what is shown
- <one line each>

## Not checked
- <e.g. narration not listened to by a human, frame rate on a free GPU, mobile devices>

## Sources
<main source and the most important others>
```

Never claim "verified" for something you only reasoned about. If a measurement was disturbed,
give the number and the disturbance.
