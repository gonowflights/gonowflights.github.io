"""Destination photos from Pixabay (free licence) for the swipe feed. Run: py -3 fetch_photos.py"""
import io, json, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).parent
KEY = next(l.split("=", 1)[1].strip().strip('"') for l in (ROOT.parent / "tiktok-motivation-agent/.env").read_text(encoding="utf-8").splitlines() if l.startswith("PIXABAY_API_KEY="))
CITIES = {"NYC": "new york skyline", "DXB": "dubai burj khalifa", "BKK": "bangkok temple", "LAX": "los angeles palm trees", "HKG": "hong kong skyline",
          "TYO": "tokyo tower city", "DPS": "bali rice terrace", "CUN": "cancun beach", "MIA": "miami beach", "SIN": "singapore marina bay",
          "BCN": "barcelona sagrada familia", "ROM": "rome colosseum", "PAR": "paris eiffel tower", "LIS": "lisbon tram", "VCE": "venice canal", "CPT": "cape town table mountain"}
out = ROOT / "web/assets/photos"
out.mkdir(parents=True, exist_ok=True)
get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "gonow"}), timeout=30).read()
done, credits = [], {}
for code, q in CITIES.items():
    query = urllib.parse.urlencode({"key": KEY, "q": q, "image_type": "photo", "orientation": "vertical", "safesearch": "true", "per_page": 3})
    try:
        hits = json.loads(get(f"https://pixabay.com/api/?{query}"))["hits"]
        if not hits:
            continue
        im = Image.open(io.BytesIO(get(hits[0]["largeImageURL"]))).convert("RGB")
        im.thumbnail((900, 1280))
        im.save(out / f"{code}.jpg", quality=80)
        done.append(code)
        credits[code] = hits[0]["pageURL"]
    except Exception as e:  # never print the request URL: it holds the key
        print(code, "failed", type(e).__name__)
(ROOT / "web/js/photos.js").write_text(f"window.PHOTOS = {json.dumps(done)};\n", encoding="utf-8")
(out / "credits.json").write_text(json.dumps(credits, indent=1), encoding="utf-8")
print(len(done), "photos")
