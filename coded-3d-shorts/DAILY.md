# The daily film

One coded 3D Short a day **per channel**, ready to upload: the film, a cover and the captions. Each scheduled run
makes one film for one channel, named in its prompt by folder (`engineering`, `wildlife` or `history`; see
`CHANNELS.md`). The owner uploads by hand, so the run ends with files in their hands, not posts.

The look is locked: the channel's `CHANNEL.md` first, then `STYLE.md`, then the channel's reference film.

The run is unattended (it starts at night). Do not ask questions: decide, and say what you decided at the end.

## 0. Before anything

- Repository `zeative/motion-educator`, branch `claude/adoring-faraday-npyaw6` (the series branch: every channel,
  film and log live there). Fetch it and work on it; push to it at the end.
- If the channel's `TOPICS.md` already has a finished row dated today (Asia/Jakarta), stop: today's film exists.
- Tools: `python3 -c "import edge_tts" || pip install edge-tts`; `ffmpeg -version`; `node -v` (≥ 20).
  Chromium is at `/opt/pw-browsers/chromium` (the tools already point there).
- Do not use the motion-educator skill or its templates for these films. Its engine is not this one.
- Work only in your channel's folder. Other channels' runs may push to the same branch the same night.

## 1. Pick the topic

Read `CHANNELS.md`, your channel's `CHANNEL.md` (all of it), `STYLE.md` (all of it) and your channel's `TOPICS.md`.
Take the first open backlog topic (respect the variety rule at the top of `TOPICS.md`). Before writing a word, check
every fact with web searches: each number in the script needs a source. If the twist is false or shaky, reshape it
or take the next topic, and leave a note in `TOPICS.md`.

## 2. Make the film

Follow `STYLE.md` §8 with the channel's reference film as `REF` (copy the engine, `npm install`, then script →
voice → cues → set → timeline → names). Keep `src/core.js`, `src/fx.js` and `src/main.js` as the reference has them
unless a film truly needs a change; the channel's look comes from them.

Script: the channel's format from `CHANNEL.md` on the skeleton in `STYLE.md` §2, 360–375 words, the film 105–110 s
(`python3 vo/make_vo.py --fit`), the channel's voice.

## 3. Check it (do not skip)

Run every check in `STYLE.md` §9 and **look at the images yourself** (read the PNGs): the mid-shot contact sheet,
every fast action at 0.15 s, the first and last frame (`max diff 0`). Fix and check again until a viewer would see
nothing wrong. Each named item must be visible when the voice names it. Compare a few frames with the reference
film's: same channel, same feel.

## 4. Render and verify

```bash
node make-audio.js
node render.js            # about 18 min with 4 workers; run it in the background and wait for it
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,nb_frames out/<slug>.mp4
```

Pull three frames from the MP4 (start, middle, twist) with ffmpeg and look at them.
If the render fails, fix the cause and resume (finished chunks are kept).

## 5. Deliverables

- `<slug>/post.md`: the format in `STYLE.md` §10 with the channel's hashtag sets, captions in English only (the
  channels are international: YouTube, TikTok, Instagram, X), every number in "Facts and sources" with its source.
- `<slug>/cover.jpg`: the channel-style cover made with `brand/tools/cover.mjs` (the commands in `STYLE.md` §10,
  the rules in `BRAND.md`): a clean frame where the subject is big and the top third is calm, and a 2–6 word title.
- If `out/<slug>.mp4` is over 100 MB (paper grain costs bitrate), re-encode it for phone uploads:
  `ffmpeg -i out/<slug>.mp4 -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -c:a copy -movflags +faststart out/<slug>_s.mp4`,
  check a frame, then replace the original with it.
- `<slug>/README.md`: like the reference film's.
- The channel's `TOPICS.md`: tick the topic in the backlog and add the row to Finished (number, date in
  Asia/Jakarta, folder, title).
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

- Commit the film folder (never `out/` or `node_modules/`) and the channel's `TOPICS.md`, message
  `<Channel name> <n>: <title>`. Push to `claude/adoring-faraday-npyaw6`. If the push is rejected because another
  channel pushed first: `git fetch origin claude/adoring-faraday-npyaw6 && git merge --no-edit FETCH_HEAD`, then push
  again (retry network errors with a pause).
- Pack the day's post for the owner's browser agent (from `coded-3d-shorts/`):
  `python3 agent-kit/build_kit.py post <folder>/<slug>`. It writes `<slug>/out/post-<date>-<channel>.zip` (video,
  cover, `post.md`, and `post.json` with every text ready to paste) and fails loudly if `post.md` is missing a
  section or the X text is over 280 characters: fix `post.md` and run it again.
- Send the owner `out/<slug>.mp4`, `cover.jpg` and that zip (SendUserFile, status proactive). The MP4 and cover are
  for review; the zip goes to the agent as it is.
- End with a short message in Indonesian: the channel, the title, why this topic, the length, the TikTok caption and
  the X post ready to paste, and anything they should know (a fact that was reshaped, a topic skipped).

If something blocks the film (a render that will not finish, facts that do not hold), say exactly what and stop.
Never send a broken film.
