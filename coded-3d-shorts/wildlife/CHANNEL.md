# Wild Inside (wildlife)

**Promise:** how living things survive a world that is trying to kill them, shown from the inside.
**Audience:** curious viewers 13–35 who like animal facts, "how is that even possible" biology and nature films;
also parents and teachers who watch with kids.
**Reference film:** `camel/` (`REF=camel` in `STYLE.md` §8). Every value below wins over `STYLE.md` where they
differ; everything `STYLE.md` marks "every channel" still holds.
**Topics:** `TOPICS.md`.

## Format: the X-ray

The `STYLE.md` §2 skeleton, told as threat → look inside → the adaptation working → named. The animal lives in one
set (its habitat) and walks or moves through it; each adaptation stays lit in the X-ray once named.

| Beat | Words (camel) | What happens |
| --- | --- | --- |
| Hook | 3 sentences, 30–36 (36) | The hostile place as one number ("Fifty degrees in the shade, and there is no shade."), the animal walking into it, then the feat that should be impossible. Sting on frame 0; a gauge (thermometer, drop) fills on the number. |
| Loops ×4 | 4–6 sentences, 44–58 each (50, 44, 58, 51) | **threat** (the world does something, shown) → **why it should kill** (one line, a `!` mark) → **"Look inside."** (push in; the scan bar sweeps across the body; the skin goes ghostly; the picture drops into the dark teal wash) → **mechanism** in one long sentence, each part pinged by a teal ring on its word and shown working → **"Those are the X."** / **"That's its X."** (the name typed on in teal), scan out. |
| Myth-bust | inside one loop | "You've heard …" + a thought bubble of the myth (a hump with a tap), then the X-ray proves it wrong and a **MYTH** stamp slams on the bubble. |
| False ending | 2 sentences, ~18 | The list in one line ("Shields, spikes, fuel and blood: built for the desert, inside and out."), teal ticks on each structure, then **"But one reading still looks wrong."** with a gauge and a `?`. |
| Twist | 6–7 sentences, ~80 | The reading that looks deadly ("past forty degrees"). **"It looks like …"** the smart instinct (sweating, like we do), shown with its bad result (the water drop drains red). **"Look again."** = the scan-back (below). The truth, with numbers. Night undoes it. The "this is real" line: who measured it, where, when. |
| Rule | 2 sentences, ~16 | One line to keep ("In the desert, staying cool costs water. / So a camel doesn't stay cool. It runs hot."). An X-ray flash on the last word, then a gust of sand fills the frame and clears onto the opening shot. |

**Word budget:** Ava at +22% speaks about 3.25 words a second with the pauses, so **345–360 words** land at
105–110 s (the camel: 354 words, 109.1 s). That is under `STYLE.md`'s 360–375: Ava is slower than Andrew. Cut words
rather than go past +22%.

**Twist device, the scan-back:** on "Look again." the X-ray scans back up the screen. A bright cyan bar rises from
the bottom of the frame; below it the picture is already in X-ray (its own wash, `washY`), above it the normal
picture; the scan plane rises through the animal with it (`ax: "up"`, `screen: true` in the timeline's XR list).
Sound: `scan` with `rev` (a glassy chord climbing slowly from low). No time remap, no rewind.

**Devices that belong to this channel only:** "Look inside." / "Look again.", "Those are the …" / "That's its …"
(said after the X-ray, never as "So you add"), the ghost-skin X-ray and scan bar, teal ping rings, the MYTH stamp,
the thermometer and water-drop gauges, the upward scan-back, the sand-gust reset. Never "So you add …", "Your
first instinct", "Rewind.", green ticks or a yellow time pill (Load Bearing).

## Look

Warm field guide: sun-baked desert or habitat, brown ink, soft warm shade; inside the animal a dark teal X-ray with
cyan structures and orange heat.

- **Ink:** `#3a2a1f` (warm brown), 1.1 px × SS (thinner than Load Bearing's 1.35).
- **Toon tones:** lit = base + 12% toward warm white `#fff8e6` (d > 0.62); mid = base × 0.94; shade = base ×
  (0.84, 0.74, 0.68), a warm reddish shade.
- **Desert set (camel):** sky dome `#efbd83` top → `#f6d9ae` (also the clear colour) → `#fbe8c8` at the horizon;
  sand `#e8c690`, far `#e2b57d`, deep `#d9a86e`, footprints `#cfa36c`; rock `#c38e5f` / `#b07a4f`; dry grass
  `#c9a55a`; sage `#93a65f`; leaves `#7fa65a` / `#9bbd63`; twigs `#8a5a3a`; thorns `#f3e3c3`; water `#4fb4dc` /
  `#7fd0ec`; mud `#b98b5a`; reeds `#8fb35a`; sun `#fff4d6` with halo `#fde4ad`.
- **Animal (camel):** coat `#c4834a`, far `#a66d3d`, muzzle `#e4b47e`, tufts `#9c6236`, pads `#8a5a34`, nostrils
  `#4a2e1e`, eye white `#fbf4e6`, iris `#3a2618`, lashes `#3a2a1f`, ears `#a8693c`, calluses `#8a5a36`. Big
  head, big eyes with a white highlight, soft rounded shapes: appealing, never a cartoon face.
- **Washes** (multiply, add, strength), in `timeline.js`:
  - noon glare (hook only): ×(1.04, 1.0, 0.9) + (0.05, 0.03, 0) at 0.8;
  - sandstorm: ×(0.86, 0.76, 0.62) + (0.09, 0.06, 0.02), plus fog `#d8b07c` at 0.78 over 12 m;
  - golden hour: ×(1.08, 0.9, 0.72) + (0.05, 0.015, 0) at 0.85;
  - dawn: ×(1.06, 0.88, 0.86) + (0.05, 0.02, 0.04) at 0.8;
  - night: ×(0.26, 0.31, 0.58) + (0, 0.01, 0.07);
  - **X-ray:** ×(0.06, 0.13, 0.15) + (0.02, 0.09, 0.12): the sky goes to a dark teal ≈ `#14333a`.
  - Heat shimmer on wide day shots (camera > 6 m away), beyond 28 m.
- **X-ray shader** (`core.js`, shared uniforms):
  - `uXray` 0→1 over 0.5–0.8 s; `uScan` = (plane normal, w): a point is scanned where dot(n, p) < w, so the X-ray
    sweeps across the body (`ax` x, down or up); `uScanBand` lights the line where it passes (`#bfffff`, 0.06 m).
  - Ghost skin: `mix(#1c4f59, #9efaff, fresnel^2.4)`: deep teal with a bright cyan rim. It is pushed back 1.6 m
    (`uPush`) along the line of sight so the inside draws in front; the legs (below floor + 0.45…0.85 m) are not.
  - Glow structures (`glow()`): flat colour with a white rim (0.55 × fresnel^2.2), drawn only where scanned, with
    their own outline; ids ≥ 1000 skip the wash, and scanned ghost skin moves its id up by 1300 so it skips the
    wash too (all ids stay below 2048, exact in the half-float normal target).
- **Inside colours:** structures cyan `#5ce1e6` (highlight `#b6fbff`), throat `#2fb6c4`, veins `#37c3cf`, fat
  `#7fe9ec`, blood `#ff6f7d`, lips `#7fd8de`, thorn `#fff1c9`, heat orange `#ff8a3d` (body heat ramps `#ffc66b` →
  `#ff5a1f`), sweat `#7fd0ec`.

## On screen

- **Captions:** Poppins 800, 74 px, lowercase, 1–3 words, at y = 0.615 H (`STYLE.md` §5), **cream `#fff6e5` with
  a brown `#3a2a1f` outline**.
- **Name tags:** Poppins 800 70 px, typed on, **teal `#5ce1e6`** with the brown outline, above the part, with a teal
  ping ring on the part as each piece is named.
- Labels and pills: cream `#fff6e5` background, brown ink, units ("36 kg of fat", "100 L", "×2"). Losses in red
  `#e63946` ("−5 L"), savings in deep teal `#2a8f9b` ("5 L kept").
- Gauges: a thermometer (red column, reading in a pill) and a water drop that drains or fills. Marks `!` and `?`.
  Ticks and the day counter ("day 3") in teal. A cyan scan bar across the frame during the scan-back.
- Thought bubbles with drawn pictograms (the camel: `tank`, `burst`, `sweat` in `fx.js`).

## Sound

Synthesized in `make-audio.js` (organic: no beeps, no thunder, no tape). Levels are the camel's (`LEVEL`), mixed
so effects sit 7–10 dB under the voice; the whole mix goes to −14 LUFS in `render.js`.

| Sound | What it is | Level |
| --- | --- | --- |
| `sting` | **the channel sting**, frame 0: three thumb-piano plucks A3 – C4 – E4, 0.13 s apart (E3 under the last), with a rising breath of air; 1.5 s | 0.42 |
| `wind` | desert wind; `strong` for the storm | 0.13 |
| `sandhiss` | sand running over sand, in gusts (built on the base `pour`) | 0.09 |
| `step` | a soft foot in sand, on every footprint | 0.10 |
| `scan` | the X-ray passing: a glassy chord gliding up through a band of air; `rev` climbs from low (the scan-back), `down` falls away (scan out) | 0.17 |
| `heart` | a low double heartbeat every 0.86 s while the X-ray is on | 0.30 |
| `squish` | something soft closing (nostrils); `low`: the hump sagging | 0.16 |
| `wipe` | the third eyelid sweeping | 0.08 |
| `crunch`, `slide` | a thorn bitten, a thorn sliding down | 0.17, 0.08 |
| `gulp`, `splash` | drinking | 0.26, 0.22 |
| `drip` | sweat running off (the instinct) | 0.12 |
| `sizzle`, `hiss` | heat building, heat leaving at night | 0.06, 0.07 |
| `pop`, `tick`, `whoosh`, `thump`, `scratch` | shared with the base: tags, ticks, gusts, the stamp, grit | 0.28, 0.18, 0.22, 0.42, 0.08 |

## Voice

en-US-AvaMultilingualNeural, rate +22% for the camel (`vo/rate.txt`; `python3 vo/make_vo.py --fit`).

## Titles and hashtags

- **YouTube title:** the twist as a "why" line, ≤ 70 chars: "Why a <animal> <does the thing that looks wrong>"
  ("Why a camel lets its body run hot").
- **YouTube:** `#shorts #animals #wildlife #science` + 1 topic tag (`#camel`).
- **TikTok:** `#animals #wildlife #nature #learnontiktok` + 1–2 topic tags (`#camel #desert`).
- **Reels:** 5 hashtags at most (Instagram's cap): `#animals #wildlife` + 1 of `#biology #nature #science` + 2 topic
  tags (`#camel #desert`).
- **X:** `#animals` + 1 topic tag (`#camel`), inside one or two sentences (≤ 280 characters).
- **Pinned comment:** one extra true fact that did not fit, then a question ("Which camel fact surprised you most?").

## Reference files (`camel/`)

- `src/core.js`: the X-ray renderer (ghost skin, glow structures, split wash, fog, shimmer). Copy as is.
- `src/fx.js`: captions, tags, labels and the Wild Inside overlays (thermometer, drop, MYTH stamp, sand, scan bar,
  stars, ping rings). Copy, then redraw the bubble pictograms for the new film.
- `src/camel.js`: how to build an appealing animal from primitives, its glow structures, and `setPose` (head
  pose, ears, nostrils, chewing, fat, sag, swell, sweat, heat).
- `src/timeline.js`: the XR segment list (`ax`, `cont`, `show`, `screen`), the washes, the scan-back, the shot list,
  the gust reset and the sound-event list.
- `src/world.js`: a habitat set (sky dome, dunes, bush, pool, storm wall, puffs).
- `make-audio.js`: the channel's sound palette and sting. `vo/script.json`: the beat names and the phrasing.
- `tools/avatar.js`: how the avatar was rendered.

## What changed in the engine (against `engineering/skyscraper`)

- `core.js`: warm three-tone shading; brown ink 1.1 × SS; the X-ray (shared uniforms `uXray`, `uScan`,
  `uScanBand`, `uPush`, `uFloor`, `uTime`; skin pushed back along the view ray; ghost colour and scan band;
  `glow()` materials from id 1000; ghost ids + 1300; the wash skips both through the alpha of the ink pass); heat
  shimmer and storm fog in the ink pass; a second wash below a screen line (`tint2Mul`, `tint2Add`, `washY`) for the
  scan-back; `idCounts()` to check ids stay in range.
- `fx.js`: brown ink, cream captions and pills, teal tags, ticks and time pill; new bubbles (`tank`, `burst`,
  `sweat`); new overlays `drawThermo`, `drawDrop`, `drawStamp`, `drawSand`, `drawScan`, `drawStars`, `drawPing`.
- `main.js`: the camel, world, puffs and timeline; `shared.uTime`; `FILM.ids`.
- `make-audio.js`: rewind, thunder, rain, zap and groan removed; the Wild Inside synths added (above).

## Brand

Handle @wildinside3d, profile texts, cover rules and the upload routine: `../BRAND.md`. Files in `brand/`:
`logo.png` / `logo.svg` (a paw split by the scan line, skin | X-ray), `banner-youtube.png`, `header-x.png`.
Cover titles: Poppins 900 capitals, cream with the brown outline, the highlight word in teal; pick a frame with a
calm top third (the dark X-ray wash is ideal).

`avatar.png` (800×800, safe in a circle): the camel in profile, its back half in X-ray with the glowing fat in the
hump, on the warm sky. The older alternative profile picture.
