#!/usr/bin/env python3
"""Build the hand-off kit for the browser agent that runs the channels' accounts.

  python3 agent-kit/build_kit.py kit              # channels.json, dist/agent-kit.zip and dist/agent-kit-videos.zip
  python3 agent-kit/build_kit.py post <folder>/<film> [--date YYYY-MM-DD]
                                                  # one day's post for the agent: <film>/out/post-<date>-<slug>.zip

Run from coded-3d-shorts/. Texts come from brand/tools/channels.py and each film's post.md; nothing here is typed
twice. dist/ is not committed.
"""
import datetime
import json
import os
import re
import shutil
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # coded-3d-shorts/
sys.path.insert(0, os.path.join(ROOT, "brand", "tools"))
from channels import C, check  # noqa: E402

DIST = os.path.join(HERE, "dist")
YT_DESC_MAX = 5000
SUBJECT = {"engineering": "engineering", "wildlife": "animals and nature", "history": "history"}


def die(msg):
    print("build_kit:", msg)
    sys.exit(1)


def unwrap(text):
    """Join hard-wrapped lines; keep a line break after . ! ? and before hashtags, and keep blank lines."""
    out = []
    for para in re.split(r"\n\s*\n", text.strip()):
        lines = [l.rstrip() for l in para.split("\n") if l.strip()]
        buf = ""
        for l in lines:
            if not buf:
                buf = l
            elif re.search(r"[.!?]$", buf) or l.lstrip().startswith("#") or l.lstrip().startswith("- "):
                buf += "\n" + l
            else:
                buf += " " + l.strip()
        out.append(buf)
    return "\n\n".join(out)


def plain(text):
    """Markdown to the plain text a caption box takes."""
    return text.replace("`", "").replace("*", "")


def sections(md):
    parts = re.split(r"^## +(.+)$", md, flags=re.M)
    return {parts[i].strip(): parts[i + 1].strip("\n") for i in range(1, len(parts), 2)}


def parse_post(film_dir):
    path = os.path.join(film_dir, "post.md")
    if not os.path.exists(path):
        die(f"no post.md in {film_dir}")
    md = open(path, encoding="utf-8").read()
    s = sections(md)
    need = ["YouTube Shorts", "TikTok", "Instagram Reels", "X", "Cover", "Pinned comment", "Facts and sources"]
    missing = [k for k in need if k not in s]
    if missing:
        die(f"{path}: missing sections {missing}")

    yt = s["YouTube Shorts"]
    m = re.search(r"^Title:\s*(.+)$", yt, re.M)
    if not m:
        die(f"{path}: no 'Title:' line")
    title = m.group(1).strip()
    d = re.search(r"^Description:\s*(.*)\Z", yt, re.M | re.S)
    if not d:
        die(f"{path}: no 'Description:'")
    desc = plain(unwrap(d.group(1)))

    facts = [plain(unwrap(f)) for f in re.split(r"\n(?=- )", s["Facts and sources"].strip())]
    facts = ["- " + re.sub(r"\s+", " ", f.lstrip("- ").strip()) for f in facts if f.strip()]
    # The hashtags stay last: YouTube shows the first three above the title.
    m = re.search(r"(?:\s*#\w+)+\s*\Z", desc)
    tags_line = m.group(0).strip() if m else ""
    body = desc[:m.start()].rstrip() if m else desc.rstrip()
    full = body + "\n\nSources:\n" + "\n".join(facts) + ("\n\n" + tags_line if tags_line else "")
    if len(full) > YT_DESC_MAX:
        full = body + ("\n\n" + tags_line if tags_line else "")
    for ch in "<>":
        full = full.replace(ch, "")

    cover = s["Cover"]
    fm = re.search(r"Frame at ([\d.]+) s", cover)
    pin = plain(unwrap(s["Pinned comment"]))
    x = plain(unwrap(s["X"]))
    if len(x) > 280:
        die(f"{path}: X text is {len(x)} characters (max 280)")
    ig = plain(unwrap(s["Instagram Reels"]))
    if len(re.findall(r"#\w+", ig)) > 5:
        die(f"{path}: Instagram caption has more than 5 hashtags (Instagram's cap)")
    if len(title) > 100:
        die(f"{path}: YouTube title is {len(title)} characters (max 100)")
    return {
        "headline": md.split("\n", 1)[0].lstrip("# ").strip(),
        "youtube": {"title": title, "description": full},
        "tiktok": {"caption": plain(unwrap(s["TikTok"]))},
        "instagram": {"caption": ig},
        "x": {"text": x},
        "cover": {"file": "cover.jpg", "frame_seconds": float(fm.group(1)) if fm else None,
                  "note": plain(unwrap(cover))},
        "pinned_comment": pin,
    }


def channel_json(c, first_post=None):
    a = f"assets/{c['slug']}"
    j = {
        "slug": c["slug"],
        "name": c["name"],
        "subject": SUBJECT[c["key"]],
        "tagline": c["tagline"],
        "post_slot_wib": c["post_slot_wib"],
        "assets": {
            "profile_picture": f"{a}/logo.png",
            "logo_vector": f"{a}/logo.svg",
            "youtube_banner": f"{a}/banner-youtube.png",
            "x_header": f"{a}/header-x.png",
        },
        "youtube": {
            "channel_name": c["yt_name"],
            "handles_in_order": c["handles"]["youtube"],
            "description": c["yt_desc"],
            "keywords": c["yt_keywords"],
            "category": c["yt_category"],
            "video_language": "English",
            "audience": "No, it's not made for kids",
            "altered_or_synthetic_content": "No",
        },
        "tiktok": {
            "name": c["tt_name"],
            "usernames_in_order": c["handles"]["tiktok"],
            "bio": c["tt_bio"],
            "ai_generated_content_label": True,
        },
        "instagram": {
            "name": c["ig_name"],
            "usernames_in_order": c["handles"]["instagram"],
            "bio": c["ig_bio"],
            "account_type": "Professional > Creator",
            "category": c["ig_category"],
            "ai_label": True,
        },
        "x": {
            "name": c["x_name"],
            "handles_in_order": c["handles"]["x"],
            "bio": c["x_bio"],
            "hashtags": c["hashtags_x"],
        },
    }
    if first_post:
        j["first_post"] = first_post
    return j


def add_tree(z, src, arc):
    for dirpath, _, files in os.walk(src):
        for f in sorted(files):
            p = os.path.join(dirpath, f)
            z.write(p, os.path.join(arc, os.path.relpath(p, src)))


def video_of(film_dir):
    name = os.path.basename(film_dir.rstrip("/"))
    v = os.path.join(film_dir, "out", f"{name}.mp4")
    return v if os.path.exists(v) else None


def build_kit():
    check()
    stage = os.path.join(DIST, "agent-kit")
    shutil.rmtree(stage, ignore_errors=True)
    os.makedirs(stage)
    chans, videos = [], []
    for c in C:
        film_dir = os.path.join(ROOT, c["folder"], c["pilot"])
        post = {"channel": c["slug"], "channel_name": c["name"], "film": c["pilot"],
                "post_slot_wib": c["post_slot_wib"], "video": "video.mp4", **parse_post(film_dir)}
        rel = f"first-posts/{c['slug']}/{c['pilot']}"
        dst = os.path.join(stage, rel)
        os.makedirs(dst)
        shutil.copy(os.path.join(film_dir, "cover.jpg"), dst)
        shutil.copy(os.path.join(film_dir, "post.md"), dst)
        json.dump(post, open(os.path.join(dst, "post.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        v = video_of(film_dir)
        if not v:
            die(f"render {c['folder']}/{c['pilot']} first: no out/{c['pilot']}.mp4")
        if os.path.getsize(v) > 100e6:
            die(f"{v} is over 100 MB: re-encode it (DAILY.md §5) before packing")
        videos.append((v, f"{rel}/video.mp4"))
        fp = {**post, "folder": rel, "video": f"{rel}/video.mp4", "post_md": f"{rel}/post.md",
              "post_json": f"{rel}/post.json"}
        fp["cover"] = dict(post["cover"], file=f"{rel}/cover.jpg")
        chans.append(channel_json(c, fp))
        adst = os.path.join(stage, "assets", c["slug"])
        os.makedirs(adst)
        for f in ("logo.png", "logo.svg", "banner-youtube.png", "header-x.png"):
            shutil.copy(os.path.join(ROOT, c["folder"], "brand", f), adst)
    shutil.copy(os.path.join(ROOT, "brand", "board.png"), os.path.join(stage, "assets", "board.png"))
    data = {
        "kit": "Load Bearing / Wild Inside / Before Engines: account setup and posting",
        "built": datetime.date.today().isoformat(),
        "timezone": "Asia/Jakarta (WIB, UTC+7)",
        "platforms_in_order": ["youtube", "tiktok", "instagram", "x"],
        "channels": chans,
    }
    js = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    open(os.path.join(HERE, "channels.json"), "w", encoding="utf-8").write(js)
    open(os.path.join(stage, "channels.json"), "w", encoding="utf-8").write(js)
    for f in ("START_HERE.md", "OWNER_CHECKLIST.md", "REPORT_TEMPLATE.md"):
        shutil.copy(os.path.join(HERE, f), stage)
    shutil.copy(os.path.join(ROOT, "BRAND.md"), os.path.join(stage, "BRAND.md"))

    kz = os.path.join(DIST, "agent-kit.zip")
    with zipfile.ZipFile(kz, "w", zipfile.ZIP_DEFLATED) as z:
        add_tree(z, stage, "agent-kit")
    vz = os.path.join(DIST, "agent-kit-videos.zip")
    with zipfile.ZipFile(vz, "w", zipfile.ZIP_STORED) as z:  # MP4s do not compress
        for src, arc in videos:
            z.write(src, f"agent-kit/{arc}")
    for p in (kz, vz):
        print(f"{os.path.relpath(p, ROOT)}  {os.path.getsize(p) / 1e6:.1f} MB")


def build_post(target, date):
    check()
    film_dir = os.path.join(ROOT, target.strip("/"))
    folder = target.strip("/").split("/")[0]
    c = next((c for c in C if c["folder"] == folder), None)
    if not c:
        die(f"unknown channel folder {folder!r}")
    post = parse_post(film_dir)
    v = video_of(film_dir)
    if not v:
        die(f"no rendered video in {film_dir}/out/")
    if os.path.getsize(v) > 100e6:
        die(f"{v} is over 100 MB: re-encode it (DAILY.md §5) first")
    film = os.path.basename(film_dir)
    post = {"date": date, "channel": c["slug"], "channel_name": c["name"], "film": film,
            "post_slot_wib": c["post_slot_wib"], "video": "video.mp4", **post}
    out = os.path.join(film_dir, "out", f"post-{date}-{c['slug']}.zip")
    arc = f"posts/{date}/{c['slug']}"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.write(v, f"{arc}/video.mp4", compress_type=zipfile.ZIP_STORED)
        z.write(os.path.join(film_dir, "cover.jpg"), f"{arc}/cover.jpg")
        z.write(os.path.join(film_dir, "post.md"), f"{arc}/post.md")
        z.writestr(f"{arc}/post.json", json.dumps(post, ensure_ascii=False, indent=2) + "\n")
    print(f"{os.path.relpath(out, ROOT)}  {os.path.getsize(out) / 1e6:.1f} MB")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["kit"]:
        build_kit()
    elif a[:1] == ["post"] and len(a) >= 2:
        date = a[a.index("--date") + 1] if "--date" in a else \
            (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).date().isoformat()
        build_post(a[1], date)
    else:
        print(__doc__)
        sys.exit(2)
