// Daily price collection for Go Now. Node 22+, no packages.
// Run: node collect.mjs
// Saves one file per origin per day: data/snapshots/YYYY-MM-DD/<ORIGIN>.json
// Re-running the same day overwrites that day's files (safe, no duplicates).
// Data is cached Aviasales search history: label it "found recently, may change" wherever shown.
import { existsSync, mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
process.chdir(ROOT);
if (existsSync('.env')) process.loadEnvFile('.env');

const token = process.env.TRAVELPAYOUTS_TOKEN;
const currency = (process.env.CURRENCY || 'gbp').toLowerCase();
const market = process.env.MARKET || '';

// --- What to collect ---------------------------------------------------------
// "Anywhere" pass: cheapest destinations from each UK departure city.
const ORIGINS = ['LON', 'MAN', 'BHX', 'EDI', 'GLA', 'BRS'];
// Long-haul pass: specific far destinations (city codes), from the biggest origins only.
const LONGHAUL_ORIGINS = ['LON', 'MAN'];
const LONGHAUL = [
  'NYC', 'LAX', 'MIA', 'YTO', 'CUN', 'BKK', 'SIN', 'HKG', 'TYO', 'DPS',
  'DEL', 'BOM', 'DXB', 'CPT', 'NBO', 'SYD',
];
const DELAY_MS = 600; // be polite: no published limit was verified, so go slowly

// --- Helpers -----------------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const logLines = [];
const log = (m) => { const l = `[${new Date().toISOString()}] ${m}`; console.log(l); logLines.push(l); };

async function query(params, attempt = 1) {
  const qs = new URLSearchParams({ currency, one_way: 'false', sorting: 'price', ...params });
  if (market) qs.set('market', market);
  const res = await fetch(`https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${qs}`, {
    headers: { 'X-Access-Token': token, 'Accept-Encoding': 'gzip, deflate' },
  });
  if (res.status === 429 && attempt <= 3) {
    await sleep(attempt * 5000);
    return query(params, attempt + 1);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) throw new Error(`HTTP ${res.status} ${body?.error ?? ''}`.trim());
  return body.data ?? [];
}

const slim = (d) => ({
  origin: d.origin, destination: d.destination,
  origin_airport: d.origin_airport, destination_airport: d.destination_airport,
  price: d.price, airline: d.airline, transfers: d.transfers, return_transfers: d.return_transfers,
  departure_at: d.departure_at, return_at: d.return_at, duration: d.duration,
  link: d.link,
});

// --- Run ---------------------------------------------------------------------
if (!token) {
  console.error('No TRAVELPAYOUTS_TOKEN in .env');
  process.exit(1);
}

const dir = join('data', 'snapshots', today);
mkdirSync(dir, { recursive: true });
mkdirSync('logs', { recursive: true });

let calls = 0, failures = 0, rows = 0;

for (const origin of ORIGINS) {
  const deals = [];
  try {
    // Cheapest destination per route
    deals.push(...(await query({ origin, unique: 'true', limit: '100' })).map(slim));
    calls++; await sleep(DELAY_MS);
    // Most popular destinations (different mix from "cheapest")
    const popular = (await query({ origin, unique: 'true', sorting: 'route', limit: '50' })).map(slim);
    calls++; await sleep(DELAY_MS);
    const seen = new Set(deals.map((d) => d.destination));
    for (const p of popular) if (!seen.has(p.destination)) deals.push({ ...p, via: 'popular' });
  } catch (e) {
    failures++; log(`FAIL anywhere ${origin}: ${e.message}`);
  }

  if (LONGHAUL_ORIGINS.includes(origin)) {
    for (const destination of LONGHAUL) {
      try {
        const r = await query({ origin, destination, limit: '3' });
        deals.push(...r.map((d) => ({ ...slim(d), via: 'longhaul' })));
      } catch (e) {
        failures++; log(`FAIL ${origin}->${destination}: ${e.message}`);
      }
      calls++; await sleep(DELAY_MS);
    }
  }

  writeFileSync(join(dir, `${origin}.json`),
    JSON.stringify({ fetched_at: new Date().toISOString(), origin, currency, count: deals.length, deals }, null, 2));
  rows += deals.length;
  log(`${origin}: ${deals.length} deals saved`);
}

log(`Done. ${calls} calls, ${failures} failures, ${rows} deals saved to ${dir}`);
appendFileSync(join('logs', 'collect.log'), logLines.join('\n') + '\n');
await import('./build-feed.mjs'); // refresh the swipe feed with today's fares
if (failures > calls / 2) process.exit(2); // mostly failing: make it visible to the scheduler
