// Turns the newest snapshot into web/data.js for the swipe feed. Run: node build-feed.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACES, AIRLINES, region, SKIP_COUNTRIES } from './places.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const MARKER = '825036'; // Travelpayouts partner ID (public in links). Confirm clicks show in Reports.

const snapRoot = join(ROOT, 'data', 'snapshots');
const day = readdirSync(snapRoot).sort().pop();
const countryName = new Intl.DisplayNames(['en-GB'], { type: 'region' });
const today = new Date().toISOString().slice(0, 10);

// "search_date=13122026" in the link is when a traveller actually found this fare.
const seenDate = (link) => {
  const m = /search_date=(\d{2})(\d{2})(\d{4})/.exec(link || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};

const best = new Map();
const unknown = new Set();
let checked = day;

for (const file of readdirSync(join(snapRoot, day))) {
  const snap = JSON.parse(readFileSync(join(snapRoot, day, file), 'utf8'));
  checked = snap.fetched_at;
  for (const d of snap.deals) {
    const place = PLACES[d.destination];
    if (!place) { unknown.add(d.destination); continue; }
    const [city, cc] = place;
    if (SKIP_COUNTRIES.has(cc)) continue;
    if (!d.price || !d.link || !d.departure_at || !d.return_at) continue;
    if (d.departure_at.slice(0, 10) <= today) continue;
    const key = `${snap.origin}-${d.destination}`;
    if (best.has(key) && best.get(key).price <= d.price) continue;
    best.set(key, {
      from: snap.origin,
      fromCity: PLACES[snap.origin]?.[0] ?? snap.origin,
      to: d.destination,
      city,
      country: countryName.of(cc),
      region: region(cc),
      price: d.price,
      out: d.departure_at.slice(0, 10),
      back: d.return_at.slice(0, 10),
      stops: Math.max(d.transfers ?? 0, d.return_transfers ?? 0),
      airline: AIRLINES[d.airline] ?? d.airline,
      seen: seenDate(d.link),
      url: `https://www.aviasales.com${d.link}&marker=${MARKER}`,
    });
  }
}

// Keep yesterday's feed rather than publish a broken one.
if (best.size < 50) throw new Error(`Only ${best.size} deals; feed not written`);
mkdirSync(join(ROOT, 'web'), { recursive: true });
const feed = { checked, deals: [...best.values()] };
writeFileSync(join(ROOT, 'web', 'data.js'), `window.FEED = ${JSON.stringify(feed)};\n`);
console.log(`Feed: ${feed.deals.length} deals from ${day}` + (unknown.size ? `; no name for: ${[...unknown].join(' ')}` : ''));
