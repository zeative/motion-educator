# The daily film

One coded 3D Short a day, ready to upload: the film, a cover and the captions. The person uploads by hand, so the run
ends with files in their hands, not posts. The look is locked: `STYLE.md` is the law, `skyscraper/` is the reference.

The run is unattended (it starts at night). Do not ask questions: decide, and say what you decided at the end.

## 0. Before anything

- Repository `zeative/motion-educator`, branch `claude/adoring-faraday-npyaw6` (the series branch: every film and
  the `TOPICS.md` log live there). Fetch it and work on it; push to it at the end.
- If `TOPICS.md` already has a finished row dated today (Asia/Jakarta), stop: today's film exists. Say so.
- Tools: `python3 -c "import edge_tts" || pip install edge-tts`; `ffmpeg -version`; `node -v` (≥ 20).
  Chromium is at `/opt/pw-browsers/chromium` (the tools already point there).
- Do not use the motion-educator skill or its templates for these films. Its engine is not this one.

## 1. Pick the topic

Read `STYLE.md` (all of it) and `TOPICS.md`. Take the first open backlog topic whose category differs from the last
finished film's. Before writing a word, check every fact in it with web searches: each number in the script needs a
source. If the twist is false or shaky, reshape it or take the next topic, and leave a note in `TOPICS.md`.

## 2. Make the film

Follow `STYLE.md` §8 exactly (copy the engine from `skyscraper/`, `npm install`, then script → voice → cues → set →
timeline → names). Keep `src/core.js`, `src/fx.js` and `src/main.js` as they are unless a film truly needs a change;
the look comes from them.

Script: the structure in `STYLE.md` §2, 360–375 words, the film 105–110 s (`python3 vo/make_vo.py --fit`).

## 3. Check it (do not skip)

Run every check in `STYLE.md` §9 and **look at the images yourself** (read the PNGs): the mid-shot contact sheet,
every fast action at 0.15 s, the first and last frame (`max diff 0`). Fix and check again until a viewer would see
nothing wrong. Each named item must be visible when the voice names it.

## 4. Render and verify

```bash
node make-audio.js
node render.js            # about 18 min with 4 workers; run it in the background and wait for it
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,nb_frames out/<slug>.mp4
```

Pull three frames from the MP4 (start, middle, twist) with ffmpeg and look at them.
If the render fails, fix the cause and resume (finished chunks are kept).

## 5. Deliverables

- `<slug>/post.md`: the format in `STYLE.md` §10, captions in English plus the Indonesian alternative, every
  number in "Facts and sources" with its source.
- `<slug>/cover.jpg`: 1080×1920, captions and tags off, the most striking frame (the command in `STYLE.md` §10).
- `<slug>/README.md`: like `skyscraper/README.md`.
- `TOPICS.md`: tick the topic in the backlog and add the row to Finished (number, date in Asia/Jakarta, folder,
  title, category).
- Prune `vo/cache` to the files the final script uses:

```bash
python3 - <<'EOF'
import json, hashlib, os
sc = json.load(open("vo/script.json")); rate = open("vo/rate.txt").read().strip()
keep = {hashlib.sha1(f"{sc['voice']}|{rate}|{t}".encode()).hexdigest()[:16]
        for b in sc["beats"] for t in b["sentences"]}
for f in os.listdir("vo/cache"):
    if f.split(".")[0] not in keep: os.remove(os.path.join("vo/cache", f))
EOF
```

## 6. Commit, push, hand over

- Commit the film folder (never `out/` or `node_modules/`) and `TOPICS.md`, message `Add coded 3D short <n>: <title>`.
  Push to `claude/adoring-faraday-npyaw6` (retry on network errors).
- Send the person `out/<slug>.mp4`, `cover.jpg` and `post.md` (SendUserFile, status proactive).
- End with a short message in Indonesian: the title, why this topic, the length, the TikTok caption and the
  Indonesian caption ready to paste, and anything they should know (a fact that was reshaped, a topic skipped).

If something blocks the film (a render that will not finish, facts that do not hold), say exactly what and stop.
Never send a broken film.
