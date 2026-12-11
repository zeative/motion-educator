# Coded 3D Shorts: the locked style

Three channels share one engine and one quality bar (`CHANNELS.md`). This page is the shared base. Each channel's
`<channel>/CHANNEL.md` sets its own format, look values, captions, voice and sound, and wins where it differs from
this page. When in doubt, do what the channel's reference film does (named in its `CHANNEL.md`). The base was fixed
after "how a skyscraper survives" (`engineering/skyscraper/`), and every value below marked **(Load Bearing)** is
that channel's.

Nothing here comes from the repo's motion-educator skill (`kit/`, `templates/`, `references/`, `SKILL.md`); do not
use those for these films.

## 1. What a film is (every channel)

- One vertical Short: **1080×1920, 30 fps, 105–110 s**, English narration, burned-in captions, synthesized sound,
  no music.
- **One set the story builds in.** Each fix, adaptation or invention the story adds stays in the set. The last frame
  is the first frame, so it loops.
- Drawn entirely by code: three.js primitives only (boxes, cylinders, spheres, capsules, lathes, tubes). No images,
  no models, no textures except small canvas patterns drawn in code (windows, bands, grain).
- `window.renderOut(t)` is a pure function of `t`. Every moment comes from a spoken word (`src/cues.js`); no second
  is typed by hand.

## 2. The structure

Every channel keeps the same skeleton: a hook inside 3 s, 4–5 loops of problem → answer shown working → named, a
false ending, one more loop, a twist where the smart instinct is wrong (shown, with its bad result, then undone with
the channel's own transition), one real-world proof (a named place, a year), and a one-line rule. 360–375 words.
How each beat is told is the channel's (`CHANNEL.md`). **(Load Bearing)**:

| Beat | Length | What happens |
| --- | --- | --- |
| Hook | 2 sentences | The empty set gets its subject. "Looks like it could … forever." |
| Loops ×4 | 4–6 sentences each | **problem** (show it going wrong) → **why** (one number or mechanism) → "So you add X." (X pops in on the word) → **how** it works (show it working) → "That's the X." (name tag typed on, green tick) |
| False ending | 2 sentences | "Now it has everything." (ticks on every item) / "Except one thing." |
| Loop 5 | 4–5 sentences | one more problem and fix, the one nobody expects |
| Twist | 6–7 sentences | "Years later…" a bigger test. The fix looks like it is failing. "Your first instinct: …" (the wrong reaction, shown, with a bad result). "Rewind." (tape rewind: the shot plays backwards with glitch). The truth: what looked like failure is the fix working. One real-world proof (a named place, a year). |
| Rule | 2 sentences | One line the viewer keeps, then the set empties in one big puff and the camera returns to the opening frame. |

- Short sentences, one idea each, numbers with units, no jargon without a picture.
- The twist must be true and surprising: the instinct is what a smart person would do, and it is wrong.
- Name real places, buildings or events in the narration only as facts (a year, a number). Never imitate a brand,
  logo or person.
- Each channel's devices (catch-phrases, twist transition, stamps) are its own: never borrow another channel's.

## 3. The look

Shared engine (every channel; copy, do not retune):
- Flat toon, **three tones** per colour: lit (+10% toward white), mid (×0.93), shade (×0.76/0.78/0.86 cool, or the
  channel's shade tint). `src/core.js` holds the shader.
- **Ink lines** from a normal + id + depth pass: id jump, normal dot < 0.72, or depth Laplacian > 0.05·z.
  Rendered at **SS = 2** and shrunk.
- Coplanar faces with different materials z-fight and draw stair-step ink: share one material or offset the faces.
- Shadows are soft dark blobs only. Glass is a tint plus two white streaks.
- Show the inside: cut-away sets, a wall that pops off, an X-ray skin, so the mechanism is visible.
- Washes in post (storm, night, dawn); anything that must glow through a dark wash rides a flash, or it turns olive.

**(Load Bearing)** values: ink `#1d1e22`, 1.35 px × SS; soft sky `#a9d9f2`; light saturated pastels for the set;
one or two hero colours (gold `#f2c14e`, red `#e63946`); interiors warm walls `#f6eddc` against blue-grey floors
`#aebdc9`; storm wash ×0.56/0.62/0.80 +0.02/0.025/0.06; warm dawn for the rule.

## 4. Motion (every channel)

- Items **pop in with overshoot** (`backOut`) **behind a burst of white puff balls**, on the word that names them.
  Keep pop puffs small enough (size ≈ the item, 0.55–0.7 s) that the item is seen before the camera moves on.
- **The camera always moves:** every shot eases between two framings (orbit look/yaw/pitch/dist). Cut on the
  midpoint of the pause between sentences (`CUT(n)`).
- Close shots ride with what they look at (if the subject bends, sways or walks, add its offset to the camera);
  wide shots stand still so the motion reads against the ground.
- **0.25 s camera shake** on every hit.
- The closing: the set returns to its first state under a big burst, and the camera returns to the opening frame.

## 5. On screen

Shared (every channel, because of the platforms' buttons and titles):
- **Captions:** lowercase, 1–3 words per group, each word pops (0.16 s), 74 px, centred at **y = 0.615 H**.
  Keep everything else out of the band 1080–1290 px.
- **Tags and labels** clamped inside x 40…1040, y 210…1040. Nothing important above y 210 or below y 1500.
- Captions and tags can be switched off (`?captions=0&tags=0`).

**(Load Bearing)**: captions Poppins 800, white with ink outline. Name tags typed on, bright colours (yellow
`#ffd23f`, sky `#7cc8ff`, cyan `#5ee6ff`, pale yellow `#fff07a`), Poppins 800 70 px. Thought bubbles with drawn
pictograms, labels with units in rounded pills (`660 t`, `45 m`), gauges, dimension lines, marks (`?`, `!`),
green ticks, arrows. Time labels in a yellow pill at the top ("a windy day", "years later", "◀◀ rewind").

## 6. Sound

- Synthesized only (`make-audio.js`); never samples or music. Add a new synth there when a film needs one.
- Every effect sits on the same cue as its picture (the timeline returns the event list). Ducked under the voice,
  peak limited to −1 dBFS.
- **(Load Bearing)** palette: pop, tick, whoosh, thump, pour, splash, scratch, rewind, thunder, wind, rain, zap, groan.

## 7. Voice

- edge-tts, one request per sentence, word boundaries kept (`vo/make_vo.py`). The voice is the channel's
  (**(Load Bearing)**: en-US-AndrewMultilingualNeural).
- Rate: `python3 vo/make_vo.py --fit` to land at 105–110 s. If the fit needs more than +22%, cut words instead.
- edge-tts goes through the proxy: `make_vo.py` already loads `/root/.ccr/ca-bundle.crt`. Never turn off TLS checks.

## 8. Making a new film

Copy the engine from the channel's reference film (`REF`, named in its `CHANNEL.md`):

```bash
cd coded-3d-shorts/<channel>
REF=<reference film folder>          # e.g. skyscraper in engineering/
mkdir <slug> && cd <slug>
cp -r ../$REF/{package.json,package-lock.json,.gitignore,index.html,render.js,make-audio.js,tools} .
mkdir -p src vo data audio && cp ../$REF/src/{core.js,fx.js,main.js} src/ && cp ../$REF/vo/make_vo.py vo/
npm install
```

Then write, in this order:
1. `vo/script.json` (title, the channel's voice, beats → sentences), then `python3 vo/make_vo.py --fit`.
2. `src/cues.js`: every named moment as `W(n, "word")`. Check each word exists (it throws if not).
3. The set: `src/world.js` (ground, surroundings) and one file per subject (`tower.js`, `crab.js`, …).
4. `src/timeline.js`: the keyframed values, the shot list, props, puffs, washes, overlays, the sound-event list.
5. Rename the output in `render.js`, the title in `index.html` and `package.json`, and fix pictograms in `src/fx.js`.

## 9. Checks (all of them, every film)

```bash
node tools/snap.js --mid --query "ss=1" && python3 tools/sheet.py out/stills out/sheet.png --cols 11 --w 180
node tools/snap.js --every 0.15 --from A --to B --query "ss=1" --out out/fast      # every pop, hit, reveal, twist
node tools/snap.js 0,<last frame> --out out/loop                                   # first frame == last frame
```

Look for, and fix before rendering:
- the subject out of frame, a tag or label off the edge or in the caption band;
- an item hidden by walls, skin or its own puff when it is named;
- anything moving in the model that the camera does not follow in a close-up;
- faces z-fighting, ink stair-steps, empty frames (a close-up of nothing);
- the loop: compare the first and last frame pixel for pixel (`max diff 0`).

## 10. Deliverables (per film)

| File | What |
| --- | --- |
| `out/<slug>.mp4` | the film (not in git: too big) |
| `<slug>/post.md` | title, captions and hashtags, ready to paste (format below) |
| `<slug>/cover.jpg` | the 1080×1920 cover / thumbnail in the channel's style (badge + 1–3 line title on a clean frame; `BRAND.md`) |
| `<slug>/README.md` | the film in one line, build, check, files, **the facts it teaches** (each one checked) |

Cover: render a clean frame, then set the title on it with the brand tool (rules in `BRAND.md`, "Covers and
thumbnails"):

```bash
node tools/snap.js <t> --query "captions=0&tags=0" --out out/cover   # Before Engines: add &stamp=0
node ../../brand/tools/cover.mjs --channel <folder> --frame out/cover/<t>.png --title "Line|line *hi*" \
  --out cover.jpg --check out/cover-check.png
```

Look at `out/cover-check.png` (the cover, its 3:4 grid crop, a square crop) before you send it.

`post.md` format (hashtag sets from the channel's `CHANNEL.md`):

```
# <Title>

## YouTube Shorts
Title: <≤ 70 chars, curiosity, no clickbait lie>
Description: <2–3 lines> + 3–5 hashtags, always #shorts

## TikTok
<hook line> <one line of payoff tease> + 4–6 hashtags

## Instagram Reels
<2–4 short lines, a question to the viewer at the end> + at most 5 hashtags (Instagram's cap)

## X
<the TikTok hook in one or two sentences, ≤ 280 characters with 1–2 hashtags>

## Cover
<frame time and the cover title; the frame to pick where a platform takes no image>

## Pinned comment
<one extra fact that did not fit, as a question or a fun aside>

## Facts and sources
- <each number in the film> — <source name, year>
```

## 11. Topics

- Each channel has its own `<channel>/TOPICS.md`: the backlog and the log of finished films. Never repeat a topic;
  vary the sub-theme film to film (not two bridges in a row, not two deserts in a row).
- Check every number with a web search before writing it into the script, and list the source in `post.md`.
- Medical, legal or financial "do this" advice is out: explain how something works, never what a viewer should take.
