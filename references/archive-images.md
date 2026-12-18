# Archive images: finding, clearing and showing real photographs

A reconstruction is a model. A photograph of the real ship, the real people or the real
aftermath tells the viewer that the event happened and lets them compare the model with the
original. Use archive images when they exist and are free to use. Never fake them.

This file is not legal advice. It describes a careful default. If the documentary is sold, runs
with advertising, or is published by a company, tell the user which images carry conditions
and let them decide.

## Contents

1. When to look and what to expect
2. Where free material comes from
3. Search and licence triage with `find-images.mjs`
4. Reading the result: the four classes and the warnings
5. What a licence does not cover
6. Truthful use: captions, dates, no alterations
7. Where images go in the documentary
8. Building it in
9. Checks before release and report lines
10. What the search found in the Scharnhorst example

## 1. When to look and what to expect

Look during research (phase 1), right after the source table. The result goes into
`docs/01-research.md` as its own table and shapes the film plan: a portrait decides whether a
person gets a face, a photograph of the aftermath can carry a shot that no model can.

Expect gaps. The decisive moment itself is often not photographed (night, weather, nobody
there with a camera). What usually exists: the protagonists before the event, the people in
command, the place, the aftermath, survivors, damage, memorials, contemporary maps. Say in the
film what the pictures are and what is missing. An honest "no photograph of the battle exists"
is stronger than a stand-in.

## 2. Where free material comes from

Wikimedia Commons is the practical entry point because it records a licence per file and has
an API. The files there come from a few kinds of sources, and the kind decides how far to
trust the licence:

| Source | Typical licence | Notes |
|---|---|---|
| British official photographs (Imperial War Museums, Admiralty, Air Ministry) | Public domain | Crown copyright on photographs taken before 1 June 1957 has expired; the UK government stated that this applies worldwide. Scans sometimes carry an "IWM" watermark: pick another scan or crop it. |
| US federal works (Navy, Army, NARA, Library of Congress) | Public domain | Only works made by US government staff. The same archives also hold captured and foreign photographs; those are not free just because a US archive keeps them. |
| German Federal Archive (Bundesarchiv) | CC BY-SA 3.0 DE | About 80,000 pictures given to Commons in 2008, 800 pixels on the long side. Credit wording is fixed: "Bundesarchiv, Bild … / CC-BY-SA 3.0". |
| Other national archives (Nationaal Archief, Polish NAC, Australian War Memorial …) | Public domain or CC0 | Usually reliable; read the file page. |
| "Own work" by a Commons user | CC BY-SA, CC BY, CC0 | Fine for a modern photograph of a place, wreck, memorial or museum object. Not credible for a period photograph: owning a print is not owning the copyright. |
| "Public domain" with no archive named, or source "Twitter", "internet" | unclear | Treat as unusable until the file page gives a real reason. |

Commons also lists files that are public domain in the United States only. A documentary on
the web is published everywhere, so check the country the user lives in.

Outside Commons, the archives' own sites often have more and larger scans. Their terms differ
from Commons (some museums put a non-commercial licence on scans whose copyright has expired).
Use them only when the terms on that site allow it, and record the terms.

## 3. Search and licence triage with `find-images.mjs`

The script walks from Wikipedia articles to Wikidata to Commons and reads the licence data of
every file it finds. It needs Node 18 or later and no key.

```bash
node tools/find-images.mjs \
  --titles "German battleship Scharnhorst|Battle of the North Cape|Erich Bey|HMS Duke of York (17)" \
  --out docs/images.json
```

- Give the article titles of the event, each main actor, each person, each place. Use `--wiki de`
  (or another language) for articles that only exist there; run the script once per language.
- For each article it collects the pictures in the article, the main image on Wikidata (P18)
  and every file in the linked Commons category (P373), then asks Commons for licence, author,
  source, date, size and categories.
- It prints one line per file and writes everything to the JSON file. Open the `thumb` URLs or
  the file pages to look at candidates; do not download everything.
- Wikimedia limits anonymous scripts. The script waits and retries. If it still fails with
  HTTP 429, set `IMAGE_RESEARCH_CONTACT` to a project URL and wait a minute.

Categories on Commons are uneven. If a person or ship has no category, search Commons by hand
for the name and for archive numbers quoted in the literature, then add the file titles to the
research table yourself.

## 4. Reading the result: the four classes and the warnings

| Class | Meaning | What you must do |
|---|---|---|
| `free` | Public domain or CC0 | Nothing is required. Name author and archive anyway: it is the provenance. |
| `credit` | CC BY | Show author, source and licence with a link. Say if you changed the picture. |
| `sharealike` | CC BY-SA | As `credit`. A changed version of the picture (crop, retouch, colour) must carry the same licence. Whether a film that shows the picture becomes an adaptation is disputed. Shown unchanged with its credit it is commonly treated as a quotation in a collection. If the user needs certainty, for example for a commercial film, use `free` images only. |
| `no` | Anything else, or no licence data | Do not use. Fair-use files that live only on Wikipedia fall here. |

The class comes from what Commons states. The warnings point at weak statements:

- **claimed as the uploader's own work but dated long ago**, or own work without a date: do not
  use a period photograph on that basis. A recent photograph by the uploader (a memorial, a
  museum object, the place today) is fine and is marked `modern` in the JSON.
- **public domain without a named archive**: open the file page and read the reason. Use the
  file only if the reason holds in the user's country.
- **public domain in the United States only**: check the user's country.
- **restriction**: Commons marks files that show protected symbols or need care for other
  reasons. See section 5.
- **small**: under 1000 pixels. Fine as a portrait card, too coarse for a full-screen plate.

Prefer in this order: `free` from a named archive, then `credit`, then `sharealike`. Write the
choice and the reason into the research table:

| Image | Shows | Date | Archive and number | Licence | Class | Used in |
|---|---|---|---|---|---|---|

## 5. What a licence does not cover

Copyright is one of several rights. Check these separately and tell the user what you found:

- **People.** Portraits of people who died long ago are generally unproblematic. For living
  people and people who died recently, personality rights apply, and they differ by country.
  Survivors, prisoners and the dead deserve dignity whatever the law says: no faces of the
  dead as decoration, no mocking captions.
- **Symbols.** Period photographs can show symbols that are banned in some countries, for
  example the swastika in Germany. German law exempts reporting on history, science, research
  and teaching. A documentary falls under that; a thumbnail, a logo or an advertisement built
  around the symbol may not. Platforms have their own rules and may limit reach or
  advertising. Do not put such a picture on the start screen, the thumbnail or the end card.
- **Trademarks, museum photographs of objects, works of art in the picture** have their own
  rules. When in doubt, pick another picture.
- **The archive's wishes.** Archives ask for a credit even where none is required. Give it.

## 6. Truthful use: captions, dates, no alterations

The same discipline as for the reconstruction: the viewer must be able to tell what they are
looking at.

- **Every picture gets a caption with what, where and when.** A photograph of the ship from
  1939 in a film about 1943 says "1939". Never let an earlier or later picture pass for the
  event. Never use a picture of a sister ship, another unit or another place as a stand-in
  without saying so in the caption.
- **Take the caption from the archive**, shortened. If the archive's date is a range
  ("between 1939 and 1945"), say "undated, wartime".
- **Do not alter content.** No colourising, no AI upscaling that invents detail, no removing
  or adding objects, no mirrored pictures. Allowed: cropping that does not change the meaning,
  gentle contrast, scaling down. Record what you did in `credits.json` (`changes`).
- **Never generate "historical photographs".** Not with an image model, not by rendering the 3D
  scene in a photo look without labelling it. The value of the archive picture is that it is
  real; one fake destroys that for all of them.
- **Keep photograph and reconstruction apart on screen.** Photographs get a plate look (frame
  or paper edge, caption and credit), reconstruction stays full-bleed. Do not blend one into
  the other without a visible cut or label.

## 7. Where images go in the documentary

Use few, placed where they do what the model cannot. Five to ten for a ten-minute film is
plenty.

| Place | What to show | Why |
|---|---|---|
| Protagonist introduction | One photograph of the real object beside or before the model | The viewer compares; the model gains credit. |
| First mention of a person | Portrait as a small card with name, rank, dates | A face for a name. Stays for one sentence. |
| Aftermath | Survivors, damage, the place afterwards | No model replaces these. Hold the picture, lower the sound. |
| Contemporary documents | A period map or a signal form | Shows where the data comes from. |
| Info dialog | All pictures again, each with full credit | The place to look things up. |
| Free mode | Event cards on the timeline can carry the matching picture | Reward for exploring. |

Do not use archive pictures as wallpaper behind text, as a montage without captions, or on the
start screen unless the picture is `free` and shows no protected symbol.

## 8. Building it in

Download only the chosen pictures, scaled, into the project. Do not load pictures from Commons
at run time: the documentary must work offline, and Commons asks reusers not to hotlink.

```bash
node tools/find-images.mjs --get docs/images.json \
  --pick "File:Scharnhorst survivors A 021202.jpg|File:HMS Duke of York gunners A 021168.jpg" \
  --dir public/archive --width 1920
```

This writes the files and `public/archive/credits.json` with file name, Commons title and page,
credit line, licence, licence link, date, archive description and warnings. Add `caption` (your
short caption in each language) and `changes` by hand.

In the app:

- **One source of truth.** The film, the event cards and the info dialog all read
  `credits.json`. A picture without an entry cannot be shown; build the plate component so that
  it throws without one.
- **Shot format.** Add a plate to a shot instead of inventing a second timeline:
  `plate: { img: 'survivors', from: 1.5, to: 9, fit: 'full' | 'card', move: [x0, y0, z0, x1, y1, z1] }`.
  `from` and `to` are seconds inside the shot. Position, zoom and opacity are a pure function
  of the shot time, so scrubbing and pausing work like everywhere else. Use a DOM layer over the
  canvas (an `<img>` with a transform) and keep the 3D scene running dimmed behind a card or
  paused behind a full plate.
- **Caption and credit are part of the plate** and visible for as long as the picture is: caption
  below, credit small at the lower edge ("Imperial War Museums (A 21202), public domain").
  For `credit` and `sharealike` pictures the info dialog adds the licence link and the link to
  the file page.
- **Movement** is slow and small: a push of a few percent over the whole plate. No shake, no
  parallax cut-outs (they alter the picture).
- **Preload** the plate of the next shot together with its narration clip. Keep each file under
  about 400 kB; 1920 pixels wide is enough for a full plate, 800 for a card.
- **Video export.** If the film is rendered to a video file, the credits must be readable in the
  video itself (on the plate or in the end credits), because the info dialog does not travel
  with the file. Put the list into the video description as well.
- **Narration** says what the picture is when it matters ("This photograph was taken a week
  later in Scapa Flow"). The subtitle carries the same sentence.

## 9. Checks before release and report lines

```bash
node tools/find-images.mjs --check public/archive
```

The check fails if a picture has no entry in `credits.json`, if its file was deleted from
Commons, or if its licence changed since the download. Files disappear from Commons when a
licence claim turns out wrong, so run the check before every release, not only once.

Also look at each plate in the stills of every shot (`references/verification.md`): caption and
credit readable, date present, no plate on the start screen or thumbnail that carries a warning.

Report lines (add to the template in `references/verification.md`):

- Under **Verified**: number of archive pictures, classes, result of `--check`.
- Under **Not checked**: rights other than copyright (people, symbols) are not cleared by the
  script; name the pictures where this matters.
- Under **Sources**: the credit list.

## 10. What the search found in the Scharnhorst example

A trial run on eight articles (the ship, the battle, both admirals, two British ships, two
more officers), not built into the example:

| Result | Number |
|---|---|
| Files found | 287 |
| `free` | 199 |
| `credit` | 15 |
| `sharealike` | 71 |
| `no` | 2 |
| Without any warning | 105 |
| Recent photographs by the uploader (`modern`) | 43 |
| Smaller than 1000 pixels | 128 |

What that meant in practice:

- **No photograph of the battle itself.** It was fought in the polar night. The film would have
  to say so.
- **The best material is British and free**: the gun crews of HMS Duke of York after the battle
  (IWM A 21168), the blindfolded survivors coming ashore at Scapa Flow on 2 January 1944
  (IWM A 21202), the damaged director of HMS Saumarez (IWM A 21314), Admiral Fraser. One scan
  carries an "IWM" watermark in the corner.
- **The German side is thin and conditional**: the ship in 1939 and the portrait of Rear Admiral
  Bey come from the Bundesarchiv, CC BY-SA 3.0 DE, 800 pixels. Good for cards, too small for
  full plates.
- **Read the warnings, then look.** A small picture of the ship gave "Twitter" as its source
  and stays out. A file named after the ship's captain turned out to be a recent photograph of
  his memorial stone, taken by the uploader: usable, but not the portrait the name suggests.
- **Six files carry the restriction "nazi"** (flags and pennants). They would be allowed in a
  documentary under German law but do not belong on a thumbnail.
- A newspaper page from 1945 was uploaded as "own work"; the script flags it because the title
  names an old year.
- The download of four chosen pictures and the release check ran without problems.
