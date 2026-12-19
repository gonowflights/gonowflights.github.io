// Test call to the Aviasales Data API (cached prices). Node 22+, no packages.
// Run: node test-prices.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const token = process.env.TRAVELPAYOUTS_TOKEN;
if (!token) {
  console.error('No TRAVELPAYOUTS_TOKEN found. Copy .env.example to .env and paste your token in.');
  process.exit(1);
}

const origin = process.env.ORIGIN || 'LON';
const currency = (process.env.CURRENCY || 'gbp').toLowerCase();
const market = process.env.MARKET || '';

const params = new URLSearchParams({
  origin,
  currency,
  one_way: 'false',   // return trips
  unique: 'true',     // one result per destination
  sorting: 'price',
  limit: '30',
});
if (market) params.set('market', market);

// Token goes in a header, not the URL, so it never lands in logs or history.
const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${params}`;
const res = await fetch(url, {
  headers: { 'X-Access-Token': token, 'Accept-Encoding': 'gzip, deflate' },
});

console.log(`HTTP ${res.status}`);
const body = await res.json().catch(() => null);
if (!res.ok || !body?.success) {
  console.error('Request failed:', body?.error ?? res.statusText);
  process.exit(1);
}

const deals = body.data ?? [];
console.log(`${deals.length} cheapest destinations from ${origin} (${currency.toUpperCase()}, cached, may have changed):\n`);
for (const d of deals) {
  console.log(
    `${d.origin} -> ${d.destination}  ${String(d.price).padStart(5)}  ` +
    `${d.departure_at?.slice(0, 10)} / ${d.return_at?.slice(0, 10) ?? 'one-way'}  ` +
    `${d.airline ?? ''}  stops:${d.transfers ?? '?'}`
  );
}

// Save a dated snapshot - the start of the price history used to judge "good deals".
mkdirSync('data', { recursive: true });
const file = `data/${origin}-${new Date().toISOString().slice(0, 10)}.json`;
writeFileSync(file, JSON.stringify({ fetched_at: new Date().toISOString(), origin, currency, deals }, null, 2));
console.log(`\nSaved snapshot to ${file}`);
