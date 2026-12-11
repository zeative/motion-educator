# Coded 3D Shorts: the locked style

Every film in this folder follows this page. It was fixed after "how a skyscraper survives" (`skyscraper/`), which is
the reference: when in doubt, do what that film does. Nothing here comes from the repo's motion-educator skill
(`kit/`, `templates/`, `references/`, `SKILL.md`); do not use those for these films.

## 1. What a film is

- One vertical Short: **1080×1920, 30 fps, 105–110 s**, English narration, burned-in captions, synthesized sound,
  no music.
- **One set that starts empty and fills up.** A plot of land, an empty tank, a bare launch pad, an empty clearing.
  Each fix the story adds stays in the set. The last frame is the first frame (the set empty again), so it loops.
- Drawn entirely by code: three.js primitives only (boxes, cylinders, spheres, capsules, lathes, tubes). No images,
  no models, no textures except small canvas patterns drawn in code (windows, bands).
- `window.renderOut(t)` is a pure function of `t`. Every moment comes from a spoken word (`src/cues.js`); no second
  is typed by hand.

## 2. The structure (do not change it)

| Beat | Length | What happens |
| --- | --- | --- |
| Hook | 2 sentences | The empty set gets its subject. "Looks like it could … forever." |
| Loops ×4 | 4–6 sentences each | **problem** (show it going wrong) → **why** (one number or mechanism) → "So you add X." (X pops in on the word) → **how** it works (show it working) → "That's the X." (name tag typed on, green tick) |
| False ending | 2 sentences | "Now it has everything." (ticks on every item) / "Except one thing." |
| Loop 5 | 4–5 sentences | one more problem and fix, the one nobody expects |
| Twist | 6–7 sentences | "Years later…" a bigger test. The fix looks like it is failing. "Your first instinct: …" (the wrong reaction, shown, with a bad result). "Rewind." (tape rewind: the shot plays backwards with glitch). The truth: what looked like failure is the fix working. One real-world proof (a named place, a year). |
| Rule | 2 sentences | One line the viewer keeps, then the set empties in one big puff and the camera returns to the opening frame. |

- 360–375 words. Short sentences, one idea each, numbers with units, no jargon without a picture.
- The twist must be true and surprising: the instinct is what a smart person would do, and it is wrong.
- Name real places, buildings or events in the narration only as facts (a year, a number). Never imitate a brand,
  logo or person.

## 3. The look (locked values: copy, do not retune)

- Flat toon, **three tones** per colour: lit (+10% toward white), mid (×0.93), shade (×0.76/0.78/0.86 cool).
  `src/core.js` holds the shader; copy it unchanged.
- **Ink lines** from a normal + id + depth pass: id jump, normal dot < 0.72, or depth Laplacian > 0.05·z.
  Ink colour `#1d1e22`, thickness 1.35 px × SS. Rendered at **SS = 2** and shrunk.
- Coplanar faces with different materials z-fight and draw stair-step ink: share one material or offset the faces.
- Shadows are soft dark blobs only. Glass is a tint plus two white streaks.
- Palette: soft sky `#a9d9f2`, saturated but light pastels for the set, one or two hero colours (the skyscraper's
  gold ball `#f2c14e`, red clamps `#e63946`). Interiors warm walls `#f6eddc` against blue-grey floors `#aebdc9`.
- **Time-of-day wash** in post: day (none), storm (×0.56/0.62/0.80, +0.02/0.025/0.06), warm dawn for the rule.
  Lightning flashes lift the wash toward white. Anything that must glow through a dark wash (a strike, a spark)
  rides a flash, or it turns olive.
- Show the inside: cut-away sets (a block of ground cut open, a front wall that pops off with puffs) so the
  mechanism is visible.

## 4. Motion

- Items **pop in with overshoot** (`backOut`) **behind a burst of white puff balls**, on the word that names them.
  Keep pop puffs small enough (size ≈ the item, 0.55–0.7 s) that the item is seen before the camera moves on.
- **The camera always moves:** every shot eases between two framings (orbit look/yaw/pitch/dist). Cut on the
  midpoint of the pause between sentences (`CUT(n)`).
- Close shots ride with what they look at (if the subject bends, sways or moves, add its offset to the camera);
  wide shots stand still so the motion reads against the ground.
- **0.25 s camera shake** on every hit (thump, strike, burst, clamp).
- The closing puff: several big real-time puffs over the subject on the last word; the subject is gone under them.

## 5. On screen

- **Captions:** lowercase, 1–3 words per group, each word pops (0.16 s), Poppins 800 74 px, white with ink outline,
  centred at **y = 0.615 H**. Keep everything else out of the band 1080–1290 px.
- **Name tags:** typed on letter by letter, bright colour (yellow `#ffd23f`, sky `#7cc8ff`, cyan `#5ee6ff`, pale
  yellow `#fff07a`), Poppins 800 70 px, clamped inside the frame (x 40…1040, y 210…1040).
- **Thought bubbles** with a drawn pictogram (seasick face, no-clamp sign, dry tap…), **labels** with units in
  rounded pills (`660 t`, `45 m`, `40 bar`), **gauges**, **dimension lines**, **marks** (`?`, `!`, anger, cold),
  **green ticks**, **arrows** (straight double-headed for motion, wavy for flows).
- **Time labels** in a yellow pill at the top: "a windy day", "a stormy night", "years later", "◀◀ rewind".
- Captions and tags can be switched off (`?captions=0&tags=0`).

## 6. Sound

- Synthesized only (`make-audio.js`): pop, tick, whoosh, thump, pour, splash, scratch, rewind, thunder, wind, rain,
  zap, groan. Add a new synth there when a film needs one; never use samples or music.
- Every effect sits on the same cue as its picture (the timeline returns the event list). Ducked under the voice,
  peak limited to −1 dBFS.

## 7. Voice

- edge-tts, **en-US-AndrewMultilingualNeural**, one request per sentence, word boundaries kept (`vo/make_vo.py`).
- Rate: `python3 vo/make_vo.py --fit` to land at 105–110 s (the skyscraper used +17% for 366 words). If the fit
  needs more than +22%, cut words instead.
- edge-tts goes through the proxy: `make_vo.py` already loads `/root/.ccr/ca-bundle.crt`. Never turn off TLS checks.

## 8. Making a new film

```bash
cd coded-3d-shorts
mkdir <slug> && cd <slug>
cp -r ../skyscraper/{package.json,package-lock.json,.gitignore,index.html,render.js,make-audio.js,tools} .
mkdir -p src vo data audio && cp ../skyscraper/src/{core.js,fx.js,main.js} src/ && cp ../skyscraper/vo/make_vo.py vo/
npm install
```

Then write, in this order:
1. `vo/script.json` (title, voice, beats → sentences), then `python3 vo/make_vo.py --fit`.
2. `src/cues.js`: every named moment as `W(n, "word")`. Check each word exists (it throws if not).
3. The set: `src/world.js` (ground, surroundings) and one file per subject (`src/tower.js` in the skyscraper).
4. `src/timeline.js`: the keyframed values, the shot list, props, puffs, washes, overlays, the sound-event list.
5. Rename the output in `render.js`, the title in `index.html` and `package.json`, and fix pictograms in `src/fx.js`.

## 9. Checks (all of them, every film)

```bash
node tools/snap.js --mid --query "ss=1" && python3 tools/sheet.py out/stills out/sheet.png --cols 11 --w 180
node tools/snap.js --every 0.15 --from A --to B --query "ss=1" --out out/fast      # every pop, hit, strike, rewind
node tools/snap.js 0,<last frame> --out out/loop                                   # first frame == last frame
```

Look for, and fix before rendering:
- the subject out of frame, a tag or label off the edge or in the caption band;
- an item hidden by slabs, walls or its own puff when it is named;
- anything moving in the model that the camera does not follow in a close-up;
- faces z-fighting, ink stair-steps, empty grey frames (a close-up of nothing);
- the loop: compare the first and last frame pixel for pixel (`max diff 0`).

## 10. Deliverables (per film)

| File | What |
| --- | --- |
| `out/<slug>.mp4` | the film (not in git: too big) |
| `<slug>/post.md` | title, captions and hashtags, ready to paste (format below) |
| `<slug>/cover.jpg` | a 1080×1920 cover frame, captions and tags off, the most striking moment |
| `<slug>/README.md` | the film in one line, build, check, files, **the facts it teaches** (each one checked) |

Cover: `node tools/snap.js <t> --query "captions=0&tags=0" --out out/cover`, then
`ffmpeg -i out/cover/<t>.png -q:v 3 cover.jpg`.

`post.md` format:

```
# <Title>

## YouTube Shorts
Title: <≤ 70 chars, curiosity, no clickbait lie>
Description: <2–3 lines> + 3–5 hashtags, always #shorts

## TikTok
<hook line> <one line of payoff tease> + 4–6 hashtags

## Instagram Reels
<2–4 short lines, a question to the viewer at the end> + 5–8 hashtags

## Bahasa Indonesia (alternatif)
<the TikTok caption, in natural Indonesian>

## Pinned comment
<one extra fact that did not fit, as a question or a fun aside>

## Facts and sources
- <each number in the film> — <source name, year>
```

## 11. Topics

- `TOPICS.md` holds the backlog and the log of finished films. Never repeat a topic, and never use the same
  category two films in a row.
- Check every number with a web search before writing it into the script, and list the source in `post.md`.
- Medical, legal or financial "do this" advice is out: explain how something works, never what a viewer should take.
