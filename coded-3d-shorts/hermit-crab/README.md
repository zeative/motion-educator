# The perfect home for a hermit crab

A 108-second vertical Short (1080×1920, 30 fps). Every frame is drawn by code with three.js and every sound is
synthesized; only the voice comes from text-to-speech. It was built straight from the "coded 3D shorts" brief.

**The film in one line:** an empty tank fills up, item by item, each one answering something the crab does
(climbing out, sluggish in the cold, trying to dunk, a shell too small, nowhere to dig, falling off the glass).
Then comes a false ending. The twist: the crab vanishes under the sand, your instinct is to dig it up, the
tape rewinds, and it was molting. The rule: leave it alone. The last frame is the first frame.

## Build it

```bash
npm install
python3 vo/make_vo.py          # voice -> audio/vo.wav + data/vo.js (word timings); cached in vo/cache
node make-audio.js             # synthesized effects on the timeline's cues, mixed under the voice -> audio/mix.wav
node render.js                 # headless Chromium + ffmpeg, 2-second chunks -> out/hermit-crab.mp4
```

`render.js --query "captions=0&tags=0"` renders without captions or name tags. `--from 40 --to 55` renders a part.
To refit the voice length, run `python3 vo/make_vo.py --fit`: it searches the speaking rate for the 105–110 s target.

## Check it

```bash
node tools/snap.js --mid && python3 tools/sheet.py out/stills out/sheet.png    # the middle of every shot
node tools/snap.js --every 0.15 --from 73.4 --to 75 --out out/fast             # a fast action, frame by frame
```

Open `index.html` through any static server to scrub it: `window.renderOut(t)` draws second `t`, a pure function of time.

## Where things are

| File | What it holds |
| --- | --- |
| `vo/script.json` | the narration, beat by beat |
| `src/cues.js` | named moments, all taken from word timings (no second is typed by hand) |
| `src/core.js` | toon shading (3 tones), the ink pass from normals + ids + depth, 2× supersampling, colour wash, tape glitch |
| `src/room.js` | the set: room, cabinet, tank, sand that rises and opens onto a burrow, and every item that pops in |
| `src/crab.js` | the hermit crab: lathe shell, IK legs, claws, eyestalks; a pose is plain data |
| `src/fx.js` | easing, puff balls, captions, name tags, bubbles, labels, marks, ticks, arrows |
| `src/timeline.js` | shots, the crab's performance, props, puffs, washes, overlays and the sound-event list |
| `make-audio.js` | pop, tick, whoosh, thump, hiss, pour, splash, scratch, rewind: all synthesized, ducked under the voice |
| `render.js`, `tools/` | rendering, stills, contact sheets |

## The facts it teaches

- Hermit crabs escape open tanks; a glass lid keeps them in and holds the humidity their modified gills need (~75%).
- They are tropical: a heat mat on a thermostat keeps the warm end near 80°F; cold makes them sluggish.
- They carry water in their shells to keep their gills wet, so they need a salt water pool deep enough to dunk in.
- They can't grow a shell; they move into empty snail shells, so spares one size up are needed.
- They molt buried: substrate (sand mixed with coconut fiber) about six inches deep and damp enough to hold a tunnel.
- They are climbers, so a branch with rough bark helps.
- A molting crab is soft for weeks and digging it up can kill it; it eats its old exoskeleton to recover the calcium.
