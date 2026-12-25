/*
 * Christmas scene of the homepage.
 * A candy-striped snake crawls in, coils up the tree as its garland and
 * lights every bulb it passes. Click the scene to play it again.
 */
(function () {
  const root = document.getElementById('xmas');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;

  const CLIMB_SECONDS = 9;
  const TURNS = 4;
  const BULB_COLORS = ['#ffd36b', '#ff7d6b', '#7fd8ff', '#ffb3d1', '#b6f09c'];

  let W, H, dpr, tree, back, treeLayer, path, bulbs, flakes;
  let start = null;

  /* deterministic random numbers, so a resize keeps the same landscape */
  function seeded(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function layer(draw) {
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    draw(g);
    return c;
  }

  /* ---------- static scenery ---------- */

  function drawBackground(g) {
    const rnd = seeded(7);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.8);
    sky.addColorStop(0, '#16233f');
    sky.addColorStop(0.5, '#3d4a78');
    sky.addColorStop(0.8, '#8a6f98');
    sky.addColorStop(1, '#e0a08f');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    for (let i = 0; i < W * H / 6500; i++) {
      const y = rnd() * H * 0.5;
      g.globalAlpha = (0.25 + rnd() * 0.6) * (1 - y / (H * 0.55));
      g.fillStyle = '#fff6e0';
      g.beginPath();
      g.arc(rnd() * W, y, 0.5 + rnd() * 1.1, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;

    hill(g, 0.70, 0.045, 1.3, 0.4, '#8f86b3');
    pines(g, rnd, 0.70, 0.045, 1.3, 0.4, 0.055, '#5d5f8d', Math.ceil(W / 46));
    hill(g, 0.775, 0.035, 1.0, 2.6, '#b9b5d6');
    pines(g, rnd, 0.775, 0.035, 1.0, 2.6, 0.1, '#3f4f76', Math.ceil(W / 110));

    if (W > 700) {
      house(g, W * 0.17, hillY(0.775, 0.035, 1.0, 2.6, W * 0.17) + H * 0.015, H * 0.12);
    }

    const ground = g.createLinearGradient(0, H * 0.82, 0, H);
    ground.addColorStop(0, '#e9e6f5');
    ground.addColorStop(1, '#c3c4e0');
    hill(g, 0.845, 0.012, 0.8, 1.2, ground);

    g.save();
    g.translate(tree.x, tree.base + tree.h * 0.03);
    g.scale(1, 0.17);
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, tree.r * 1.3);
    shade.addColorStop(0, 'rgba(70, 74, 130, 0.5)');
    shade.addColorStop(0.6, 'rgba(70, 74, 130, 0.28)');
    shade.addColorStop(1, 'rgba(70, 74, 130, 0)');
    g.fillStyle = shade;
    g.fillRect(-tree.r * 1.3, -tree.r * 1.3, tree.r * 2.6, tree.r * 2.6);
    g.restore();
  }

  function hillY(level, amp, freq, phase, x) {
    const u = x / Math.max(W, 700) * TAU * freq + phase;
    return H * (level + amp * (Math.sin(u) * 0.7 + Math.sin(u * 2.1 + 1) * 0.3));
  }

  function hill(g, level, amp, freq, phase, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, hillY(level, amp, freq, phase, x));
    g.lineTo(W, H);
    g.fill();
  }

  function pines(g, rnd, level, amp, freq, phase, size, color, count) {
    for (let i = 0; i < count; i++) {
      const x = rnd() * W;
      const s = H * size * (0.6 + rnd() * 0.6);
      const nearHouse = W > 700 && size > 0.08 && Math.abs(x - W * 0.17) < H * 0.14;
      if (nearHouse) continue;
      const y = hillY(level, amp, freq, phase, x) + s * 0.08;
      for (let k = 0; k < 3; k++) {
        const top = y - s + k * s * 0.24;
        const half = s * (0.15 + k * 0.075);
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x + half, top + s * 0.44);
        g.lineTo(x - half, top + s * 0.44);
        g.fill();
        g.fillStyle = 'rgba(235, 234, 250, 0.55)';
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x + half * 0.42, top + s * 0.185);
        g.lineTo(x, top + s * 0.14);
        g.lineTo(x - half * 0.42, top + s * 0.185);
        g.fill();
      }
    }
  }

  function house(g, x, y, s) {
    const glow = g.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.3, s * 1.7);
    glow.addColorStop(0, 'rgba(255, 200, 120, 0.45)');
    glow.addColorStop(0.45, 'rgba(255, 200, 120, 0.14)');
    glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
    g.fillStyle = glow;
    g.fillRect(x - s * 2, y - s * 2, s * 4, s * 4);

    g.fillStyle = '#5b3a44';
    g.fillRect(x + s * 0.28, y - s * 1.12, s * 0.17, s * 0.5);
    g.fillStyle = '#f4f1fb';
    g.fillRect(x + s * 0.25, y - s * 1.17, s * 0.23, s * 0.08);
    g.fillStyle = '#7a4b4d';
    g.fillRect(x - s * 0.6, y - s * 0.56, s * 1.2, s * 0.6);
    g.fillStyle = '#ffd98a';
    g.fillRect(x - s * 0.44, y - s * 0.4, s * 0.26, s * 0.24);
    g.fillRect(x + s * 0.18, y - s * 0.4, s * 0.26, s * 0.24);
    g.fillStyle = '#4b2f39';
    g.fillRect(x - s * 0.1, y - s * 0.38, s * 0.2, s * 0.42);
    g.strokeStyle = '#7a4b4d';
    g.lineWidth = s * 0.025;
    [-0.31, 0.31].forEach(o => {
      g.beginPath();
      g.moveTo(x + s * o, y - s * 0.4);
      g.lineTo(x + s * o, y - s * 0.16);
      g.moveTo(x + s * (o - 0.13), y - s * 0.28);
      g.lineTo(x + s * (o + 0.13), y - s * 0.28);
      g.stroke();
    });
    g.fillStyle = '#f4f1fb';
    g.strokeStyle = '#f4f1fb';
    g.lineJoin = 'round';
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.moveTo(x - s * 0.7, y - s * 0.54);
    g.lineTo(x, y - s * 1.02);
    g.lineTo(x + s * 0.7, y - s * 0.54);
    g.closePath();
    g.fill();
    g.stroke();
  }

  function drawTree(g) {
    const { x, base, h, r } = tree;

    g.fillStyle = '#5a3b3a';
    g.fillRect(x - r * 0.12, base - h * 0.05, r * 0.24, h * 0.09);

    const tiers = 5;
    for (let k = 0; k < tiers; k++) {
      const bottom = base - h * 0.03 - h * 0.172 * k;
      const top = k === tiers - 1 ? base - h : bottom - h * 0.33;
      const half = r * (1 - k * 0.178);
      const scallops = 7 - k;

      const edge = () => {
        g.beginPath();
        g.moveTo(x, top);
        g.quadraticCurveTo(x + half * 0.42, bottom - h * 0.11, x + half, bottom);
        for (let i = 0; i < scallops; i++) {
          const a = half - (2 * half * i) / scallops;
          const b = half - (2 * half * (i + 1)) / scallops;
          const sag = u => h * 0.028 * (1 - Math.pow(u / half, 2));
          g.quadraticCurveTo(x + (a + b) / 2, bottom + h * 0.035 + sag((a + b) / 2), x + b, bottom + sag(b));
        }
        g.quadraticCurveTo(x - half * 0.42, bottom - h * 0.11, x, top);
      };

      const fill = g.createLinearGradient(x - half, 0, x + half, 0);
      fill.addColorStop(0, '#1d5a50');
      fill.addColorStop(0.42, '#2f7d63');
      fill.addColorStop(1, '#154740');
      g.save();
      g.shadowColor = 'rgba(6, 28, 34, 0.55)';
      g.shadowBlur = h * 0.03 * dpr;
      g.shadowOffsetY = h * 0.008 * dpr;
      g.fillStyle = fill;
      edge();
      g.fill();
      g.restore();

      /* snow resting on both shoulders, following the edge of the tier */
      g.fillStyle = 'rgba(244, 245, 255, 0.94)';
      [1, -1].forEach(side => {
        const at = u => ({
          x: x + side * (2 * u * (1 - u) * half * 0.42 + u * u * half),
          y: (1 - u) * (1 - u) * top + 2 * u * (1 - u) * (bottom - h * 0.11) + u * u * bottom
        });
        g.beginPath();
        for (let u = 0.6; u <= 1.001; u += 0.02) {
          const p = at(Math.min(u, 1));
          g.lineTo(p.x, p.y - h * 0.002);
        }
        for (let u = 1; u >= 0.599; u -= 0.02) {
          const p = at(u);
          const v = (u - 0.6) / 0.4;
          const thick = h * 0.024 * Math.sqrt(Math.max(0, Math.sin(v * Math.PI))) *
            (0.75 + 0.25 * Math.cos(v * 15));
          g.lineTo(p.x - side * thick * 0.35, p.y + thick);
        }
        g.fill();
      });
    }
  }

  /* ---------- the snake's route ---------- */

  function radiusAt(t) {
    return tree.r * (0.97 * (1 - t) + 0.05);
  }

  function buildPath() {
    const raw = [];
    const { x, base, h, r } = tree;
    const spiral = t => {
      const a = -Math.PI / 2 + t * TAU * TURNS;
      const rad = radiusAt(t * 0.86 + 0.04);
      return {
        x: x + Math.sin(a) * rad,
        y: base - h * (0.05 + 0.81 * t) + Math.cos(a) * rad * 0.2,
        front: Math.cos(a) >= 0
      };
    };

    const entry = spiral(0);
    const from = Math.min(-r * 0.6, entry.x - r * 2);
    for (let i = 0; i < 160; i++) {
      const u = i / 160;
      raw.push({
        x: from + (entry.x - from) * u,
        y: base + h * 0.035 + Math.sin((1 - u) * (entry.x - from) / (h * 0.09)) * h * 0.018 * (1 - u) +
          (entry.y - base - h * 0.035) * Math.pow(u, 6),
        front: true
      });
    }
    for (let i = 0; i <= 1000; i++) raw.push(spiral(i / 1000));
    /* leave the tree beside the star, so the head can look at it */
    const tip = raw[raw.length - 1];
    for (let i = 1; i <= 60; i++) {
      const u = i / 60;
      raw.push({
        x: tip.x - h * 0.085 * Math.sin(u * Math.PI * 0.62),
        y: tip.y - h * 0.135 * u * u - h * 0.012 * Math.sin(u * Math.PI),
        front: true
      });
    }

    /* smooth, then resample at even spacing: the body follows by arc length */
    const smooth = raw.map((p, i) => {
      let sx = 0, sy = 0, n = 0;
      const reach = Math.min(7, i, raw.length - 1 - i);
      for (let k = i - reach; k <= i + reach; k++) {
        sx += raw[k].x;
        sy += raw[k].y;
        n++;
      }
      return { x: sx / n, y: sy / n, front: p.front };
    });
    const step = Math.max(1.5, h / 220);
    path = { points: [smooth[0]], step };
    let left = step;
    for (let i = 1; i < smooth.length; i++) {
      let a = smooth[i - 1];
      const b = smooth[i];
      let d = Math.hypot(b.x - a.x, b.y - a.y);
      while (d >= left) {
        const u = left / d;
        a = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, front: b.front };
        path.points.push(a);
        d -= left;
        left = step;
      }
      left -= d;
    }
    const pts = path.points;
    /* let the visible stretches reach a little behind the tree, so turns stay closed */
    const reach = Math.round(h * 0.03 / step);
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - reach)];
      const b = pts[Math.min(pts.length - 1, i + reach)];
      p.shown = p.front || a.front || b.front;
    });
    path.exit = pts.length - Math.round(h * 0.17 / step);
    path.entry = pts.findIndex(p => p.x >= entry.x - 1);
    /* long enough to cover the whole coil and leave the tail on the snow */
    path.length = pts.length - path.entry + Math.round(r * 0.55 / step);
  }

  function buildBulbs() {
    const rnd = seeded(21);
    bulbs = [];
    const pts = path.points;
    for (let lap = 0; lap < TURNS; lap++) {
      const count = 6 - lap;
      for (let i = 0; i < count; i++) {
        const side = ((i + 0.5) / count) * 2 - 1;
        const t = (lap + 0.25 + side * 0.18 + 0.5) / TURNS;
        if (t > 0.97) continue;
        const rad = radiusAt(t * 0.86 + 0.04) * 0.84;
        const x = tree.x + side * rad;
        const y = tree.base - tree.h * (0.05 + 0.81 * t) + Math.sqrt(1 - side * side) * rad * 0.2;
        /* lit when the head passes the nearest visible stretch of the coil */
        let at = 0, best = Infinity;
        pts.forEach((p, k) => {
          const d = Math.hypot(p.x - x, p.y - y);
          if (p.front && k > path.entry && d < best) {
            best = d;
            at = k;
          }
        });
        bulbs.push({ x, y, at, color: BULB_COLORS[(lap * 2 + i) % BULB_COLORS.length], phase: rnd() * TAU });
      }
    }
  }

  /* ---------- moving parts ---------- */

  function bodyWidth(i, head) {
    const fromHead = (head - i) / path.length;
    const taper = Math.min(1, (1 - fromHead) * 7);
    const up = Math.max(0, Math.min(1, (tree.base - path.points[i].y) / tree.h));
    return tree.h * 0.042 * (0.25 + 0.75 * taper) * (1 - up * 0.42);
  }

  function drawBody(head, front) {
    const pts = path.points;
    const visible = i => (front ? pts[i].shown : !pts[i].front);
    const tail = Math.max(0, head - path.length);
    const stripe = Math.max(3, Math.round(tree.h * 0.052 / path.step));

    [0, 1, 2].forEach(pass => {
      let i = tail;
      while (i < head) {
        if (!visible(i)) {
          i++;
          continue;
        }
        const band = Math.floor((head - i) / stripe);
        const w = bodyWidth(i, head);
        ctx.beginPath();
        const lift = pass === 0 ? w * 0.3 : pass === 2 ? -w * 0.2 : 0;
        ctx.moveTo(pts[i].x, pts[i].y + lift);
        do {
          i++;
          ctx.lineTo(pts[i].x, pts[i].y + lift);
        } while (i < head && visible(i) && Math.floor((head - i) / stripe) === band);
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
        if (pass === 0) {
          ctx.strokeStyle = 'rgba(20, 24, 50, 0.32)';
          ctx.lineWidth = w * 1.1;
        } else if (pass === 1) {
          ctx.strokeStyle = band % 2 ? '#fff1e0' : '#d8343f';
          ctx.lineWidth = w;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = w * 0.22;
        }
        ctx.stroke();
      }
    });
  }

  function drawHead(head, time) {
    const pts = path.points;
    const p = pts[head];
    if (!p.shown) return;
    const q = pts[Math.max(0, head - 6)];
    const size = bodyWidth(head, head) * 1.1;
    let angle = Math.atan2(p.y - q.y, p.x - q.x);
    const flip = Math.cos(angle) < 0 ? -1 : 1;

    ctx.save();
    ctx.translate(p.x, p.y);
    if (head > path.exit) {
      /* beside the star: turn towards it, then nod gently */
      const k = Math.min(1, (head - path.exit) / (pts.length - path.exit) * 1.6);
      ctx.rotate(angle * (1 - k) + (-0.12 + Math.sin(time * 1.6) * 0.06) * k);
    } else {
      ctx.scale(flip, 1);
      if (flip < 0) angle = Math.PI - angle;
      ctx.rotate(angle);
    }

    if (time % 2.6 < 0.35) {
      ctx.strokeStyle = '#8f1f35';
      ctx.lineWidth = size * 0.11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(size * 1.2, size * 0.2);
      ctx.lineTo(size * 1.75, size * 0.2);
      ctx.lineTo(size * 2.0, size * 0.02);
      ctx.moveTo(size * 1.75, size * 0.2);
      ctx.lineTo(size * 2.0, size * 0.38);
      ctx.stroke();
    }

    ctx.fillStyle = '#d8343f';
    ctx.beginPath();
    ctx.ellipse(size * 0.3, 0, size * 1.12, size * 0.86, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(size * 0.62, -size * 0.16, size * 0.33, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2a1a2c';
    ctx.beginPath();
    ctx.arc(size * 0.72, -size * 0.16, size * 0.19, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 180, 0.75)';
    ctx.beginPath();
    ctx.ellipse(size * 0.42, size * 0.36, size * 0.2, size * 0.13, 0, 0, TAU);
    ctx.fill();

    /* Santa hat */
    ctx.fillStyle = '#b3202f';
    ctx.beginPath();
    ctx.moveTo(-size * 0.62, -size * 0.62);
    ctx.quadraticCurveTo(-size * 0.45, -size * 1.95, -size * 1.35, -size * 1.75);
    ctx.quadraticCurveTo(-size * 0.1, -size * 2.45, size * 0.58, -size * 0.72);
    ctx.fill();
    ctx.strokeStyle = '#fffaf0';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.36;
    ctx.beginPath();
    ctx.moveTo(-size * 0.62, -size * 0.6);
    ctx.quadraticCurveTo(0, -size * 0.92, size * 0.6, -size * 0.68);
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(-size * 1.36, -size * 1.68, size * 0.28, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function glow(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color + '50');
    g.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function drawBulbs(head, time) {
    const r = tree.h * 0.0135;
    bulbs.forEach(b => {
      const lit = Math.max(0, Math.min(1, (head - b.at) * path.step / (tree.h * 0.12)));
      if (lit > 0) {
        glow(b.x, b.y, r * 5, b.color, lit * (0.42 + 0.18 * Math.sin(time * 2 + b.phase)));
      }
      ctx.fillStyle = '#4f7f78';
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = lit;
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.globalAlpha = 0.35 + lit * 0.45;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(b.x - r * 0.3, b.y - r * 0.35, r * 0.28, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function drawStar(lit, time) {
    const x = tree.x;
    const y = tree.base - tree.h * 1.015;
    const r = tree.h * 0.052;
    if (lit > 0) {
      glow(x, y, tree.h * 0.34, '#ffcf70', lit * (0.55 + 0.08 * Math.sin(time * 1.8)));
    }
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const d = i % 2 ? r * 0.48 : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.28;
    ctx.fillStyle = ctx.strokeStyle = '#8f86a0';
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = lit;
    ctx.fillStyle = ctx.strokeStyle = '#ffd869';
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawSnow(time, near) {
    ctx.fillStyle = '#fff';
    flakes.forEach(f => {
      if ((f.depth > 0.6) !== near) return;
      const y = (f.y + time * (0.025 + f.depth * 0.05)) % 1.04 - 0.02;
      const x = f.x * W + Math.sin(time * 0.6 + f.phase) * 14 * f.depth;
      ctx.globalAlpha = 0.35 + f.depth * 0.5;
      ctx.beginPath();
      ctx.arc(x, y * H, 0.8 + f.depth * 2.1, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- main loop ---------- */

  function render(now) {
    if (start === null) start = now;
    const time = now / 1000;
    const last = path.points.length - 1;
    const u = still ? 1 : Math.min(1, (now - start) / 1000 / CLIMB_SECONDS);
    const eased = 1 - Math.pow(1 - u, 1.7);
    const first = Math.min(path.entry, Math.round(tree.r * 0.8 / path.step));
    const head = Math.round(first + (last - first) * eased);
    const starLit = still ? 1 : Math.max(0, Math.min(1, ((now - start) / 1000 - CLIMB_SECONDS + 0.3) / 0.9));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSnow(time, false);
    drawBody(head, false);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(treeLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBulbs(head, time);
    drawStar(starLit, time);
    drawBody(head, true);
    drawHead(head, time);
    drawSnow(time, true);

    if (!still) requestAnimationFrame(render);
  }

  function resize() {
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return false; /* hidden by the search results */
    if (box.width === W && box.height === H) return false;
    W = box.width;
    H = box.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const h = Math.min(H * 0.62, W * 1.15);
    tree = { x: W / 2, base: H * 0.9, h, r: h * 0.36 };
    back = layer(drawBackground);
    treeLayer = layer(drawTree);
    buildPath();
    buildBulbs();

    const rnd = seeded(99);
    flakes = Array.from({ length: Math.round(Math.min(220, W * H / 5200)) }, () => ({
      x: rnd(), y: rnd(), depth: rnd(), phase: rnd() * TAU
    }));
    return true;
  }

  resize();
  requestAnimationFrame(render);
  new ResizeObserver(() => {
    if (resize() && still) requestAnimationFrame(render);
  }).observe(root);
  root.addEventListener('click', () => { start = null; });
})();
