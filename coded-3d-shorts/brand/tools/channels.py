"""The three channels: every profile text, handle and setting, in one place.

Used by brand/tools/make_brand_md.py (writes BRAND.md) and agent-kit/build_kit.py (writes channels.json for the
browser agent). Edit texts here, then run both. `check()` fails if a text is over a platform's limit.
"""
import sys

LIMITS = {
    "yt_name": 50, "yt_desc": 1000, "tt_name": 30, "tt_bio": 80, "ig_name": 30, "ig_bio": 150,
    "x_name": 50, "x_bio": 160, "handle_x": 15, "handle_tt": 24,
}

C = [
    dict(
        key="engineering", name="Load Bearing", handle="loadbearing3d", folder="engineering",
        tagline="How giant things stay standing.",
        promise="How the biggest things people build survive the forces trying to bring them down.",
        format="Build-up: an empty plot fills, fix by fix (\"So you add…\"), then the twist (\"Rewind.\").",
        look="Bright pastels, sky blue `#a9d9f2`, gold `#f2c14e`, red `#e63946`, charcoal ink `#1d1e22`.",
        fonts="Poppins 900/800 (wordmark, titles, captions).",
        voice="en-US Andrew (calm, confident American).",
        mark="A gold steel I-beam with a red load arrow pressing on it, on sky blue.",
        yt_name="Load Bearing",
        yt_desc=(
            "Every giant structure is in a fight it can't see: wind, weight, water, heat and earthquakes.\n\n"
            "Load Bearing builds one of them per short, from an empty plot to the finished thing, and shows the force "
            "each part is there to beat. Then comes the twist: the fix your instinct says is right, and why engineers "
            "do the opposite.\n\n"
            "Skyscrapers, bridges, rockets, dams, tunnels and ships. Original 3D animation, real numbers, real places, "
            "and the sources for every fact under each video.\n\n"
            "A new short every day."
        ),
        yt_keywords="engineering, how it works, structural engineering, skyscraper, bridge, rocket, dam, physics, "
                    "science explained, 3D animation, engineering shorts",
        yt_category="Science & Technology",
        tt_name="Load Bearing",
        tt_bio="How giant things stay standing. A new 3D engineering short every day.",
        ig_name="Load Bearing | Engineering",
        ig_bio="How giant things stay standing 🏗️\nSkyscrapers, bridges, rockets, dams: built piece by piece in 3D.\nA new short every day.",
        ig_category="Education",
        x_name="Load Bearing",
        x_bio="How giant things stay standing. Skyscrapers, bridges, rockets and dams, built piece by piece in 3D "
              "animation. A new short every day.",
        hashtags_x="#engineering + 1 topic tag",
        cover_example="`Why towers|are built|to *sway*` on the 660-tonne damper ball (t = 41 s)",
        slug="load-bearing", pilot="skyscraper", post_slot_wib="07:00",
        # handles to try, in order, per platform (the first is the brand handle; X allows no dots, max 15)
        handles={'youtube': ['loadbearing3d', 'loadbearing.3d', 'theloadbearing3d'], 'tiktok': ['loadbearing3d', 'loadbearing.3d', 'loadbearing_3d'], 'instagram': ['loadbearing3d', 'loadbearing.3d', 'loadbearing_3d'], 'x': ['loadbearing3d', 'loadbearing_3d', 'loadbearing3dhq']},
    ),
    dict(
        key="wildlife", name="Wild Inside", handle="wildinside3d", folder="wildlife",
        tagline="X-ray nature's toughest survivors.",
        promise="How living things survive a world that is trying to kill them, shown from the inside.",
        format="X-ray: the world attacks, \"Look inside.\", the skin turns see-through and the adaptation lights up; "
               "the twist is the scan-back (\"Look again.\").",
        look="Warm desert and field-guide colours, brown ink `#3a2a1f`, dark teal X-ray `#14333a` with cyan `#5ce1e6` "
             "and heat orange `#ff8a3d`.",
        fonts="Poppins 900/800 in cream `#fff6e5` and teal, brown outline.",
        voice="en-US Ava (warm, curious American).",
        mark="A paw print split by the scan line: warm skin on the left, X-ray with glowing bones on the right.",
        yt_name="Wild Inside",
        yt_desc=(
            "Some living things survive where they should die: fifty-degree deserts, Antarctic winters, forest fires, "
            "a hundred metres up a tree.\n\n"
            "Wild Inside drops one of them into its world, lets the world attack, and then looks inside: the skin turns "
            "see-through and the adaptation that saves it lights up. Then comes the reading that looks wrong, and why "
            "it is the cleverest trick of all.\n\n"
            "Original 3D animation, real biology, and the sources for every fact under each video.\n\n"
            "A new short every day."
        ),
        yt_keywords="animals, wildlife, nature, biology, animal facts, how animals survive, adaptation, x-ray, "
                    "science explained, 3D animation, animal shorts",
        yt_category="Education",
        tt_name="Wild Inside",
        tt_bio="X-ray nature's toughest survivors. A new 3D short every day.",
        ig_name="Wild Inside | Animal X-rays",
        ig_bio="X-ray nature's toughest survivors 🐪\nDeserts, ice, fire: we look inside to see how they make it.\nA new 3D short every day.",
        ig_category="Education",
        x_name="Wild Inside",
        x_bio="X-ray nature's toughest survivors. Deserts, ice, fire: we look inside each one to find the trick that "
              "keeps it alive. A new 3D short every day.",
        hashtags_x="#animals + 1 topic tag",
        cover_example="`Why camels|*run hot*` on the X-rayed camel with its orange heat core (t = 92 s)",
        slug="wild-inside", pilot="camel", post_slot_wib="07:30",
        # handles to try, in order, per platform (the first is the brand handle; X allows no dots, max 15)
        handles={'youtube': ['wildinside3d', 'wildinside.3d', 'thewildinside3d'], 'tiktok': ['wildinside3d', 'wildinside.3d', 'wildinside_3d'], 'instagram': ['wildinside3d', 'wildinside.3d', 'wildinside_3d'], 'x': ['wildinside3d', 'wildinside_3d', 'wildinside3dhq']},
    ),
    dict(
        key="history", name="Before Engines", handle="beforeengines", folder="history",
        tagline="How people did impossible things without machines.",
        promise="How people did impossible things without machines: you stand in their sandals and build it by hand.",
        format="POV + clock: \"You're a Roman engineer…\", a carved date tablet that advances, built by hand on "
               "screen; the twist sits between two ink wipes (\"Your first instinct…\").",
        look="Parchment `#efe3c8`, sepia ink `#4b3526`, limestone, terracotta, plaque red `#a33b24`, still "
             "blue-green water `#5f9ea0`, paper grain.",
        fonts="Cinzel 900/800 (wordmark, plaques, titles), Playfair Display 900 and 700 italic (captions, tagline).",
        voice="en-GB Ryan (calm British narrator).",
        mark="A Roman aqueduct arch with a red keystone and water running on top, on parchment.",
        yt_name="Before Engines",
        yt_desc=(
            "Before engines, people still carried rivers across valleys, raised stones heavier than trucks and crossed "
            "oceans without a map.\n\n"
            "Before Engines puts you in their place: you get the job and only what they had (wood, rope, stone, water "
            "and muscle). Watch it built by hand, step by step, and then the twist: the modern fix that would have "
            "failed, and what they did instead.\n\n"
            "Original 3D animation, real places and dates, and the sources for every fact under each video.\n\n"
            "A new short every day."
        ),
        yt_keywords="history, ancient history, ancient engineering, romans, egypt, archaeology, how they built it, "
                    "history explained, 3D animation, history shorts",
        yt_category="Education",
        tt_name="Before Engines",
        tt_bio="Impossible builds, no machines. Step into history, one 3D short a day.",
        ig_name="Before Engines | History",
        ig_bio="How people did impossible things without machines 🏛️\nRomans, Egyptians, Incas, sailors: step into their sandals.\nA new 3D short every day.",
        ig_category="Education",
        x_name="Before Engines",
        x_bio="How people did impossible things without machines. Step into the sandals of Roman engineers, Egyptian "
              "builders and Inca bridge-makers. A new 3D short daily.",
        hashtags_x="#history + 1 topic tag",
        cover_example="`A river, 50 km|*no pumps*` with the kicker `c. AD 50` on the Pont du Gard (t = 101 s, `stamp=0`)",
        slug="before-engines", pilot="aqueduct", post_slot_wib="08:00",
        # handles to try, in order, per platform (the first is the brand handle; X allows no dots, max 15)
        handles={'youtube': ['beforeengines', 'before.engines', 'beforeengines.3d'], 'tiktok': ['beforeengines', 'beforeengines.3d', 'before.engines'], 'instagram': ['beforeengines', 'beforeengines.3d', 'before.engines'], 'x': ['beforeengines', 'before_engines', 'beforeengines3d']},
    ),
]


def n(s):  # characters as the platforms count them (code points; emoji count 1-2, we leave headroom on bios)
    return len(s)


def check():
    errors = []
    for c in C:
        for k in ["yt_name", "yt_desc", "tt_name", "tt_bio", "ig_name", "ig_bio", "x_name", "x_bio"]:
            if n(c[k]) > LIMITS[k] - (2 if "bio" in k else 0):
                errors.append(f"{c['name']} {k}: {n(c[k])} > {LIMITS[k]}")
        if len(c["handle"]) > LIMITS["handle_x"]:
            errors.append(f"{c['name']} handle too long for X")
        for h in c["handles"]["x"]:
            if len(h) > LIMITS["handle_x"] or "." in h:
                errors.append(f"{c['name']} X handle {h} breaks X's rules")
        for plat in ("tiktok", "instagram", "youtube"):
            for h in c["handles"][plat]:
                if len(h) > LIMITS["handle_tt"] or h.endswith(".") or ".." in h:
                    errors.append(f"{c['name']} {plat} handle {h} looks invalid")
    if errors:
        print("\n".join(errors))
        sys.exit(1)
