"""One-off "how it works" video to pin. One plane carries you through the steps over real places. Run: py -3 make_pin.py"""
from pathlib import Path
src = (Path(__file__).parent / "make_video.py").read_text(encoding="utf-8")
exec(src.split("out = ROOT /")[0])  # colours, fonts, soundtrack, punch; no daily render

def photo(code):
    im = Image.open(ROOT / f"web/assets/photos/{code}.jpg").convert("RGB")
    k = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))

PICS = {c: photo(c) for c in ["DXB", "NYC", "ROM", "DPS", "PAR"]}
shade = Image.new("L", (1, H))
shade.putdata([int(255 * (.35 + .55 * max(0, (y / H - .35) / .45) if y > H * .35 else .35 + .3 * (1 - y / (H * .35)))) if y < H * .8 else 230 for y in range(H)])
shade = shade.resize((W, H))
dark = Image.new("RGB", (W, H), NAVY)
back = lambda t: 1 + 2.7 * (min(max(t, 0), 1) - 1) ** 3 + 1.7 * (min(max(t, 0), 1) - 1) ** 2  # overshoot, then settle

def backdrop(code, t):
    z = 1.04 + .07 * t / 2
    w, h = W / z, H / z
    im = PICS[code].resize((W, H), Image.BILINEAR, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2))
    return Image.composite(dark, im, shade)

def words(d, y, s, size, fill, t, delay=0):
    k = back((t - delay) / .25)
    if t < delay: return
    font = F("ariblk.ttf", max(20, int(size * (.6 + .4 * k))))
    while d.textlength(s, font=font) > W - 100: font = font.font_variant(size=font.size - 4)
    d.text((W / 2, y + 80 * (1 - k)), s, font=font, fill=fill, anchor="ms", stroke_width=3, stroke_fill=NAVY)

def plane(d, t, y):
    """flies across the top of every scene, leaving a dotted trail"""
    at = lambda u: (-90 + u * (W + 180), y - 170 * math.sin(math.pi * u) - 90 * u)
    u = min(t / 1.5, 1)
    for i in range(int(u * 34)):
        x, py = at(i / 34); d.ellipse((x - 6, py - 6, x + 6, py + 6), fill=WHITE)
    (x, py), (bx, by) = at(u), at(u - .02)
    a = math.atan2(py - by, x - bx)
    shape = [(62, 0), (44, -9), (14, -10), (-16, -62), (-30, -62), (-14, -10), (-40, -9), (-54, -28), (-64, -28), (-55, 0),
             (-64, 28), (-54, 28), (-40, 9), (-14, 10), (-30, 62), (-16, 62), (14, 10), (44, 9)]
    d.polygon([(x + px * math.cos(a) - qy * math.sin(a), py + px * math.sin(a) + qy * math.cos(a)) for px, qy in shape], fill=ORANGE, outline=WHITE)

def card(d, y, t, delay, draw):
    if t < delay: return
    off = int(700 * (1 - back((t - delay) / .35)))
    d.rounded_rectangle((110, y + off, W - 110, y + 300 + off), 46, fill=WHITE)
    draw(d, y + off)

def hook(t):
    im = backdrop("DXB", t); d = ImageDraw.Draw(im); plane(d, t, 520)
    words(d, 1180, "CHEAP FLIGHTS?", 130, WHITE, t); words(d, 1340, "HERE'S HOW", 150, GOLD, t, .35); words(d, 1500, "WE DO IT", 150, GOLD, t, .5)
    return im

nyc = london.get("NYC") or fares[0]
def find(t):
    im = backdrop("NYC", t); d = ImageDraw.Draw(im); plane(d, t, 470)
    words(d, 940, "1. WE FIND FARES", 110, WHITE, t)
    def body(d, y):
        d.text((160, y + 80), f"LONDON \u2192 {nyc['city'].upper()}", font=F("seguisb.ttf", 46), fill=(90, 100, 130), anchor="ls")
        d.text((160, y + 220), f"\u00a3{int(nyc['price'] * ease((t - .35) / .7))}", font=F("ariblk.ttf", 140), fill=NAVY, anchor="ls")
        d.text((160, y + 275), "return, seen recently. Price can change.", font=F("segoeui.ttf", 34), fill=(90, 100, 130), anchor="ls")
    card(d, 1060, t, .2, body)
    return im

def check(t):
    im = backdrop("ROM", t); d = ImageDraw.Draw(im); plane(d, t, 470)
    words(d, 940, "2. YOU CHECK IT", 110, WHITE, t)
    press = 14 if .95 < t < 1.15 else 0
    if t > .2:
        off = int(600 * (1 - back((t - .2) / .35)))
        d.rounded_rectangle((150 + press, 1090 + off + press, W - 150 - press, 1280 + off - press), 90, fill=ORANGE)
        d.text((W / 2, 1185 + off), "Check this fare", font=F("ariblk.ttf", 66), fill=NAVY, anchor="mm")
    if t > 1.0:  # tap ripple
        r = 40 + 260 * ease((t - 1.0) / .5)
        d.ellipse((760 - r, 1220 - r, 760 + r, 1220 + r), outline=WHITE, width=max(1, int(12 * (1 - (t - 1) / .7))))
    if t > .6:  # fingertip arriving from the corner
        k = ease((t - .6) / .35)
        x, y = 1040 - 280 * k, 1620 - 400 * k
        d.ellipse((x - 44, y - 44, x + 44, y + 44), fill=WHITE, outline=NAVY, width=8)
    words(d, 1460, "Opens on Aviasales", 60, GOLD, t, .5)
    return im

def book(t):
    im = backdrop("DPS", t); d = ImageDraw.Draw(im); plane(d, t, 470)
    words(d, 940, "3. YOU BOOK", 130, WHITE, t); words(d, 1080, "with the airline or agent", 62, GOLD, t, .2)
    def body(d, y):
        d.rounded_rectangle((170, y + 70, 390, y + 220), 22, fill=NAVY); d.rectangle((170, y + 105, 390, y + 135), fill=GOLD)
        d.text((440, y + 120), "We never take", font=F("ariblk.ttf", 52), fill=NAVY, anchor="ls")
        d.text((440, y + 195), "your money", font=F("ariblk.ttf", 52), fill=NAVY, anchor="ls")
        if t > .8:
            k = ease((t - .8) / .25)
            d.line((150, y + 250, 150 + 260 * k, y + 250 - 210 * k), fill=(225, 50, 60), width=24)
    card(d, 1170, t, .3, body)
    return im

def honest(t):
    im = backdrop("PAR", t); d = ImageDraw.Draw(im); plane(d, t, 520)
    words(d, 1080, "THE HONEST BIT", 110, GOLD, t)
    for i, s in enumerate(["Book through our link and", "we may earn commission.", "It costs you nothing extra."]):
        words(d, 1240 + i * 100, s, 66, WHITE, t, .2 + i * .15)
    return im

def end(t):
    im = end_frame(sky(SKY["Europe"]), t); d = ImageDraw.Draw(im); plane(d, t, 440)
    d.text((W / 2, 1440), "Questions? gonowflights@outlook.com", font=F("seguisb.ttf", 40), fill=SOFT, anchor="ms")
    return im

scenes = [(3, hook), (4, find), (4, check), (4, book), (4, honest), (4, end)]
marks = [0]
for beats, _ in scenes:
    marks.append(marks[-1] + beats * BEAT)
out = ROOT / "videos" / "pin" / "gonow-how-it-works.mp4"
out.parent.mkdir(parents=True, exist_ok=True)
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
sheet = Image.new("RGB", (360 * len(scenes), 640))
for n, (_, draw) in enumerate(scenes):
    sheet.paste(draw(1.25).resize((360, 640)), (n * 360, 0))
sheet.save(out.with_suffix(".png"))
print(out, out.stat().st_size, round(marks[-1], 1), "s")
