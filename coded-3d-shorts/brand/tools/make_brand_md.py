#!/usr/bin/env python3
"""Write BRAND.md from brand/tools/channels.py.  Usage: python3 brand/tools/make_brand_md.py BRAND.md"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from channels import C, n, check  # noqa: E402

check()


def block(s):
    return "```text\n" + s + "\n```"

out = []
w = out.append
w("# Brand kit: Load Bearing, Wild Inside, Before Engines")
w("")
w("Three international channels in English, one coded 3D short a day each, posted to **YouTube Shorts, TikTok, "
  "Instagram Reels and X**. This file is the brief: names, handles, profile texts ready to paste, logos, banners, "
  "covers and the upload routine. Each channel's film style lives in `<folder>/CHANNEL.md`; the shared engine in "
  "`STYLE.md`.")
w("")
w("## At a glance")
w("")
w("| | Load Bearing | Wild Inside | Before Engines |")
w("| --- | --- | --- | --- |")
w("| Handle (all four platforms) | @" + " | @".join(c["handle"] for c in C) + " |")
w("| Tagline | " + " | ".join(c["tagline"] for c in C) + " |")
w("| Subject | engineering | animals and nature | history |")
w("| Logo | gold I-beam under a load | paw, half X-ray | Roman arch, red keystone |")
w("| Colours | sky blue, gold, red, charcoal | sand, brown, dark teal, cyan | parchment, sepia, stone, red |")
w("| Type | Poppins | Poppins | Cinzel + Playfair Display |")
w("| Narrator | Andrew (US) | Ava (US) | Ryan (UK) |")
w("| Files | `engineering/brand/` | `wildlife/brand/` | `history/brand/` |")
w("")
w("## Names and handles")
w("")
w("Checked on 11 Dec 2026 (YouTube handle pages and X's username check):")
w("")
w("- The plain handles are taken: **@loadbearing** and **@wildinside** on both YouTube and X. YouTube also already has "
  "small channels with the same display names (\"Load Bearing\", \"Wild Inside\", and \"Before Engines\" three times, at "
  "@beforeengines3d, @BeforeEnginesHQ and @beforeenginestv). They are tiny (a handful of subscribers at most). "
  "YouTube allows the same display name; the handle is what must be unique, and the logo and the film style are what "
  "set the channels apart.")
w("- Free on **YouTube and X**: **@loadbearing3d**, **@wildinside3d**, **@beforeengines**. All three are 15 characters "
  "or fewer, letters and digits only, so the same handle works on all four platforms.")
w("- **TikTok and Instagram could not be checked from here.** Claim them first, at sign-up. If one is taken, use the "
  "same fallback everywhere: `loadbearing.3d` / `wildinside.3d` / `beforeengines.3d` on TikTok and Instagram, "
  "`loadbearing_3d` style on X (X allows no dots).")
w("- Other names checked and found in use: Load Path, Under the Fur, No Machines (banned word on X), Survival Specs. "
  "If you would rather rename a channel, the logo, banner and header rebuild with one command (below).")
w("")
w("## Platform limits used")
w("")
w("| | Name | Handle | Bio | Profile picture | Header / banner |")
w("| --- | --- | --- | --- | --- | --- |")
w("| YouTube | 50 | 3–30 | description 1,000 | 800×800, shown as a circle | 2560×1440, text inside the centre 1546×423 |")
w("| TikTok | 30 | 2–24 | 80 | 200×200 or more, circle | none |")
w("| Instagram | 30 | 30 | 150 | 320×320 or more, circle | none |")
w("| X | 50 | 4–15, no dots | 160 | 400×400, circle | 1500×500, the bottom-left sits under the profile picture |")
w("")
w("Every text below is within these limits (counted by script). Our `logo.png` is 800×800 and works on all four.")
w("")
for c in C:
    w(f"## {c['name']} (`{c['folder']}/`)")
    w("")
    w(f"**Tagline:** {c['tagline']}  ")
    w(f"**Promise:** {c['promise']}  ")
    w(f"**Format:** {c['format']}  ")
    w(f"**Look:** {c['look']}  ")
    w(f"**Type:** {c['fonts']}  ")
    w(f"**Narrator:** {c['voice']}  ")
    w(f"**Logo:** {c['mark']}")
    w("")
    w("### YouTube")
    w("")
    w(f"- Name: **{c['yt_name']}** · Handle: **@{c['handle']}** · Category: {c['yt_category']}")
    w(f"- Profile picture `{c['folder']}/brand/logo.png` · Banner `{c['folder']}/brand/banner-youtube.png`")
    w(f"- Description ({n(c['yt_desc'])}/1000):")
    w("")
    w(block(c["yt_desc"]))
    w("")
    w(f"- Channel keywords (Studio → Settings → Channel): {c['yt_keywords']}")
    w("- Audience: **No, it's not made for kids** (the films are written for teens and adults). "
      "Altered or synthetic content: **No** (cartoon animation; nothing is made to look like a real person or a real "
      "event).")
    w("")
    w("### TikTok")
    w("")
    w(f"- Name: **{c['tt_name']}** ({n(c['tt_name'])}/30) · Username: **{c['handle']}**")
    w(f"- Bio ({n(c['tt_bio'])}/80):")
    w("")
    w(block(c["tt_bio"]))
    w("")
    w(f"- Profile picture `{c['folder']}/brand/logo.png`.")
    w("")
    w("### Instagram")
    w("")
    w(f"- Name: **{c['ig_name']}** ({n(c['ig_name'])}/30) · Username: **{c['handle']}** · Professional account → "
      f"Creator, category {c['ig_category']}")
    w(f"- Bio ({n(c['ig_bio'])}/150):")
    w("")
    w(block(c["ig_bio"]))
    w("")
    w(f"- Profile picture `{c['folder']}/brand/logo.png`.")
    w("")
    w("### X")
    w("")
    w(f"- Name: **{c['x_name']}** · Handle: **@{c['handle']}**")
    w(f"- Bio ({n(c['x_bio'])}/160):")
    w("")
    w(block(c["x_bio"]))
    w("")
    w(f"- Profile picture `{c['folder']}/brand/logo.png` · Header `{c['folder']}/brand/header-x.png`")
    w(f"- Post hashtags: {c['hashtags_x']} (X reads best with one or two).")
    w("")
    w(f"### Cover")
    w("")
    w(f"Every film gets `cover.jpg` in this channel's style; the pilot: {c['cover_example']}.")
    w("")

w("## Covers and thumbnails")
w("")
w("One file per film, `<film>/cover.jpg`, 1080×1920, made by `brand/tools/cover.mjs` from a clean frame of the film "
  "(no captions, no tags):")
w("")
w("- **Badge** at the top (the logo and the channel name), then a **title of 1–3 short lines in capitals** with one "
  "highlighted word: Load Bearing white + gold, Wild Inside cream + teal, Before Engines ink + red on a limestone "
  "tablet (with an optional date kicker).")
w("- The badge and title sit between y 250 and 1000, inside the 3:4 crop that Instagram and TikTok show on the "
  "profile grid, and clear of the app buttons at the bottom right.")
w("- The title is the film's promise in 2–6 words, not the YouTube title word for word (\"Why towers are built to "
  "sway\", \"Why camels run hot\", \"A river, 50 km, no pumps\"). No question marks, no emoji, no arrows.")
w("- Pick a frame where the subject is big and the top third is calm (sky, wall, dark X-ray).")
w("")
w("Where each platform uses it:")
w("")
w("| Platform | Cover |")
w("| --- | --- |")
w("| Instagram Reels | Edit cover → add from camera roll → `cover.jpg`; check the grid preview |")
w("| TikTok | Edit cover → upload `cover.jpg` if the app offers it; otherwise pick the frame named in `post.md` |")
w("| YouTube Shorts | Upload `cover.jpg` as the thumbnail where the upload screen offers it; otherwise pick the frame "
  "named in `post.md` |")
w("| X | The video's first frame shows; nothing to set |")
w("")
w("Make one (from the film folder, after the render):")
w("")
w("```bash")
w('node tools/snap.js 41 --query "captions=0&tags=0" --out out/cover   # history films add &stamp=0')
w('node ../../brand/tools/cover.mjs --channel engineering --frame out/cover/0041.000.png \\')
w('  --title "Why towers|are built|to *sway*" --out cover.jpg --check out/cover-check.png')
w("```")
w("")
w("`|` breaks a line, `*word*` is the highlight, `--kicker` adds a small line above the title (Before Engines: the "
  "date). Look at `out/cover-check.png`: the cover, its 3:4 grid crop and a square crop side by side.")
w("")
w("## Upload routine (every day, per channel)")
w("")
w("The daily run sends `out/<film>.mp4`, `cover.jpg` and `out/post-<date>-<channel>.zip` (the video, the cover, "
  "`post.md` and `post.json` with every text ready to paste). A browser agent can do all of the steps below: hand it "
  "the zip and the brief in `agent-kit/START_HERE.md` (the setup kit is built by `agent-kit/build_kit.py`). By hand:")
w("")
w("1. **YouTube** (Shorts): upload the MP4; title and description from `post.md`, with the \"Facts and sources\" "
  "list added under the description as `Sources:` (the channel description promises the sources under every video; "
  "`post.json` has it ready); thumbnail as above; audience "
  "\"not made for kids\"; altered content \"No\".")
w("2. **TikTok**: upload; caption from `post.md`; cover as above. Our narrator is a synthetic (text-to-speech) "
  "voice: if TikTok asks about AI-generated content, say yes.")
w("3. **Instagram**: Reel; caption from `post.md`; cover from the camera roll; \"Also share to feed\" on.")
w("4. **X**: post the MP4 with the X text from `post.md` (films are about 110 s, under X's 2 min 20 s limit for "
  "accounts without Premium).")
w("5. Pin the comment from `post.md` on YouTube and TikTok.")
w("")
w("**When:** the films are ready by about 08:00 WIB. Post between **07:00 and 10:00 WIB**: that is evening in the "
  "US (19:00–22:00 New York, 16:00–19:00 Los Angeles). Stagger the three channels by 15–30 minutes. Keep the same "
  "slot every day for a few weeks before judging what works.")
w("")
w("## Files")
w("")
w("| File | Size | Use |")
w("| --- | --- | --- |")
w("| `<folder>/brand/logo.png` | 800×800 | profile picture on all four platforms |")
w("| `<folder>/brand/logo.svg` | vector | the master: print, merch, any size |")
w("| `<folder>/brand/banner-youtube.png` | 2560×1440 | YouTube banner |")
w("| `<folder>/brand/header-x.png` | 1500×500 | X header |")
w("| `<folder>/brand/stills/` | 540 px wide | clean frames used in the banners |")
w("| `<folder>/<film>/cover.jpg` | 1080×1920 | the film's cover / thumbnail |")
w("| `brand/fonts/` | woff2 | Poppins, Cinzel, Playfair Display (SIL Open Font License) |")
w("")
w("Every profile text, handle and fallback handle above lives in `brand/tools/channels.py`. After changing it, "
  "regenerate this file and the agent's `channels.json`:")
w("")
w("```bash")
w("python3 brand/tools/make_brand_md.py BRAND.md && python3 agent-kit/build_kit.py kit")
w("```")
w("")
w("Rebuild a channel's logo, banner and header after a change (texts in `brand/tools/build.mjs`, marks in "
  "`brand/tools/lib.mjs`):")
w("")
w("```bash")
w("node brand/tools/build.mjs engineering wildlife history")
w("```")
w("")
w("New stills for the banners: render them with `tools/snap.js` from a film (`captions=0&tags=0`), save 540 px wide "
  "JPGs into `<folder>/brand/stills/`, and rebuild.")
w("")
open(sys.argv[1], "w").write("\n".join(out))
for c in C:
    print(c["name"], {k: n(c[k]) for k in ["yt_desc", "tt_bio", "ig_name", "ig_bio", "x_bio"]})
