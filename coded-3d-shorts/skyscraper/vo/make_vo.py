"""Voice and word times.

Generates every sentence of vo/script.json on its own with edge-tts, keeps the time of every word, trims the
silence around each clip and joins them: 0.17 s between sentences, 0.36 s between beats.

Writes audio/vo.wav (48 kHz mono) and data/vo.js (window.VO: every sentence's start, end and word times).

    python3 vo/make_vo.py              # uses the rate stored in vo/rate.txt (or +20%)
    python3 vo/make_vo.py --rate +30%  # try another speaking rate
    python3 vo/make_vo.py --fit        # search the rate until the film lands at 105 to 110 s

Each sentence is cached in vo/cache by its text, voice and rate. A refused request is retried with a pause.
"""
import asyncio, hashlib, json, os, re, ssl, subprocess, sys, time
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
GAP_SENTENCE = 0.17
GAP_BEAT = 0.36
LEAD_IN = 0.30      # the empty first frame before the first word
TAIL = 1.40         # after the last word: the closing puff and the empty set
TARGET = (105.0, 110.0)

import edge_tts, edge_tts.communicate as _cm
# The network here re-signs TLS; trust its bundle when it exists (no effect elsewhere).
if os.path.exists("/root/.ccr/ca-bundle.crt"):
    _cm.SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")


def load_script():
    with open(os.path.join(ROOT, "vo", "script.json")) as f:
        return json.load(f)


async def synth(text, voice, rate):
    c = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    audio, words = bytearray(), []
    async for ch in c.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
    return bytes(audio), words


def cached_sentence(text, voice, rate):
    key = hashlib.sha1(f"{voice}|{rate}|{text}".encode()).hexdigest()[:16]
    cdir = os.path.join(ROOT, "vo", "cache")
    os.makedirs(cdir, exist_ok=True)
    mp3, js = os.path.join(cdir, key + ".mp3"), os.path.join(cdir, key + ".json")
    if os.path.exists(mp3) and os.path.exists(js):
        with open(js) as f:
            return mp3, json.load(f)
    for attempt in range(6):
        try:
            audio, words = asyncio.run(synth(text, voice, rate))
            if not audio or not words:
                raise RuntimeError("empty reply")
            with open(mp3, "wb") as f:
                f.write(audio)
            with open(js, "w") as f:
                json.dump(words, f)
            time.sleep(0.4)
            return mp3, words
        except Exception as e:  # the free service drops connections when asked too fast
            wait = 2 + attempt * 3
            print(f"  retry {attempt + 1} in {wait}s ({type(e).__name__}: {e})", file=sys.stderr)
            time.sleep(wait)
    raise SystemExit(f"could not voice: {text}")


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(x, thresh=0.008, pad=0.035):
    loud = np.where(np.abs(x) > thresh)[0]
    if len(loud) == 0:
        return x, 0.0
    a = max(0, loud[0] - int(pad * SR))
    b = min(len(x), loud[-1] + int(pad * SR))
    return x[a:b], a / SR


def build(rate, quiet=False):
    sc = load_script()
    voice = sc["voice"]
    pieces, sentences = [], []
    t = LEAD_IN
    pieces.append(np.zeros(int(LEAD_IN * SR), np.float32))
    n = 0
    for bi, beat in enumerate(sc["beats"]):
        for si, text in enumerate(beat["sentences"]):
            n += 1
            if not quiet:
                print(f"  {n:2d} {text}")
            mp3, words = cached_sentence(text, voice, rate)
            x, cut = trim(decode(mp3))
            dur = len(x) / SR
            ws = []
            for w in words:
                s = max(0.0, w["s"] - cut)
                e = min(dur, s + w["d"])
                ws.append({"w": w["w"], "s": round(t + s, 3), "e": round(t + e, 3)})
            sentences.append({"n": n, "beat": beat["name"], "text": text, "start": round(t, 3),
                              "end": round(t + dur, 3), "words": ws})
            pieces.append(x)
            t += dur
            last_in_beat = si == len(beat["sentences"]) - 1
            last = last_in_beat and bi == len(sc["beats"]) - 1
            gap = TAIL if last else (GAP_BEAT if last_in_beat else GAP_SENTENCE)
            pieces.append(np.zeros(int(gap * SR), np.float32))
            t += int(gap * SR) / SR
    audio = np.concatenate(pieces)
    return audio, sentences, len(audio) / SR


def write(audio, sentences, total, rate):
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    os.path.join(ROOT, "audio", "vo.wav")], input=pcm, check=True)
    data = {"rate": rate, "total": round(total, 3), "fps": 30, "sentences": sentences}
    with open(os.path.join(ROOT, "data", "vo.js"), "w") as f:
        f.write("// Written by vo/make_vo.py. Do not edit by hand.\nwindow.VO = ")
        json.dump(data, f, indent=1)
        f.write(";\n")
    with open(os.path.join(ROOT, "vo", "rate.txt"), "w") as f:
        f.write(rate + "\n")
    words = sum(len(s["words"]) for s in sentences)
    speech = sum(s["end"] - s["start"] for s in sentences)
    print(f"total {total:.2f} s, {len(sentences)} sentences, {words} words, "
          f"{words / speech:.2f} words per second of speech, rate {rate}")


def main():
    args = sys.argv[1:]
    rate_file = os.path.join(ROOT, "vo", "rate.txt")
    rate = open(rate_file).read().strip() if os.path.exists(rate_file) else "+20%"
    if "--rate" in args:
        rate = args[args.index("--rate") + 1]
    if "--fit" in args:
        for _ in range(5):
            audio, sentences, total = build(rate, quiet=True)
            print(f"rate {rate}: {total:.2f} s")
            if TARGET[0] <= total <= TARGET[1]:
                break
            pct = int(re.match(r"([+-]?\d+)%", rate).group(1))
            fixed = LEAD_IN + TAIL + 0.17 * len(sentences) + 0.2 * 9  # the part that does not scale with rate
            speech_now = total - fixed
            speech_want = (sum(TARGET) / 2) - fixed
            new = round((1 + pct / 100) * speech_now / speech_want * 100 - 100)
            rate = f"{new:+d}%"
        write(audio, sentences, total, rate)
        return
    audio, sentences, total = build(rate)
    write(audio, sentences, total, rate)


if __name__ == "__main__":
    main()
