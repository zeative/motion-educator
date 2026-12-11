# How the Romans carried a river 50 km without a pump

The pilot of **Before Engines** (`history/`, see `../CHANNEL.md`). A 108-second vertical Short (1080×1920, 30 fps).
Every frame is drawn by code with three.js and every sound is synthesized; only the voice comes from
text-to-speech (en-GB-RyanNeural).

**The film in one line:** you are a Roman engineer in the first century, told to bring a spring 20 km away to Nîmes
with nothing but gravity, and the whole way the water may fall less than 20 m. Each constraint gets a Roman answer,
built on screen by people and wooden cranes and then carved on a plaque: the slope must be measured (the
chorobates), hills block the way (the winding route: 20 km becomes 50), a valley 50 m deep (the Pont du Gard),
open stone leaks and fouls (the covered channel), one channel for a whole city (the castellum). "Job done." Not
quite: the water takes more than a day. An ink wipe opens "what if?": a steeper channel spends its fall too soon
and arrives below Nîmes. A second ink wipe: the Romans did the opposite, 2.5 cm of drop across the whole bridge.
The date tablet jumps to TODAY: the bridge still stands. The rule: slow water goes the distance. The last frame is
the first frame.

## Build it

```bash
npm install
python3 vo/make_vo.py --fit    # voice -> audio/vo.wav + data/vo.js (word timings); rate searched for 105–110 s
node make-audio.js             # synthesized effects on the timeline's cues, mixed under the voice -> audio/mix.wav
node render.js --workers 2     # headless Chromium + ffmpeg, 2-second chunks -> out/aqueduct.mp4
```

The voice is cached per sentence in `vo/cache` (prune it with the snippet in `DAILY.md` §5).
`render.js --query "captions=0&tags=0"` renders without captions or tags (the date tablet stays).
`--from 40 --to 55` renders a part. A stopped render resumes: finished chunks in `out/chunks` are kept, so delete
the chunks a change touches and run it again.

## Check it

```bash
node tools/snap.js --mid --query "ss=1" && python3 tools/sheet.py out/stills out/sheet.png   # the middle of every shot
node tools/snap.js --every 0.15 --from 50.3 --to 54.6 --query "ss=1" --out out/fast         # a fast action, frame by frame
node tools/snap.js 0,108.0333 --out out/loop                                               # first and last frame (must match)
node tools/frame.mjs 64.5 '[[198,47,-72],22,50,185]'                                       # try a framing without editing the shot list
node tools/avatar.js --out ../avatar.png                                                   # the channel avatar
```

Open `index.html` through any static server to scrub it: `window.renderOut(t)` draws second `t`, a pure function
of time.

## Where things are

| File | What it holds |
| --- | --- |
| `vo/script.json` | the narration, beat by beat (hook, level, route, bridge, cover, done, castellum, twist, rule) |
| `src/cues.js` | named moments, all taken from word timings (no second is typed by hand); accents are folded, so "Nîmes" matches `nimes` |
| `src/core.js` | toon shading (3 tones, warm shade), the sepia ink pass from normals + ids + depth, 2× supersampling, the colour wash, and the paper: fixed grain, fibres and a warm vignette |
| `src/world.js` | the palette and the kit: terrain blocks cut open on limestone strata, cypress, olive and pine, Roman workers, the treadwheel crane, the chorobates, houses, channels and arches |
| `src/sets.js` | the five sets: the spring, the map of the route, the cut-open profile, the Gardon valley and its bridge, Nîmes and the castellum |
| `src/fx.js` | puffs, serif captions, carved plaques, the date tablet, seals, labels, marks, ticks, dimensions, dashed lines, arrows, notes and the ink wipe |
| `src/timeline.js` | the shot list, the building animations, puffs, the "what if" wash, the date-tablet steps, overlays and the sound-event list |
| `make-audio.js` | chisel, clack, creak, brush, the drum-and-horn sting and the base pop, tick, pour, splash, scratch, thump: all synthesized, ducked under the voice |
| `render.js`, `tools/` | rendering, stills, contact sheets, `frame.mjs` (try a camera), `avatar.js` |

## The facts it teaches

- The Nîmes aqueduct brought water from the Fontaine d'Eure near Uzès, about 20 km from Nîmes in a straight line,
  along a winding channel about 50 km long, with no pumps: gravity only.
- The whole channel falls only about 12.6 m (some sources say 17 m), so every metre of fall had to be measured.
  Vitruvius describes the chorobates, a levelling bench about 20 feet long with a water groove on top; which tools
  were used at Nîmes is not recorded.
- The Pont du Gard crosses the Gardon on three tiers of arches, 48.77 m high, with blocks of up to about 6 t,
  mostly laid without mortar and lifted by cranes worked by men walking inside treadwheels. It was built around
  AD 40–60.
- The channel was lined with lime mortar and crushed tile or pottery and covered with stone slabs.
- In Nîmes a round basin, the castellum divisorium, split the flow into 10 lead pipes for different parts of town.
- The water took about 27 hours to arrive. Across the bridge it drops only 2.5 cm (a gradient of about 1 in 18,241):
  a steeper channel would have spent the fall too soon.
- The aqueduct ran for centuries, probably into the 6th century, and the bridge still stands about 2,000 years on.

Sources are listed in `post.md`. The profile shots are not to scale in height.
