// One animated globe per card: the view follows a plane along the real great-circle route.
(() => {
  const RAD = Math.PI / 180;
  const vec = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
  const inside = (x, y, p) => p.reduce((c, [ax, ay], i) => {
    const [bx, by] = p[(i + p.length - 1) % p.length];
    return ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ? !c : c;
  }, false);
  const dots = [];
  for (let lat = -56; lat <= 80; lat += 1.6) {
    const step = 1.6 / Math.max(Math.cos(lat * RAD), 0.2);
    for (let lon = -180; lon < 180; lon += step) if (window.LAND.some((p) => inside(lon, lat, p))) dots.push(vec(lat, lon));
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = null, start = 0, frame = 0;

  function draw(c, now) {
    const { from, to } = c.dataset;
    const a = window.GEO[from], b = window.GEO[to];
    const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
    if (!a || !b || !w) return;
    if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);

    const A = vec(...a), B = vec(...b);
    const angle = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
    const at = (t) => {
      const s = Math.sin(angle) || 1;
      return A.map((v, i) => (Math.sin((1 - t) * angle) * v + Math.sin(t * angle) * B[i]) / s);
    };
    // 3s flight, 1.5s pause on arrival, repeat
    const raw = still ? 1 : Math.min(((now - start) % 4500) / 3000, 1);
    const t = raw < .5 ? 2 * raw * raw : 1 - (-2 * raw + 2) ** 2 / 2;
    // camera follows the plane
    const m = at(.12 + t * .76);
    const lat0 = Math.asin(m[1]), lon0 = Math.atan2(m[0], m[2]);
    const zoom = Math.max(1, Math.min(2.1, .75 / Math.max(angle, .01))) * (still ? 1 : 1 + .06 * Math.sin(Math.PI * t));
    const R = Math.min(w, h) * .47 * zoom, cx = w / 2, cy = h / 2;
    const project = ([x, y, z], lift = 1) => {
      const x1 = x * Math.cos(lon0) - z * Math.sin(lon0), z1 = x * Math.sin(lon0) + z * Math.cos(lon0);
      const y2 = y * Math.cos(lat0) - z1 * Math.sin(lat0), z2 = y * Math.sin(lat0) + z1 * Math.cos(lat0);
      return [cx + R * lift * x1, cy - R * lift * y2, z2];
    };

    const time = still ? 0 : now / 1000;
    for (let i = 0; i < 45; i++) {
      g.fillStyle = `rgba(255,255,255,${.25 + .35 * Math.abs(Math.sin(time * 1.4 + i))})`;
      g.fillRect((i * 97.3) % w, (i * 53.7) % h, i % 7 ? 1.5 : 2.5, i % 7 ? 1.5 : 2.5);
    }
    const sea = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    sea.addColorStop(0, 'rgba(120,170,255,.34)');
    sea.addColorStop(1, 'rgba(4,10,30,.55)');
    g.fillStyle = sea;
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    for (const d of dots) {
      const [x, y, z] = project(d);
      if (z <= 0 || x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      g.fillStyle = `rgba(200,222,255,${.2 + .65 * z})`;
      g.beginPath(); g.arc(x, y, 1 + .7 * zoom * z, 0, 7); g.fill();
    }

    const air = (u) => project(at(u), 1 + Math.min(.16, angle * .16) * Math.sin(Math.PI * u));
    g.lineCap = 'round';
    const line = (upto, style, width, dash) => {
      g.strokeStyle = style; g.lineWidth = width; g.setLineDash(dash); g.beginPath();
      for (let i = 0; i <= 60; i++) { const [x, y] = air((i / 60) * upto); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); g.setLineDash([]);
    };
    line(1, 'rgba(255,255,255,.4)', 2, [2, 8]);
    if (t > 0) line(t, '#ffa140', 3.5, []);

    g.font = '800 13px "Segoe UI", sans-serif'; g.textAlign = 'center';
    for (const [u, code] of [[0, from], [1, to]]) {
      const [x, y, z] = air(u);
      if (z <= 0) continue;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
      if (u === 1 && raw === 1) { const p = ((now - start) % 800) / 800; g.strokeStyle = `rgba(255,200,74,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 6 + 26 * p, 0, 7); g.stroke(); }
      g.fillText(code, x, y + 22);
    }

    for (let i = 0; !still && i < 5; i++) {
      const speed = 45 + i * 22, x = w + 80 - ((time * speed + i * 137) % (w + 160)), y = h * (.12 + .19 * i);
      g.fillStyle = 'rgba(255,255,255,.10)';
      for (const [dx, dy, r] of [[0, 0, 16], [18, -6, 20], [38, 2, 14]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
    }
    const [px, py] = air(t), [qx, qy] = air(Math.min(t + .01, 1)), [ox, oy] = air(Math.max(t - .01, 0));
    g.save();
    g.translate(px, py); g.rotate(Math.atan2(qy - oy, qx - ox));
    const s = 1.1 + .5 * Math.sin(Math.PI * t);
    g.scale(s, s);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.shadowOffsetY = 8;
    g.fillStyle = '#fff';
    g.fill(new Path2D('M18 0C18 2 15 3 12 3H5L-4 17H-8L-4 3H-10L-14 8H-17L-15 0L-17 -8H-14L-10 -3H-4L-8 -17H-4L5 -3H12C15 -3 18 -2 18 0Z'));
    g.restore();
  }

  const loop = (now) => { if (active?.isConnected) { draw(active, now); if (!still) frame = requestAnimationFrame(loop); } };
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.intersectionRatio < .6) continue;
      cancelAnimationFrame(frame);
      active = e.target.querySelector('canvas'); start = performance.now();
      e.target.classList.add('live');
      e.target.countUp?.();
      frame = requestAnimationFrame(loop);
    }
  }, { threshold: .6 });

  window.addGlobe = (card, d) => {
    const c = document.createElement('canvas');
    c.className = 'globe'; c.dataset.from = d.from; c.dataset.to = d.to;
    c.setAttribute('aria-hidden', 'true');
    card.prepend(c);
    draw(c, start);
    seen.observe(card);
  };
})();
