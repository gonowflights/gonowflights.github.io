const feed = document.getElementById('feed');
const $ = (id) => document.getElementById(id);
// never show a trip that has already left, even if the daily update stops
const deals = (window.FEED?.deals ?? []).filter((d) => d.out > new Date().toISOString().slice(0, 10));
const BATCH = 12;

const store = {
  get: () => { try { return new Set(JSON.parse(localStorage.getItem('gonow.saved')) ?? []); } catch { return new Set(); } },
  set: (s) => { try { localStorage.setItem('gonow.saved', JSON.stringify([...s])); } catch { /* private mode */ } },
};
const saved = store.get();
const idOf = (d) => `${d.from}-${d.to}-${d.out}`;
const state = { tab: 'flights', savedOnly: false, list: [], shown: 0 };

// Same shuffle all day, a new one tomorrow.
function shuffle(items) {
  let seed = Number(new Date().toISOString().slice(0, 10).replaceAll('-', ''));
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const ICON = {
  todo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5a2 2 0 0 0 0 4v4.5h18v-4.5a2 2 0 0 1 0-4V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2.5"/></svg>',
  stay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.500 9H11v5"/><circle cx="7" cy="11" r="1.600"/></svg>',
};
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const nights = (d) => Math.round((new Date(d.back) - new Date(d.out)) / 864e5);

// Things to do is a Tiqets partner link; places to stay is a plain link for now.
function extras(d) {
  const q = encodeURIComponent(`${d.city}, ${d.country}`);
  // a same-day trip still needs a checkout date after check-in
  const checkout = d.back > d.out ? d.back : new Date(Date.parse(d.out) + 864e5).toISOString().slice(0, 10);
  const row = el('div', 'rail');
  for (const [label, url] of [
    ['Things to do', d.todo ?? `https://www.getyourguide.com/s/?q=${q}`],
    ['Places to stay', `https://www.booking.com/searchresults.html?ss=${q}&checkin=${d.out}&checkout=${checkout}`],
  ]) {
    const a = el('a', 'bubble');
    const ic = el('span', 'ico'); ic.innerHTML = label === 'Things to do' ? ICON.todo : ICON.stay;
    a.append(ic, el('small', '', label === 'Things to do' ? 'To do' : 'Stay'));
    a.href = url; a.target = '_blank'; a.rel = url === d.todo ? 'noopener sponsored' : 'noopener';
    a.setAttribute('aria-label', `${label} in ${d.city}`);
    row.append(a);
  }
  return row;
}

let seq = 0;
const CLIPS = ['BCN', 'ROM', 'PAR', 'LIS', 'DXB', 'NYC', 'BKK'];
const watcher = new IntersectionObserver((list) => list.forEach((e) => {
  const v = e.target;
  if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
}), { threshold: .4 });

function card(d) {
  const c = el('article', `card v${seq++ % 3}`);
  c.dataset.region = d.region;
  c.dataset.city = d.city;
  
  c.append(el('p', 'where', `${d.fromCity} to ${d.country}`), el('h2', d.city.length > 7 ? 'city long' : 'city', d.city));

  const price = el('p', 'price');
  price.append(el('b', '', `£${Math.round(d.price)}`), el('span', '', 'return, 1 adult'));

  const facts = el('dl', 'facts');
  const n = nights(d);
  for (const [k, v] of [
    ['Dates', `${day(d.out)} – ${day(d.back)}`],
    [n === 0 ? 'Trip' : 'Nights', n === 0 ? 'Same day' : String(n)],
    ['Stops', d.stops === 0 ? 'Direct' : `Up to ${d.stops}`],
  ]) { const box = el('div'); box.append(el('dt', '', k), el('dd', '', v)); facts.append(box); }

  const actions = el('div', 'actions');
  const go = el('a', 'go', 'Check this fare');
  go.href = d.url; go.target = '_blank'; go.rel = 'noopener sponsored';
  const heart = el('button', 'bubble heart');
  heart.append(el('span', 'ico', '♥'), el('small', '', 'Save'));
  heart.setAttribute('aria-label', `Save ${d.city}`);
  heart.setAttribute('aria-pressed', saved.has(idOf(d)));
  heart.addEventListener('click', () => {
    saved.has(idOf(d)) ? saved.delete(idOf(d)) : saved.add(idOf(d));
    store.set(saved);
    heart.setAttribute('aria-pressed', saved.has(idOf(d)));
    $('savedCount').textContent = saved.size;
  });
  actions.append(go, el('p', 'note', "You book on the seller's site. We never take your money. We may earn commission if you book."));
  const share = el('button', 'bubble');
  share.append(el('span', 'ico', '↗'), el('small', '', 'Share'));
  share.addEventListener('click', async () => {
    const data = { title: 'Go Now', text: `${d.fromCity} to ${d.city} £${Math.round(d.price)} return, seen recently`, url: 'https://gonowflights.github.io' };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); share.lastChild.textContent = 'Copied'; }
    } catch { /* cancelled */ }
  });
  const rail = extras(d);
  rail.prepend(heart, share);

  const when = d.seen ? `Fare seen ${day(d.seen)}` : 'Recently seen fare';
  const small = el('p', 'small', `${d.airline} · ${when}. Prices and seats can change; bags may cost extra. We may earn commission if you book. `);
  const about = el('a', '', 'About & privacy');
  about.href = 'about.html';
  const how = el('a', '', 'How it works');
  how.href = 'about.html#how';
  const contact = el('a', '', 'Email us: gonowflights@outlook.com');
  contact.href = 'mailto:gonowflights@outlook.com?subject=Go%20Now%20question';
  small.append(how, ' · ', contact, ' · ', about);
  c.append(rail, price, facts, actions, small);
  c.append(el('i', 'progress'));
  c.addEventListener('dblclick', (e) => {
    if (e.target.closest('a, button')) return;
    if (!saved.has(idOf(d))) heart.click();
    const box = c.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const h = el('span', 'burst', '♥');
      h.style.left = `${e.clientX - box.left}px`;
      h.style.top = `${e.clientY - box.top}px`;
      h.style.setProperty('--x', `${(Math.random() - .5) * 150}px`);
      h.style.setProperty('--d', `${i * 45}ms`);
      h.addEventListener('animationend', () => h.remove());
      c.append(h);
    }
  });
  c.countUp = () => {
    const b = price.querySelector('b'), start = performance.now();
    const step = (now) => {
      const k = Math.min((now - start) / 700, 1);
      b.textContent = `£${Math.round(d.price * (1 - (1 - k) ** 3))}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  window.addGlobe(c, d);
  if (window.PHOTOS?.includes(d.to)) {
    const img = el('img', 'photo');
    img.src = `assets/photos/${d.to}.jpg`;
    img.alt = '';
    img.loading = 'lazy';
    c.classList.add('has-photo');
    c.prepend(img);
    if (CLIPS.includes(d.to) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const v = el('video', 'photo clip');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.poster = img.src; v.dataset.src = `assets/clips/${d.to}.mp4`;
      v.setAttribute('aria-hidden', 'true');
      c.prepend(v); img.remove();
      watcher.observe(v);
    }
  }
  if (d.stops === 0) c.append(el('span', 'badge', 'Direct'));
  return c;
}

// one card per destination, using the Tiqets link the fare already carries
function activity(d) {
  const c = el('article', 'card');
  c.append(el('p', 'where', d.country), el('h2', d.city.length > 7 ? 'city long' : 'city', d.city), el('p', 'blurb', 'Tickets, tours and attractions'));
  const go = el('a', 'go', 'See things to do');
  go.href = d.todo; go.target = '_blank'; go.rel = 'noopener sponsored';
  const actions = el('div', 'actions');
  actions.append(go);
  c.append(actions, el('p', 'small', 'Opens on Tiqets. You book and pay with them. We may earn commission.'));
  if (window.PHOTOS?.includes(d.to)) {
    const img = el('img', 'photo');
    img.src = `assets/photos/${d.to}.jpg`;
    img.alt = '';
    img.loading = 'lazy';
    c.classList.add('has-photo');
    c.prepend(img);
  }
  return c;
}

function more() {
  // the flight feed never ends: after the last fare it goes round again in a new order
  if (state.shown && state.shown >= state.list.length) {
    if (state.savedOnly) return;
    state.list = [...state.list].sort(() => Math.random() - .5);
    state.shown = 0;
  }
  // cities with a photo come first
  const pics = window.PHOTOS || [];
  if (!state.shown) state.list = [...state.list].sort((a, b) => pics.includes(b.to) - pics.includes(a.to));
  const next = state.list.slice(state.shown, state.shown + BATCH);
  next.forEach((d) => feed.append(card(d)));
  state.shown += next.length;
}

function message(title, text) {
  const box = el('div', 'empty');
  box.append(el('h2', '', title), el('p', '', text));
  feed.append(box);
}

function render() {
  feed.replaceChildren();
  feed.scrollTop = 0;
  state.shown = 0;
  $('filters').hidden = state.tab !== 'flights';
  if (state.tab === 'activities') {
    state.list = []; // stops the endless flight scroll adding fares here
    const pics = window.PHOTOS || [];
    const cities = [...new Map(deals.filter((d) => d.todo).map((d) => [d.to, d])).values()];
    shuffle(cities).sort((x, y) => pics.includes(y.to) - pics.includes(x.to)).forEach((d) => feed.append(activity(d)));
    if (!cities.length) message('No activities yet', 'Check back tomorrow.');
    else feed.firstChild.classList.add('live');
    return;
  }
  const max = Number($('max').value);
  const where = $('where').value;
  const list = deals.filter((d) =>
    state.savedOnly ? saved.has(idOf(d))
      : d.from === $('from').value && (where === 'Anywhere' || d.region === where) && (!max || d.price <= max));
  state.list = shuffle(list);
  if (!state.list.length) {
    return state.savedOnly
      ? message('Nothing saved yet', 'Tap the heart on a fare to keep it here.')
      : message('No fares match', 'Try a higher price or a different part of the world.');
  }
  more();
}

// filters are built from what is actually in the data
for (const [code, name] of new Map(deals.map((d) => [d.from, d.fromCity]))) $('from').append(new Option(name, code));
$('from').value = 'LON';
for (const r of ['Anywhere', 'Europe', 'Americas', 'Asia', 'Middle East', 'Africa', 'Oceania']) $('where').append(new Option(r, r));
$('savedCount').textContent = saved.size;

['from', 'where', 'max'].forEach((id) => $(id).addEventListener('change', () => {
  state.savedOnly = false; $('savedBtn').setAttribute('aria-pressed', 'false'); render();
}));
$('savedBtn').addEventListener('click', () => {
  state.savedOnly = !state.savedOnly;
  $('savedBtn').setAttribute('aria-pressed', state.savedOnly);
  render();
});
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('is-on', x === b));
  state.tab = b.dataset.tab; render();
}));
feed.addEventListener('scroll', () => {
  if (feed.scrollTop + feed.clientHeight * 3 > feed.scrollHeight) more();
}, { passive: true });

render();
