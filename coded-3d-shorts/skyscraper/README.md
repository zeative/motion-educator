# How a skyscraper survives

A 109-second vertical Short (1080×1920, 30 fps). Every frame is drawn by code with three.js and every sound is
synthesized; only the voice comes from text-to-speech. It was built straight from the "coded 3D shorts" brief.

**The film in one line:** an empty plot gets a hundred-floor tower, and each problem it meets gets a fix: it
sinks into soft ground (piles), the wind makes it sway across the wind (notched corners), the top floors get seasick
(a tuned mass damper), it gets hit by lightning (a lightning rod), and the top-floor taps run dry (water tanks every
hundred metres). Then comes a false ending. The twist: a typhoon swings the damper's ball a full metre, your instinct
is to lock it down, the tower shudders, and the tape rewinds. The swing is the damper working. The rule: the tallest
towers are built to sway. The last frame is the first frame.

## Build it

```bash
npm install
python3 vo/make_vo.py          # voice -> audio/vo.wav + data/vo.js (word timings); cached in vo/cache
node make-audio.js             # synthesized effects on the timeline's cues, mixed under the voice -> audio/mix.wav
node render.js                 # headless Chromium + ffmpeg, 2-second chunks -> out/skyscraper.mp4
```

`render.js --query "captions=0&tags=0"` renders without captions or name tags. `--from 40 --to 55` renders a part.
To refit the voice length, run `python3 vo/make_vo.py --fit`: it searches the speaking rate for the 105–110 s target.

## Check it

```bash
node tools/snap.js --mid && python3 tools/sheet.py out/stills out/sheet.png    # the middle of every shot
node tools/snap.js --every 0.15 --from 58 --to 59.4 --out out/fast             # a fast action, frame by frame
```

Open `index.html` through any static server to scrub it: `window.renderOut(t)` draws second `t`, a pure function of time.

## Where things are

| File | What it holds |
| --- | --- |
| `vo/script.json` | the narration, beat by beat |
| `src/cues.js` | named moments, all taken from word timings (no second is typed by hand) |
| `src/core.js` | toon shading (3 tones), the ink pass from normals + ids + depth, 2× supersampling, colour wash, tape glitch, and the bend: tower materials lean sideways by `bend · (height / 400)²` in the vertex shader |
| `src/world.js` | the set: the block of ground cut open (grass, topsoil, soft clay, rock), the plot, neighbours, trees, clouds, piles and the earthing plate |
| `src/tower.js` | the tower: a square skin of 20 chunks, a notched skin of wall panels whose front opens, floors, offices and people, the damper, the crown and lightning rod, the riser, tanks and pumps |
| `src/weather.js` | wind streaks, the swirls the corners shed, storm clouds, lightning bolts |
| `src/fx.js` | easing, puff balls, captions, name tags, bubbles, labels, gauges, dimensions, rain, marks, ticks, arrows |
| `src/timeline.js` | the sway, the shots, props, puffs, washes, overlays and the sound-event list |
| `make-audio.js` | pop, tick, whoosh, thump, pour, splash, scratch, rewind, thunder, wind, rain, zap, groan: all synthesized, ducked under the voice |
| `render.js`, `tools/` | rendering, stills, contact sheets |

## The facts it teaches

- Tall towers on soft ground stand on piles: concrete columns tens of metres deep (here 45 m, as deep as a
  15-storey building is tall) that carry the weight down past the soft layers.
- Wind makes a tall tower sway across the wind, not with it: vortices peel off alternate sides and push it each time.
  Stepped or notched corners break the vortices up; wind-tunnel studies of shaped corners report the force dropping by
  up to about 40%.
- People notice even slow, small sways on the top floors. A tuned mass damper, a heavy mass hung near the top,
  swings against the sway and pulls the tower back. Taipei 101's is a 660-tonne steel ball.
- Tall buildings attract lightning; the Empire State Building is struck about 20–25 times a year. A lightning rod
  and down-conductors give the strike a path to the ground through the frame, not through the rooms.
- Water can't be pushed to the top of a 400 m tower in one go: the pressure at the bottom would burst the pipes.
  Pumps lift it in stages to tanks on the way up, and each tank feeds the floors below it by gravity.
- The damper's swing is how it works: hydraulic shock absorbers under the ball turn the motion into heat.
  In August 2015, Typhoon Soudelor swung Taipei 101's ball about a metre, its largest movement on record.
