"""Daily Go Now TikTok from today's fares. Run: py -3 make_video.py  -> videos/gonow-DATE.mp4 (with its own generated beat)."""
import json, math, random, struct, subprocess, wave, datetime as dt
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
feed = json.loads((ROOT / "web/data.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
W, H, FPS = 1080, 1920, 30
F = lambda name, size: ImageFont.truetype(f"C:/Windows/Fonts/{name}", size)
WHITE, SOFT, GOLD, ORANGE, NAVY = (255, 255, 255), (190, 200, 222), (255, 200, 74), (255, 127, 54), (11, 27, 58)
SKY = {"Americas": (106, 63, 160), "Asia": (194, 69, 107), "Middle East": (201, 112, 44), "Africa": (181, 83, 43), "Europe": (27, 77, 143), "Oceania": (15, 139, 141)}

# famous long-haul places first: they stop the scroll better than the absolute cheapest
# a different set of four each day
POOL = ["NYC", "DXB", "BKK", "LAX", "HKG", "MIA", "TYO", "DPS", "YTO", "CUN", "CPT", "SIN"]
start = (dt.date.today().toordinal() * 4) % len(POOL)
WANT = POOL[start:] + POOL[:start]
london = {d["to"]: d for d in feed["deals"] if d["from"] == "LON"}
fares = [london[c] for c in WANT if c in london][:4]
day = lambda s: dt.date.fromisoformat(s).strftime("%#d %b")
ease = lambda t: 1 - (1 - min(max(t, 0), 1)) ** 3


def sky(colour):
    small = Image.new("RGB", (54, 96), NAVY)
    px = small.load()
    for y in range(96):
        for x in range(54):
            k = max(0, 1 - math.hypot((x - 42) / 46, (y - 26) / 52)) ** 1.3
            px[x, y] = tuple(int(n + (c - n) * k) for n, c in zip(NAVY, colour))
    return small.resize((W, H), Image.BICUBIC)


def text(d, y, s, font, fill, x=90):
    while d.textlength(s, font=font) > W - x - 90:
        font = font.font_variant(size=font.size - 4)
    d.text((x, y), s, font=font, fill=fill, anchor="ls")


def arc(d, t):
    p0, p1, p2 = (110, 760), (500, 250), (950, 470)
    at = lambda u: tuple((1 - u) ** 2 * a + 2 * (1 - u) * u * b + u * u * c for a, b, c in zip(p0, p1, p2))
    for i in range(int(46 * t)):
        x, y = at(i / 46)
        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=(150, 162, 195))
    d.ellipse((p0[0] - 16, p0[1] - 16, p0[0] + 16, p0[1] + 16), fill=WHITE)
    (x, y), (bx, by) = at(t), at(max(t - .03, 0))
    a = math.atan2(y - by, x - bx) if t > .03 else -0.9
    rot = lambda px, py: (x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a))
    d.polygon([rot(34, 0), rot(-26, -26), rot(-12, 0), rot(-26, 26)], fill=ORANGE)


def fare_frame(bg, f, t):
    im = bg.copy()
    d = ImageDraw.Draw(im)
    arc(d, ease(t / .45))
    text(d, 815, "LON", F("seguisb.ttf", 38), SOFT)
    text(d, 540, f["to"], F("seguisb.ttf", 38), SOFT, x=900)
    text(d, 940, "LONDON TO", F("seguisb.ttf", 44), SOFT)
    slide = int(700 * (1 - ease(t / .22)))
    text(d, 1095, f["city"].upper(), F("ariblk.ttf", 150), WHITE, x=90 + slide)
    # price slams in: starts big, overshoots down, settles
    size = int(250 + 170 * max(0, 1 - ease((t - .15) / .2))) if t >= .15 else 0
    if size:
        text(d, 1345, f"\u00a3{f['price']}", F("ariblk.ttf", size), GOLD)
    if t >= .35:
        text(d, 1420, "RETURN  \u00b7  " + f"{day(f['out'])} \u2013 {day(f['back'])}", F("ariblk.ttf", 44), WHITE)
        text(d, 1495, ("Direct. " if f["stops"] == 0 else "With stops. ") + "Fare seen recently, price can change.", F("segoeui.ttf", 34), SOFT)
    return im


def hook_frame(bg, f, t):
    im = bg.copy()
    d = ImageDraw.Draw(im)
    pop = 1 + .25 * (1 - ease(t / .25))
    for y, s_, size, fill in [(620, f["city"].upper() + "?!", 190, WHITE), (990, f"\u00a3{f['price']}", 360, GOLD), (1130, "RETURN FROM LONDON", 70, WHITE)]:
        font = F("ariblk.ttf", int(size * pop))
        while d.textlength(s_, font=font) > W - 120:
            font = font.font_variant(size=font.size - 4)
        d.text((W / 2, y), s_, font=font, fill=fill, anchor="ms")
    if t > .7:
        d.rounded_rectangle((190, 1260, 890, 1390), 65, fill=ORANGE)
        d.text((W / 2, 1325), "you'd go, right?", font=F("ariblk.ttf", 54), fill=NAVY, anchor="mm")
    return im


def end_frame(bg, t):
    im = bg.copy()
    d = ImageDraw.Draw(im)
    icon = Image.open(ROOT / "brand/gonow-icon.png").convert("RGB").resize((360, 360), Image.LANCZOS)
    mask = Image.new("L", (1440, 1440), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 1439, 1439), fill=255)
    im.paste(icon, (360, int(560 + 40 * (1 - ease(t / .5)))), mask.resize((360, 360), Image.LANCZOS))
    for y, s, font, fill in [(1080, "GO NOW", F("ariblk.ttf", 120), WHITE), (1180, "New fares every day", F("seguisb.ttf", 54), GOLD),
                             (1320, "gonowflights.github.io", F("seguisb.ttf", 48), WHITE)]:
        d.text((W / 2, y), s, font=font, fill=fill, anchor="ms")
    return im


# --- soundtrack made here, so there is no licence to worry about: 128 bpm kick, clap, hat, bass
BEAT = 60 / 128
def soundtrack(path, seconds, cuts):
    rate = 44100
    buf = [0.0] * int(seconds * rate)
    rnd = random.Random(7)
    def add(at, dur, fn):
        start = int(at * rate)
        for i in range(int(dur * rate)):
            if start + i < len(buf):
                buf[start + i] += fn(i / rate)
    for n in range(int(seconds / BEAT)):
        t0 = n * BEAT
        add(t0, .22, lambda t: .8 * math.sin(2 * math.pi * (45 * t + 6 * (1 - math.exp(-30 * t)))) * math.exp(-14 * t))
        add(t0 + BEAT / 2, .05, lambda t: .14 * rnd.uniform(-1, 1) * math.exp(-80 * t))
        if n % 2:
            add(t0, .14, lambda t: .28 * rnd.uniform(-1, 1) * math.exp(-28 * t))
        note = [55, 55, 65.4, 49][(n // 4) % 4]
        add(t0 + BEAT / 2, BEAT / 2, lambda t: .28 * math.sin(2 * math.pi * note * t) * min(1, t * 80) * math.exp(-5 * t))
    for c in cuts:  # whoosh into each cut
        add(max(0, c - .25), .25, lambda t: .3 * rnd.uniform(-1, 1) * (t / .25) ** 3)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 30000)) for v in buf))


def punch(im, t):
    """zoom hit, shake and flash on every cut; slow push-in the rest of the time"""
    hit = max(0, 1 - t / .2)
    z = 1.012 + .10 * hit ** 2 + .012 * t
    w, h = W / z, H / z
    dx, dy = math.sin(t * 90) * 14 * hit, math.cos(t * 70) * 10 * hit
    x = min(max((W - w) / 2 + dx, 0), W - w)
    y = min(max((H - h) / 2 + dy, 0), H - h)
    im = im.resize((W, H), Image.BILINEAR, box=(x, y, x + w, y + h))
    return Image.blend(im, Image.new("RGB", (W, H), WHITE), .7 * (1 - t / .08)) if t < .08 else im


out = ROOT / "videos" / f"gonow-{dt.date.today()}-v2.mp4"
out.parent.mkdir(exist_ok=True)
backs = [sky(SKY[f["region"]]) for f in fares]
teaser = min(fares, key=lambda f: f["price"])
scenes = [(4, lambda t: hook_frame(sky(SKY[teaser["region"]]) if False else teaser_bg, teaser, t))]
teaser_bg = sky(SKY[teaser["region"]])
scenes += [(3, lambda t, f=f, b=b: fare_frame(b, f, t)) for f, b in zip(fares, backs)]
end_bg = sky(SKY["Europe"])
scenes += [(5, lambda t: end_frame(end_bg, t))]
# cuts land exactly on the beat
marks = [0]
for beats, _ in scenes:
    marks.append(marks[-1] + beats * BEAT)
audio = out.with_suffix(".wav")
soundtrack(audio, marks[-1], marks[1:-1])
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                        "-i", "-", "-i", str(audio), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-b:a", "160k",
                        "-shortest", str(out)], stdin=subprocess.PIPE)
for k, (_, draw) in enumerate(scenes):
    for i in range(round(marks[k] * FPS), round(marks[k + 1] * FPS)):
        t = max(0, i / FPS - marks[k])
        enc.stdin.write(punch(draw(t), t).tobytes())
enc.stdin.close()
enc.wait()
audio.unlink()
sheet = Image.new("RGB", (1080, 640))
for n, k in enumerate([0, 1, len(scenes) - 1]):
    sheet.paste(scenes[k][1](1.2).resize((360, 640)), (n * 360, 0))
sheet.save(out.with_suffix(".png"))
print(out, out.stat().st_size, round(marks[-1], 1), "s")
