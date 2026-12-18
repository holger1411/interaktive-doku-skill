# Architecture

## Contents
1. Time model: state as a pure function of t
2. Data layout
3. Coordinates, scale and precision
4. Views: scene, map, studio
5. Models and other baked assets
6. Free mode
7. Performance budget
8. Test hooks and deep links
9. Honest presentation in the UI

## 1. Time model: state as a pure function of t

Choose one time axis: seconds since a reference instant in a named time zone (e.g. seconds since
00:00 on the day of the event, ship's time). Store it in one place (`src/data/geo.js` or
`time.js`) with helpers like `hm(h, m, s)`.

Every visible fact is computed from `t` alone:

```js
// src/sim/... : no hidden state, no "advance by dt"
export function actorState(id, t) {          // position, heading, speed, list, damage ...
  const track = TRACKS[id];
  const i = lowerBound(track, t);            // binary search in time-sorted points
  return interpolate(track[i - 1], track[i], t);
}
export function effectsAt(t) {               // shells in flight, fires, smoke columns ...
  return PLAN.filter(e => e.t0 <= t && t < e.t1).map(e => e.at(t));
}
```

Precompute once, at load, everything random or planned (which salvo fires when, where each
shot lands, when each fire starts) with a seeded generator, sorted by time. At render time,
look up by binary search. Then:

- Scrubbing and deep links are just another `t`.
- Time-lapse ×300 is the same code with a bigger step.
- Film cuts jump without replaying anything.
- A test can render any moment directly.

Allowed state: purely cosmetic things whose exact value nobody can check (spray particles,
foam texture, snow flakes). Give them their own clock (see section 7).

For slow processes (construction over years, a months-long expedition) the same holds with a
different unit: `t` in hours or days, `state(t)` returns the construction stage or the camp.

## 2. Data layout

Keep data plain and readable, with sources in comments next to the numbers.

| File | Content |
|---|---|
| `src/data/geo.js` | Projection (lat/lon ↔ local metres), time helpers, fixed points (wreck, landmark) |
| `src/data/tracks.js` | Digitised tracks per actor with time marks and status (documented / interpolated / estimated) |
| `src/data/actors.js` | Per actor: name, class, dimensions, crew, armament or equipment, model id, commander |
| `src/data/events.js` | `[t, title, text, sourceClass, key?]` |
| `src/sim/*.js` | Pure functions of t: actor state, planned effects (firing plan, hits), environment (sun, wind, visibility) |
| `src/film/shots.js` | Shot list (see film-and-narration.md) |
| `tools/check-history.mjs` | Compares the simulation with documented facts |

## 3. Coordinates, scale and precision

A battle area of 200 km with railings of 5 cm, or a city with people in it, breaks 32-bit
floats and a normal depth buffer. What worked:

- World positions in double precision on the CPU (plain JS numbers).
- A floating origin: the render origin follows the camera, snapped to a coarse grid (e.g. 256 m)
  so it does not move every frame; everything is drawn relative to it.
- A reversed-Z depth buffer with 32-bit depth where the three.js version and GPU support it.
  Check the API of the installed three.js version before using it.
- Earth curvature matters beyond a few km at sea level (ships hull-down on the horizon).

## 4. Views: scene, map, studio

Three views share the same `t`:

**Scene.** The 3D stage. Sky from the computed sun and moon, weather from the research, fog
from visibility.

**Map.** A relief map baked from an elevation grid (e.g. NOAA ETOPO via ERDDAP for sea and
coast; use a finer DEM for land detail), with tracks drawn up to `t` and actor markers.
Exaggerated relief is fine if the info dialog says so. In the film, map shots follow the
actors' positions so the action does not drift to the edge.

**Studio ("shipyard", "workshop", "hangar").** The protagonist alone in a dark studio:
- slow camera move around the model, a hinted ground or water plane with a measurement grid;
- dimension lines and labels drawn as an SVG overlay from projected 3D points, appearing one
  after another, synced to the narration;
- a data panel (`<dl>`) with the technical data of that shot;
- a cutaway (clip the hull or walls) to show armour, machinery, rooms when they matter;
- load the studio model while the shot before it plays.

The studio is where the protagonist introduction happens (see film-and-narration.md).

## 5. Models and other baked assets

Downloaded models rarely fit: unclear licence, wrong era or refit state, no articulation,
missing sister classes. What worked: a kit of parts in code (hull from frame sections,
superstructure blocks, turrets, masts, boats, doors, ladders, small human figures for scale),
assembled per actor from its plan, then baked offline by `tools/bake-*.mjs`:

- subdivide large faces, compute per-vertex ambient occlusion by ray casting
  (e.g. with `three-mesh-bvh`), write a compact binary per model into `public/`;
- moving parts (turrets, guns, doors, propellers) as separate pieces with pivots;
- a test page that shows each model alone (dev only), for checking against the plan.

Paint, camouflage and markings follow the research for that date. Leave out banned symbols.

Asset sizes in the Scharnhorst example: models 22 MB, terrain image 1.4 MB, narration 4.3 MB,
whole build about 30 MB. Show a loading bar.

## 6. Free mode

- Play/pause, time-lapse steps (e.g. ×1, ×5, ×20, ×60, ×300), a timeline over the whole span
  with event markers, previous/next event keys.
- Cameras: orbit the selected actor (drag, wheel), free flight (W A S D, Q E, Shift faster,
  moving with the selected actor), first person (bridge, cockpit, window), follow a projectile
  or other moving object when the topic has one.
- Actor list with jump-to, name labels with distance, map toggle, sound toggle, hide-UI key.
- Each actor shows its position status (documented / interpolated / estimated).
- Help dialog with all keys; info dialog with sources (see section 9).

## 7. Performance budget

Target 60 frames per second at about 1600 × 900 on a recent laptop GPU; the floor is smooth
playback of the film.

- Clamp frame `dt` (e.g. 0.25 s) so a stall does not jump the film.
- Decouple cosmetic clocks from the time-lapse: waves at ×60 flicker, so wave time runs at most
  about 1.5× real time whatever the rate.
- Adaptive resolution: average fps over ~40 frames; below ~38, lower the render scale by 15 %
  and check whether it helped. If not, the bottleneck is elsewhere: restore and wait (e.g. 45 s)
  before trying again. Above ~57 for a while, scale back up. A URL flag (e.g. `?fix`) turns this
  off for measurements.
- Cull by view frustum; level of detail for distant actors; limit particle counts.
- Memory, texture and shader counts must stay constant over a full film run (no leaks).

## 8. Test hooks and deep links

Make the app testable from a headless browser:

- `window.app` exposes state (`t`, current view, film position, fps).
- `window.ready = 1` after all assets are loaded.
- A manual mode (`app.manual = true`) stops the animation loop; `app.step(dt)` advances one
  frame, so a test can render exact moments.
- URL parameters: `?film=<shot>` starts the film at a shot, `?free&t=HH:MM` opens free mode at a
  moment, `?fix` disables adaptive resolution.

## 9. Honest presentation in the UI

- Start screen: title, one-sentence summary naming the main source, "Watch film" and "Explore",
  a note that it has sound and how long the film is, and that the viewer can jump, take the
  camera and resume.
- Event texts show their source class.
- The info dialog has these sections: basis (main source, how tracks were made, measured
  deviation), what is documented, what is added, where sources conflict (with what is shown),
  what is deliberately different (brightening, exaggerated relief), how the models were built
  and what is estimated, full source list with links, and a note that the narrator voice is
  synthetic.
