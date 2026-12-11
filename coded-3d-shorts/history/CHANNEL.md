# Before Engines (history)

**Promise:** how people did impossible things without machines. You stand in their sandals, meet each problem,
and watch it solved by hand, with wood, rope, stone and water.
**Audience:** curious viewers 13–35 who like history, ancient engineering and "how did they even do that" facts;
also teachers and parents who watch with kids.
**Reference film:** `aqueduct/` (`REF=aqueduct` in `STYLE.md` §8). Every value below wins over `STYLE.md` where they
differ; everything `STYLE.md` marks "every channel" still holds.
**Topics:** `TOPICS.md`.

## Format: POV + clock

The `STYLE.md` §2 skeleton, told in the second person ("You're a Roman engineer…") from the first line, with a
**date tablet** at the top of the frame that advances as the work goes on. Each loop is **constraint → the people
of the time build their answer on screen (workers, wooden cranes, ropes) → named**, and what is built stays built.

| Beat | Words (aqueduct) | What happens |
| --- | --- | --- |
| Hook | 3 sentences, 26–32 (28) | "You're a <role>, and it's <century>." / "Your job: <the impossible task, with one number>." / "No <machine>. No engines. Only <what they had>." The sting on frame 0; the tablet already reads the year ("c. AD 40"); "you" (red tunic) at work in the first set; a wax seal of the missing machine (`pump`, `gear`) struck through in red, then the seal of what you have (`drop` = gravity). |
| Constraint | 3 sentences, ~30 (inside loop 1) | The number that makes it nearly impossible ("the water can drop less than twenty metres"), shown as a dimension line, and what happens if you get it wrong ("the water simply stops"). |
| Loops ×4 | 3–6 sentences, 33–70 each (level 70 with the constraint, route 42, bridge 59, cover 33) | **constraint** ("Then hills block the way, and water can't climb.") → **"So you <build / go around / bridge / seal> it: …"** and the answer is built on screen by little workers and treadwheel cranes behind stone-dust puffs, with chisel taps and block clacks → one line of how it works, with a number → **"That's the X."**: a limestone plaque pops onto the thing and its name is carved in red, letter by letter, one chisel tap per letter, then an olive tick. The tablet advances on the cut between eras (c. AD 40 → c. AD 50 → c. AD 60). |
| False ending | 2 sentences, ~8 | "<It> reaches <the goal>. Job done." / "Not quite." (a `?`). |
| Loop 5 | 3 sentences, ~36 | The problem nobody expects at the finish line, solved and named the same way (the castellum). |
| Twist | 7 sentences, ~89 | The result that looks like a flaw ("the water is slow: it takes more than a day", the `day` seal and a "> 1 day" pill). **Ink wipe** → "Your first instinct: <the modern fix>." in the WHAT IF? wash: the instinct shown with its bad result (a steeper channel, "out of fall", `!`, "below Nîmes", a red `x`). **Ink wipe** back → "So the <people> did the opposite: <the surprising number>." → what it bought ("…and it carried water for centuries", tablet AD 100 → AD 200) → the proof: "<It> still stands, almost <N> years later." and the tablet is carved **TODAY**. |
| Rule | 2 sentences, ~9 | The hook's refrain ("No pumps. No engines.") and one line to keep ("Slow water goes the distance."). A third ink wipe returns to the opening frame. |

**Word budget:** Ryan at +15% speaks about 3.45 words a second with the pauses, so **360–375 words** land at
104–109 s (the aqueduct: 374 words, 108.06 s). If `--fit` wants more than +22%, cut words.

**The date tablet** (`drawStamp` in `fx.js`, `STAMP` in `timeline.js`): a carved limestone tablet with swallowtail
ends, centred at y = 262, Cinzel 800 54 px, ink letters. Steps are `[t, text, instant]`. A normal step happens on a
cut (`CUT(n)`) or a word: the old text sinks and fades in 0.12 s, the new one is carved in over 0.3 s with a small
bump and chisel taps. An `instant` step changes under an ink wipe, at full size, with no sound (the brush is the
sound). Write approximate dates as "c. AD 40" or "c. 2560 BC", round ones as "AD 100", and the present as "TODAY".
During the twist the tablet reads **WHAT IF?** in red on a pinkish tablet `#efd3c0`. The tablet is always on
(even with `tags=0`); after the last wipe it is back to its first step, so the loop holds.

**Twist device, the ink wipe:** a sweep of sepia ink (`drawWipe`, `#4b3526`, a wavy slanted edge and a few flying
drops) crosses the frame in 0.8 s; the frame is covered at the middle, where the picture changes underneath
(`T.wipe1 = CUT(28)` into the instinct, `T.wipe2 = CUT(31)` back to the truth, `T.loop` back to frame 0). Sound:
`brush`. Between the two wipes the whole picture is in the **WHAT IF? wash**: ×(1.0, 0.86, 0.66) + (0.07, 0.035,
0) at 0.8, old sepia on the paper, and a note "heights not to scale" where a drawing exaggerates.

**Devices that belong to this channel only:** second person from the first line, "Your job: …", "No <machine>. No
engines.", "So you <verb> it: …", "That's the X." with a carved red plaque and chisel taps, "Job done." / "Not
quite.", "Your first instinct: …" inside two ink wipes, "So the <people> did the opposite", "still stands … years
later" with TODAY on the tablet, wax seals with pictograms, the date tablet. Never "Rewind.", tape rewind or glitch,
a yellow time pill, "So you add", green ticks or Poppins (Load Bearing); never "Look inside.", "Look again.", X-ray,
scan bar, MYTH stamp or teal (Wild Inside).

## Look

An illustrated chronicle: every frame reads like a page of an old book. Warm parchment, sepia ink, limestone and
terracotta, olive and cypress greens, still blue-green water.

- **Ink:** `#4b3526` (sepia), 1.5 px × SS (thicker than Load Bearing's 1.35), via
  `createCore(canvas, { clear: COL.sky, ink: 0x4b3526, thick: 1.5 })`.
- **Toon tones:** lit = base + 10% toward white (d > 0.62); mid = base × 0.93; shade = base × **(0.80, 0.72,
  0.62)** (`uShade`, a warm sepia shade instead of the cool blue-grey).
- **Paper** (post pass, `core.js`): fixed per-pixel grain plus long fibres (`grain` 1: ±7% and ±3.5%), and a warm
  burnt vignette (`vignette` 0.55 toward `paper` (0.72, 0.58, 0.42)). Both are fixed, not animated. Set
  `vignette: 0` for stills that get cropped (the avatar).
- **Palette** (`COL` in `world.js`): parchment `#efe3c8` (sky and clear colour); grass `#b3b06e` / `#9fa35f`, dry
  `#c9bd84`, rock top `#d8cba4`; limestone `#d9c7a0`, light `#e4d4ad`; soil `#b08a5f`; terracotta `#c8693f`, roof 2
  `#b85d38`; walls `#eadbb8` / `#e3caa0` / `#d9b98c`; water `#5f9ea0`, light `#86bdb8`; cypress `#4f6b3a`, olive
  `#8f9c5e`, pine `#6c8448`, trunk `#7a5a3c`; wood `#9c6b3f`, dark `#7a4f2c`, rope `#cfb78c`; lead `#868b91`;
  channel lining `#cf8a6c`.
- **People:** "you" in a red tunic `#b33a2e`; workers in tunics `#c9a46a`, `#8c7a5a`, `#d8cdb5`, `#7d8a5a`; skin
  `#d9a27a`, hair `#3b2a1e`. Small and simple (capsule body, ball head); they walk, haul, walk inside treadwheels.
- **Sets:** the story is a journey, so the "one set" is the site, split into life-size dioramas and drawings
  that share the origin; each shot shows one (`group.visible`), and what was built stays built in all of them.
  The aqueduct: `spring` (life size), `map` (the route drawn on a board), `profile` (the route cut open from the
  side, heights not to scale), `bridge` (the Gardon valley), `city` (Nîmes and the castellum). Life-size sets are
  terrain blocks cut open on their sides, showing limestone strata (the diorama skirt).
- **Puffs:** stone dust `#dcc9a0` when something is built, water `#a9d6d0`, leaves `#9aa35a`, cream `#f1e6cf` /
  `#fff3dc`, ink `#6b4c36`.
- **Washes:** only the WHAT IF? wash (above). No night, no storm, no glitch.

## On screen

- **Captions:** Playfair Display 900, 74 px, lowercase (accents kept: "nîmes"), 1–3 words, at y = 0.615 H
  (`STYLE.md` §5), **cream `#fff6e5` with a sepia `#4b3526` outline** (0.22 × size).
- **Name plaques:** a limestone tablet `#e8d9b5` with swallowtail ends and an inner rule, the name in **Cinzel 800
  58 px, red `#a33b24`**, carved letter by letter with a dark cut under each letter; all caps ("THE CHOROBATES",
  "PONT DU GARD", "COVERED CHANNEL").
- **Labels and pills:** Playfair Display 900 (56 px by default) in ink on a parchment pill `#f6ecd4` with an ink
  border, optional pointer; units always ("20 ft", "48.77 m", "drop: 2.5 cm", "> 1 day").
- **Wax seals** (`drawSeal`): a parchment disc `#f4e8cc` with a pictogram: `pump`, `gear`, `drop` (gravity),
  `jug`, `day`; `struck` draws a red stroke across. Add pictograms per film.
- **Marks:** `?`, `!` (`#d9573a`), `x` (`#c4452c`). **Ticks:** olive `#7d9a3c` with ink. Dimension lines, dashed
  lines (points as `[x, y]` or `{x, y}`), arrows, and notes in italic Playfair Display 700 34 px ("heights not to
  scale").
- The date tablet sits at y 262 (inside the safe area); tags stay inside x 40…1040, y 210…1040.

## Sound

Synthesized in `make-audio.js` (stone, wood, water, ink; no samples, no music). Levels are the aqueduct's
(`LEVEL`), mixed so effects sit under the voice; the whole mix goes to −14 LUFS in `render.js`.

| Sound | What it is | Level |
| --- | --- | --- |
| `sting` | **the channel sting**, frame 0: two strokes of a low drum (58 Hz with a pitch drop and a skin slap, 0.2 s apart), then a short call on a bronze horn, G3 rising to D4 (a fifth) with a little vibrato; about 2.4 s | 0.5 |
| `chisel` | an iron point struck into limestone: a bright tick, a short ring, a knock of stone; one per plaque letter and on dressing stone | 0.14 |
| `clack` | a dressed block set down on another: a dry knock and a low thud; each block, bay or slab laid | 0.42 |
| `creak` | wood and rope under load (stick-slip through a wooden body); cranes, treadwheels, the chorobates | 0.11 |
| `brush` | a loaded ink brush dragged across paper; every ink wipe | 0.3 |
| `pour`, `splash` | water running in a channel, water arriving | 0.2, 0.2 |
| `pop`, `tick`, `scratch`, `thump` | shared with the base: things appearing, ticks, map lines being drawn, a heavy landing | 0.32, 0.2, 0.1, 0.5 |

The base's `whoosh`, `hiss`, `rewind`, `thunder`, `wind`, `rain`, `zap` and `groan` stay in the file but are not used
on this channel. The aqueduct places 302 sounds.

## Voice

en-GB-RyanNeural, rate +15% for the aqueduct (`vo/rate.txt`; `python3 vo/make_vo.py --fit`). A calm British
narrator; one request per sentence, cached in `vo/cache`.

## Titles and hashtags

- **YouTube title:** "How <people> <did the impossible thing> without <the machine we would use>", ≤ 70 chars
  ("How the Romans carried a river 50 km without a pump").
- **YouTube:** `#shorts #history #engineering` + 2 topic tags (`#romans #pontdugard`).
- **TikTok:** `#history #engineering #learnontiktok` + 2–3 topic tags (`#ancientrome #romans #pontdugard`); the hook
  line is the twist's number ("…drops just 2.5 cm…").
- **Reels:** 5 hashtags at most (Instagram's cap): `#history #engineering` + 3 topic tags (`#ancientrome #pontdugard
  #aqueduct`); end on the twist as a question ("Would you have made it steeper?").
- **X:** `#history` + 1 topic tag (`#romans`), inside one or two sentences (≤ 280 characters).
- **Pinned comment:** one extra true fact about the place that did not fit, then "Which <Roman> fix surprised you
  most?".
- **Facts and sources:** besides the sources, say plainly what is not recorded (which tool was used where) and
  what is not to scale.

## Reference files (`aqueduct/`)

- `src/core.js`: the renderer with the warm shade, sepia ink and paper. Copy as is.
- `src/fx.js`: captions, plaques, the date tablet, seals, labels, marks, ticks, dims, dashed lines, arrows, notes,
  the ink wipe, puffs. Copy, then add the film's seal pictograms.
- `src/world.js`: the palette and the kit: cut-open terrain blocks, cypress / olive / pine, little people, the
  treadwheel crane, the chorobates, houses, channels, arches. Reuse the people and the crane.
- `src/sets.js`: how a journey is split into sets that share the origin (life size, map, cut profile).
- `src/timeline.js`: the shot list (`sh`, `two`), building animations, puffs per set, the STAMP steps, the wipes
  and the WHAT IF? wash, overlays, the sound-event list.
- `src/cues.js`: cues from words, with accents folded (NFD), so "Nîmes" is matched as `nimes`.
- `make-audio.js`: the channel's sound palette and sting. `vo/script.json`: the beat names and the phrasing.
- `tools/frame.mjs`: try camera framings at one time without editing the shot list (`window.TRY_CAM`).
- `tools/avatar.js`: how the avatar was rendered.

## What changed in the engine (against `engineering/skyscraper`)

- `core.js`: `createCore` takes `ink` and `thick`; a shared `uShade` uniform for the shade tone (warm
  (0.80, 0.72, 0.62)); the paper pass in the last shader (`grain`, `vignette`, `paper`; `post.grain`,
  `post.vignette` per frame). The bend and the tape glitch are still there, unused.
- `fx.js`: rewritten for the look: Playfair captions in cream and sepia, Cinzel plaques carved letter by letter
  (`plaqueTaps` gives the chisel times), the date tablet `drawStamp` with instant steps, wax seals, parchment labels,
  marks, olive ticks, dims, `drawDashed` (accepts `[x, y]` arrays), arrows, `drawNote`, the ink wipe `drawWipe`;
  puff kinds (dust, water, leaf, smoke, ink).
- `main.js`: five sets instead of world/tower/weather; loads Playfair Display 900 and 700 italic and Cinzel 800;
  `window.FILM` carries `sets` and `core` (for the tools).
- `timeline.js`: one shot list over five sets, `sceneTime` (after the last wipe the scene is frame 0), and a debug
  hook: `window.TRY_CAM` replaces the shot camera (used by `tools/frame.mjs` and `tools/avatar.js`).
- `cues.js`: accent folding in word matching.
- `make-audio.js`: `chisel`, `clack`, `creak`, `brush` and the drum-and-horn `sting` added; levels in `LEVEL`.
- `package.json` / `index.html`: `@fontsource/playfair-display` and `@fontsource/cinzel`.
- `render.js`: output `out/aqueduct.mp4`; render with `--workers 2` when another render shares the machine.

## Brand

Handle @beforeengines, profile texts, cover rules and the upload routine: `../BRAND.md`. Files in `brand/`:
`logo.png` / `logo.svg` (an aqueduct arch with a red keystone), `banner-youtube.png`, `header-x.png`.
Cover: the title on a limestone tablet in Cinzel 900 capitals, ink with the highlight word in red, and the date as a
kicker (`--kicker "c. AD 50"`). Render the cover frame with `stamp=0` (the page hides the date tablet) so the
cover's own tablet is the only one: `node tools/snap.js <t> --query "captions=0&tags=0&stamp=0" --out out/cover`.

**File size:** the paper grain costs bitrate (the aqueduct came out at 182 MB at CRF 16). Re-encode at CRF 22 for
phone uploads (69 MB, no visible change); the command is in `DAILY.md` §5.

## Avatar (older alternative)

`avatar.png` (800×800, safe in a circle): the Pont du Gard's three tiers of arches over the green river, from the
film's bridge set at t = 101 s, on parchment with no vignette. Rebuild with `node tools/avatar.js --out
../avatar.png` (camera `[[6, 24, 0], -16, 5, 250]`).
