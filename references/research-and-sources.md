# Research and sources

How to research a topic so that the simulation can be built from it and checked against it.
Output goes to `docs/01-research.md` and `docs/02-grill-sessions.md` in the user's language.

## Contents
1. Source hierarchy
2. What `docs/01-research.md` must contain
3. Geometry: primary sources before modelling
4. Digitising maps, charts and plans
5. Environment for the exact date and place
6. Events and their source class
7. Gaps: interpolate and mark
8. Grill sessions

## 1. Source hierarchy

Pick one **main source** that has times and places, ideally an official report written close
to the event with maps (after-action report, inquiry report, expedition log, construction
records, flight log). Everything else is checked against it or fills its gaps.

| Class | Examples | Use for |
|---|---|---|
| Official / primary | Reports with maps, logs, inquiry findings, plans and drawings from the builder | Times, tracks, counts, geometry |
| Eyewitness | Survivor statements, letters, interviews | Atmosphere, details no report has (colours, sounds, weather felt) |
| Later literature | Monographs, specialist websites, encyclopaedias | Technical data, context; check against primary |
| Computed | Sun and moon position, distances, speeds | Light, plausibility |

Record the source per value, not per paragraph. When two sources disagree, do not pick
quietly; put it in the conflict table.

## 2. What `docs/01-research.md` must contain

1. **Four-part map**: stage, actors, timeline, protagonist (see SKILL.md).
2. **Time convention**: which time zone all times use (e.g. ship's time "zone −1") and the
   reference instant the simulation counts seconds from.
3. **Main source** with full citation and link to text and scan.
4. **Source table**: topic → source.
5. **Environment**: light, weather, visibility, temperature, sea or ground state, with values.
6. **Conflict table** with your decision:

   | Point in dispute | Variants (with sources) | Simulation |
   |---|---|---|
   | Cause of hit at 18:20 | Shell (A, B) or torpedo (C, D) | Shell, called disputed in the narration |

7. **Protagonist data table**: value and source per row. When values conflict (e.g. armour
   320 vs 350 mm), say so and decide whether the film names both.
8. **Geometry sources** per modelled actor, and what is still estimated.
9. **Casualty and survivor numbers** with source, and which one you use.
10. **Archive images**: the table of usable photographs with archive number, licence class and
    intended use, and a line on what is not photographed. How to find and clear them is in
    `references/archive-images.md`.

## 3. Geometry: primary sources before modelling

A model built from memory, photos or side views looks right and is wrong. In the Scharnhorst
example, turret and superstructure positions were off by up to 9 m until the shipyard's plan
book (1:200, frame spacing 1 m) was found in a national archive scan. After that every major
part sat on its documented frame.

Search, in this order:
- Builder's plans and general arrangement drawings (archives, digitised collections such as
  archive.org, national archives, museum collections).
- Official surveys and measured drawings (architectural surveys, archaeological site plans).
- Manufacturer drawings and manuals (aircraft, vehicles).
- Wreck or site surveys for the final state.

Then write down a **coordinate convention** (e.g. `x = frame − 114.7`, bow positive, y up) and a
table "part → position in plan → position in model". Check the convention at two ends (bow and
stern, or two corners). List what the plan does not show and is therefore estimated (later
refits, small fittings). Secondary actors may use main dimensions and side views; say so.

## 4. Digitising maps, charts and plans

Tracks from historical charts are the backbone of a moving simulation.

- Read points in chart pixels with time marks where the chart has them. Points without time
  are distributed along the path by length between their timed neighbours.
- Each chart has its own scale (pixels per nautical mile, metre, ...) and an anchor: one point
  whose real position the text states. Join charts at a shared point (the same actor at the
  same time on both).
- Use one projection for tracks and terrain (an equal-area azimuthal projection around the
  area works well for a region of a few hundred km).
- Dead-reckoned positions are often off. If a fixed point is known today (wreck, ruin,
  landing site), shift the whole set of tracks gradually onto it, keeping relative geometry
  intact, and document the offset.
- Check tracks against the distances and bearings the text reports (see verification.md).
  Check maximum speeds: a spike above what the actor can do is usually a seam or a misread
  point. Check that nothing crosses land or walls; if a route had to be reconstructed (e.g.
  through a fjord), say so.

## 5. Environment for the exact date and place

Compute what can be computed: sun and moon altitude and azimuth for the date, time and
position (e.g. with `astronomy-engine`), moon phase. Take weather, wind, sea state and
visibility from the reports and eyewitnesses. These decide the look: a polar-night battle is
almost black; a summer flight is bright. If you brighten scenes for legibility, offer the
original darkness as a switch and say so in the info dialog.

## 6. Events and their source class

Keep events as data: time, title, short text, source class, and whether it is a key event.

```js
// [t, title, text, sourceClass, key?]
[T(9, 31), 'Radar destroyed', 'A hit on the foremast ...', 'official', 1],
```

Source classes the UI shows: `official` (report), `witness` (statements), `literature`
(later sources), `disputed` (historians disagree). Use them in the event list and on screen.

## 7. Gaps: interpolate and mark

Typical gaps: the night before the first contact, an actor out of sight for two hours, the
exact path of minor actors, the exact place of many hits. Fill them with the simplest plausible
assumption (straight line at known speed, route along the only navigable water, distribution of
a known total over a known window) and attach a status:

- `documented`: from the main source or a primary source.
- `interpolated`: between documented points.
- `estimated`: no direct source; reasoned from context.

The UI shows the status for each actor and in the info dialog. Counts (shots, hits, losses)
must come out at the documented totals even when the individual events are distributed.

## 8. Grill sessions

Play interviewer and interviewee. Each answer cites a finding or a test result and ends with a
decision ("→ ..."). Write them down with question numbers so later sessions can refer back.

**Session 1, story and scope (after research)**
- Which time span? Does the viewer understand the outcome without the earlier phases?
- Where do positions come from? What if they are wrong (and how do we know)?
- What happens in the gaps?
- Is every individual event simulated, or totals distributed? Which totals must match?
- How do we treat the dead? What is shown at the end?
- Will the scene be legible (night, fog, scale)?

**Session 2, technique (before building)**
- Time-lapse and scrubbing with stateful effects? (→ pure functions of t)
- What happens to waves, clouds, crowds at ×300?
- Scale: area size vs smallest detail; float precision and depth buffer.
- Models: download or build? Licence, accuracy, articulation (turrets, doors).
- How does the viewer find anything in a large area? (labels, list, map, film mode)
- Who narrates, in which language, at what cost?
- Biggest risk? (Usually: technically correct but looks like a tech demo.)

**Session 3, at the running picture**
Take a still of every shot (headless browser, `?film=N`). For each: is the subject in frame,
is it legible, does anything look obviously computer-made (round smoke balls, uniform foam,
overexposed splashes, clean wrecks)? Is the timing right (actor actually there at that
moment)? Fix and record.

**Session 4, acceptance**
- Do statements in the UI and narration match the simulation (recompute them)?
- Are speeds, turns and positions physically possible?
- Does anything cross land?
- How far are simulated distances from reported ones (mean, worst)?
- Does every control work at several window widths?
- Is the frame rate acceptable, measured honestly?
