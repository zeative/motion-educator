# How a camel survives the desert

A 109-second vertical Short (1080×1920, 30 fps), and the pilot and reference film of **Wild Inside**
(`../CHANNEL.md`). Every frame is drawn by code with three.js and every sound is synthesized; only the voice comes
from text-to-speech.

**The film in one line:** a camel walks into 50 °C with no water for days, and the X-ray opens it up four times. A
sand storm shows its nostrils squeezing shut, long lashes and a wiping third eyelid. A thorn bush shows the cone-shaped
bumps lining its mouth. The hump is fat, not water (the myth stamped), and sags as it burns. A water hole shows the
oval red blood cells that swell to twice their size without bursting. Then the false ending ("one reading still looks
wrong"). The twist: by late afternoon its body is past 40 °C, and it looks like it's overheating and should sweat. The X-ray
scans back up from the feet: it lets itself heat from 34 to 41 °C by day, so it doesn't sweat out almost 5 L of water,
and the cold night takes the heat back. Sahara, 1950s. The rule: staying cool costs water, so a camel runs hot. A gust
of sand wipes the set, and the last frame is the first frame.

## Build it

```bash
npm install
python3 vo/make_vo.py          # voice (Ava, +22%) -> audio/vo.wav + data/vo.js (word timings); cached in vo/cache
node make-audio.js             # synthesized effects on the timeline's cues, mixed under the voice -> audio/mix.wav
node render.js --workers 2     # headless Chromium + ffmpeg, 2-second chunks -> out/camel.mp4
```

`render.js --query "captions=0&tags=0"` renders without captions or name tags. `--from 40 --to 55` renders a part.
`node tools/avatar.js` redraws the channel avatar (`../avatar.png`).

## Check it

```bash
node tools/snap.js --mid --query "ss=1" && python3 tools/sheet.py out/stills out/sheet.png --cols 11 --w 180
node tools/snap.js --every 0.15 --from 83.9 --to 85.1 --query "ss=1" --out out/fast    # "Look again", frame by frame
node tools/snap.js 0,109.067 --out out/loop                                            # first frame == last frame
```

## Where things are

| File | What it holds |
| --- | --- |
| `vo/script.json` | the narration, beat by beat (354 words) |
| `src/cues.js` | named moments, all taken from word timings |
| `src/core.js` | the shared toon + ink engine, warmed (brown ink), plus the X-ray: ghost skin, glow structures, scan plane, a second wash below a screen line |
| `src/world.js` | the desert: sky dome, sun, ground, dunes, rocks, tufts, the thorn bush, the water hole, the sand-storm wall, footprints |
| `src/camel.js` | the camel: body, hump with fat lobes, IK legs with a pacing gait, a live neck tube, head with chewing jaw, blinking lidded eyes, lashes, nostril flaps, and every X-ray structure (papillae, gullet, vein with blood cells, heat core) |
| `src/fx.js` | easing, puffs, captions (cream), tags (teal), bubbles (tank / burst / sweat pictograms), labels, thermometer, water drop, MYTH stamp, blowing sand, scan bar, stars, pings |
| `src/timeline.js` | walks, head poses, the shots, the X-ray looks, props, puffs, washes, overlays and the sound-event list |
| `make-audio.js` | sting, scan, heart, step, sand hiss, wind, squish, wipe, crunch, slide, gulp, splash, sizzle, drip, pop, tick, whoosh, thump, hiss, scratch |
| `render.js`, `tools/` | rendering, stills, contact sheets, the avatar |

## The facts it teaches

- Desert air in the shade can pass 50 °C: Ouargla, Algeria, recorded 51.3 °C on 5 July 2018, Africa's highest
  reliably measured temperature.
- A camel can lose about a quarter of its body weight in water (25–30 %) and keep going.
- Its nostrils can close against blowing sand; it has two rows of long eyelashes, and a thin, clear third eyelid that
  moves sideways across the eye to wipe it.
- Its mouth is lined with stiff, cone-shaped papillae pointing toward the throat, which help move thorny food down;
  its lips are thick and tough.
- The hump stores fat, not water: up to about 36 kg (80 lb). Keeping the fat in one place leaves the rest of the body
  lean, so it sheds heat more easily. When the camel lives off that fat, the hump shrinks and flops.
- A thirsty camel can drink about 100 litres in roughly ten minutes.
- Its red blood cells are oval: they keep flowing when the blood thickens with dehydration, and they can swell to
  about twice their size (up to ~240 %) as it rehydrates without bursting.
- A dehydrated camel lets its body temperature swing from about 34 °C at dawn to about 41 °C by late afternoon,
  instead of sweating to hold it steady; the stored heat leaves at night by itself. For a 500 kg camel that saves
  around 5 litres of water a day. This was measured by Knut and Bodil Schmidt-Nielsen and colleagues at Béni Abbès,
  in the Algerian Sahara, and published in 1957.

Sources are listed in `post.md`.
