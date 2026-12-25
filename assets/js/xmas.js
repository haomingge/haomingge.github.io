/*
 * Christmas scene of the homepage.
 * A snow-dusted fir whose fairy lights come on from the bottom up, until the
 * star on top lights as well. Click the scene to switch them on again.
 */
(function () {
  const root = document.getElementById('xmas');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;

  const LIGHTING_SECONDS = 3.6;
  const BALL_COLORS = [
    { light: '#ff8d80', base: '#c9283a', dark: '#6d0f24' },
    { light: '#ffeab0', base: '#dfa83c', dark: '#7d5216' },
    { light: '#ffffff', base: '#dcd9e6', dark: '#8683a3' }
  ];

  let W, H, dpr, tree, back, treeLayer, giftLayer, bulbs, flakes, warmGlow;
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

  /* ---------- the tree ---------- */

  /* outline of the fir: t is 0 at the lowest boughs and 1 at the tip */
  function radiusAt(t) {
    return tree.r * (Math.pow(1 - t, 0.92) * 0.97 + 0.03);
  }

  function heightAt(t) {
    return tree.base - tree.h * (0.09 + 0.88 * t);
  }

  function mix(a, b, k) {
    return a.map((v, i) => Math.round(v + (b[i] - v) * k));
  }

  function bough(g, rnd, x0, y0, x1, y1, size, color, snow) {
    /* a drooping twig, bending upwards at its end, with needles on both sides */
    const cx = x0 + (x1 - x0) * 0.55;
    const cy = y0 + (y1 - y0) * 0.25;
    const at = u => ({
      x: (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1,
      y: (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1
    });
    const length = Math.hypot(x1 - x0, y1 - y0);
    const count = Math.max(9, Math.round(length / (size * 0.13)));

    const needles = (from, width, style, pick) => {
      g.strokeStyle = style;
      g.lineWidth = width;
      g.beginPath();
      for (let i = 0; i <= count; i++) {
        const u = from + (1 - from) * i / count;
        const p = at(u);
        const q = at(Math.min(1, u + 0.02));
        const p2 = at(u - 0.02);
        const dir = Math.atan2(q.y - p2.y, q.x - p2.x);
        const len = size * (0.55 + 0.45 * Math.sin(Math.min(1, (1 - u) * 1.6 + 0.35) * Math.PI / 2)) * (0.75 + rnd() * 0.5);
        [-1, 1].forEach(side => {
          if (!pick(side, u)) return;
          const a = dir + side * (0.55 + rnd() * 0.35);
          g.moveTo(p.x, p.y);
          g.lineTo(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
        });
      }
      g.stroke();
    };

    const dark = mix(color, [6, 26, 32], 0.45);
    const light = mix(color, [150, 205, 160], 0.3);
    needles(0.1, size * 0.2, `rgb(${dark})`, () => true);
    needles(0.2, size * 0.12, `rgb(${color})`, () => true);
    needles(0.45, size * 0.07, `rgb(${light})`, () => rnd() < 0.7);

    if (snow > 0) {
      g.lineCap = 'round';
      const upper = x1 >= x0 ? -1 : 1;
      needles(0.5, size * 0.13, `rgba(240, 244, 255, ${snow})`, (side, u) => side === upper && rnd() < u * 0.85);
    }
  }

  function drawTree(g) {
    const rnd = seeded(5);
    const { x, base, h, r } = tree;

    const trunk = g.createLinearGradient(x - r * 0.09, 0, x + r * 0.09, 0);
    trunk.addColorStop(0, '#2f1f24');
    trunk.addColorStop(0.45, '#6b4639');
    trunk.addColorStop(1, '#2b1c22');
    g.fillStyle = trunk;
    g.fillRect(x - r * 0.085, base - h * 0.2, r * 0.17, h * 0.225);

    /* a dark core keeps the sky from showing between the boughs */
    g.fillStyle = '#0c2f31';
    g.beginPath();
    g.moveTo(x, heightAt(1));
    for (let i = 0; i <= 20; i++) g.lineTo(x + radiusAt(1 - i / 20) * 0.62, heightAt(1 - i / 20));
    for (let i = 20; i >= 0; i--) g.lineTo(x - radiusAt(1 - i / 20) * 0.62, heightAt(1 - i / 20));
    g.fill();

    g.lineCap = 'round';
    const rows = 25;
    for (let row = 0; row < rows; row++) {
      const t = row / (rows - 1);
      /* alternate long and short whorls for a layered outline */
      const reach = radiusAt(t) * (row % 3 === 0 ? 1.06 : row % 3 === 1 ? 0.93 : 0.82);
      const y = heightAt(t);
      const size = h * (0.034 - 0.015 * t);
      const count = Math.max(5, Math.round(21 * (1 - t * 0.72)));
      const order = [];
      for (let i = 0; i < count; i++) {
        order.push(-Math.PI / 2 + Math.PI * (i + 0.5 + (rnd() - 0.5) * 0.7) / count);
      }
      order.sort((a, b) => Math.cos(a) - Math.cos(b));
      order.forEach(a => {
        const len = reach * (0.9 + rnd() * 0.18);
        const s = Math.sin(a);
        const depth = Math.cos(a);
        const x1 = x + s * len;
        const y1 = y + len * (0.16 + 0.2 * depth) + h * 0.012;
        /* moonlight from the upper left, darker towards the lower right */
        const lit = Math.max(0, Math.min(1, 0.42 - s * 0.4 + rnd() * 0.28 + t * 0.12));
        const color = mix([17, 66, 60], [52, 128, 96], lit);
        const snow = rnd() < 0.62 ? 0.5 + rnd() * 0.4 : 0;
        bough(g, rnd, x + s * len * 0.12, y - len * 0.1, x1, y1, size, color, snow);
      });
    }

    /* upright shoots at the tip */
    for (let i = 0; i < 5; i++) {
      const s = (i - 2) / 2;
      bough(g, rnd, x, heightAt(0.95), x + s * r * 0.06, heightAt(1.02) + Math.abs(s) * h * 0.03,
        h * 0.016, [44, 116, 88], 0.5);
    }

    drawWires(g);
    drawBalls(g);
  }

  /* fairy lights hang in rising loops around the visible side */
  function strand(k, u) {
    const t0 = 0.045 + k * 0.128;
    const t = t0 + 0.085 * u;
    const a = -Math.PI / 2 + Math.PI * u;
    const rad = radiusAt(t) * 0.97;
    return {
      x: tree.x + Math.sin(a) * rad,
      y: heightAt(t) + rad * (0.16 + 0.24 * Math.cos(a)),
      t
    };
  }

  const STRANDS = 7;

  function drawWires(g) {
    g.strokeStyle = 'rgba(8, 30, 32, 0.75)';
    g.lineWidth = Math.max(0.8, tree.h * 0.0022);
    for (let k = 0; k < STRANDS; k++) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const p = strand(k, i / 40);
        g.lineTo(p.x, p.y);
      }
      g.stroke();
    }
  }

  function buildBulbs() {
    const rnd = seeded(21);
    bulbs = [];
    for (let k = 0; k < STRANDS; k++) {
      const count = Math.max(5, Math.round(19 * (1 - k / STRANDS * 0.82)));
      for (let i = 0; i < count; i++) {
        /* even spacing on screen rather than by angle */
        const u = 0.5 + Math.asin(((i + 0.5) / count) * 2 - 1) / Math.PI;
        const p = strand(k, u);
        bulbs.push({
          x: p.x,
          y: p.y + tree.h * 0.004,
          at: (k + u) / STRANDS,
          phase: rnd() * TAU,
          size: 0.85 + rnd() * 0.35
        });
      }
    }
  }

  function drawBalls(g) {
    const rnd = seeded(33);
    for (let k = 0; k < STRANDS - 1; k++) {
      const count = 6 - Math.floor(k * 0.8);
      for (let i = 0; i < count; i++) {
        const side = ((i + 0.5 + (k % 2 ? 0.22 : -0.22)) / count) * 2 - 1;
        const t = 0.1 + k * 0.128 + 0.04 * side;
        const rad = radiusAt(t) * 0.86;
        const x = tree.x + side * rad;
        const y = heightAt(t) + rad * (0.16 + 0.24 * Math.sqrt(1 - side * side));
        ball(g, x, y, tree.h * (0.0195 - 0.0065 * t) * (0.9 + rnd() * 0.25), BALL_COLORS[(i + k * 2) % 3]);
      }
    }
  }

  function ball(g, x, y, r, c) {
    g.save();
    g.shadowColor = 'rgba(2, 16, 22, 0.6)';
    g.shadowBlur = r * 0.9 * dpr;
    g.shadowOffsetY = r * 0.35 * dpr;
    const body = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    body.addColorStop(0, c.light);
    body.addColorStop(0.42, c.base);
    body.addColorStop(1, c.dark);
    g.fillStyle = body;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.restore();

    g.fillStyle = '#d9b45c';
    g.fillRect(x - r * 0.22, y - r * 1.24, r * 0.44, r * 0.32);
    /* window reflection and a rim of bounced light */
    g.fillStyle = 'rgba(255, 255, 255, 0.8)';
    g.beginPath();
    g.ellipse(x - r * 0.36, y - r * 0.42, r * 0.2, r * 0.12, -0.7, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255, 226, 180, 0.4)';
    g.lineWidth = r * 0.09;
    g.beginPath();
    g.arc(x, y, r * 0.84, 0.35, 1.45);
    g.stroke();
  }

  function drawGifts(g) {
    const s = tree.h;
    const y = tree.base + s * 0.058;
    gift(g, tree.x - s * 0.225, y - s * 0.012, s * 0.1, s * 0.085, '#e9dfcf', '#b92f3f');
    gift(g, tree.x + s * 0.2, y - s * 0.014, s * 0.115, s * 0.075, '#a62a3b', '#f0cf86');
    gift(g, tree.x - s * 0.125, y + s * 0.006, s * 0.085, s * 0.062, '#28605a', '#f0cf86');
    gift(g, tree.x + s * 0.105, y + s * 0.01, s * 0.075, s * 0.07, '#e2b65a', '#fff4df');
  }

  /* (x, y) is the middle of the bottom edge */
  function gift(g, x, y, w, h, paper, ribbon) {
    g.fillStyle = 'rgba(62, 66, 120, 0.28)';
    g.beginPath();
    g.ellipse(x + w * 0.05, y, w * 0.62, h * 0.12, 0, 0, TAU);
    g.fill();

    g.fillStyle = paper;
    g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = ribbon;
    g.fillRect(x - w * 0.08, y - h, w * 0.16, h);
    const shade = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    shade.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    shade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(20, 10, 40, 0.3)');
    g.fillStyle = shade;
    g.fillRect(x - w / 2, y - h, w, h);

    const lid = h * 0.24;
    g.fillStyle = 'rgba(20, 10, 40, 0.22)';
    g.fillRect(x - w / 2, y - h + lid * 0.7, w, lid * 0.3);
    g.fillStyle = paper;
    g.fillRect(x - w * 0.54, y - h - lid * 0.3, w * 1.08, lid);
    g.fillStyle = 'rgba(255, 255, 255, 0.14)';
    g.fillRect(x - w * 0.54, y - h - lid * 0.3, w * 1.08, lid);
    g.fillStyle = ribbon;
    g.fillRect(x - w * 0.08, y - h - lid * 0.3, w * 0.16, lid);

    const top = y - h - lid * 0.3;
    [-1, 1].forEach(side => {
      g.beginPath();
      g.moveTo(x, top);
      g.bezierCurveTo(x + side * w * 0.08, top - w * 0.32, x + side * w * 0.42, top - w * 0.3, x + side * w * 0.34, top - w * 0.08);
      g.quadraticCurveTo(x + side * w * 0.2, top + w * 0.02, x, top);
      g.fill();
    });
    g.fillStyle = 'rgba(40, 10, 30, 0.25)';
    g.beginPath();
    g.ellipse(x, top - w * 0.025, w * 0.065, w * 0.05, 0, 0, TAU);
    g.fill();
  }

  /* ---------- moving parts ---------- */

  function buildGlow() {
    const size = 128;
    warmGlow = document.createElement('canvas');
    warmGlow.width = warmGlow.height = size;
    const g = warmGlow.getContext('2d');
    const fill = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    fill.addColorStop(0, 'rgba(255, 214, 130, 1)');
    fill.addColorStop(0.14, 'rgba(255, 196, 104, 0.55)');
    fill.addColorStop(0.42, 'rgba(255, 170, 84, 0.15)');
    fill.addColorStop(1, 'rgba(255, 150, 70, 0)');
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
  }

  function glow(x, y, r, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(warmGlow, x - r, y - r, r * 2, r * 2);
  }

  function drawBulbs(progress, time) {
    const r = tree.h * 0.0056;
    ctx.globalCompositeOperation = 'lighter';
    bulbs.forEach(b => {
      b.lit = Math.max(0, Math.min(1, (progress - b.at) * 9));
      if (b.lit === 0) return;
      const twinkle = 0.78 + 0.22 * Math.sin(time * 1.7 + b.phase);
      glow(b.x, b.y, r * 9 * b.size, b.lit * twinkle * 0.8);
    });
    ctx.globalCompositeOperation = 'source-over';
    bulbs.forEach(b => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = b.lit > 0.5 ? '#fff3cf' : '#8d8a78';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, r * 0.8 * b.size, r * b.size, 0, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function starShape(x, y, outer, inner, points, turn) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = turn + i * Math.PI / points;
      const d = i % 2 ? inner : outer;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
  }

  function drawStar(lit, time) {
    const x = tree.x;
    const r = tree.h * 0.047;
    const y = heightAt(1) - r * 1.15;
    const pulse = 1 + 0.05 * Math.sin(time * 1.6);

    if (lit > 0) {
      ctx.globalCompositeOperation = 'lighter';
      glow(x, y, tree.h * 0.27 * pulse, lit * 0.75);
      ctx.fillStyle = '#ffd98c';
      ctx.globalAlpha = lit * 0.3;
      starShape(x, y, r * 2.9 * pulse, r * 0.16, 4, -Math.PI / 2);
      ctx.fill();
      ctx.globalAlpha = lit * 0.2;
      starShape(x, y, r * 1.9 * pulse, r * 0.14, 4, -Math.PI / 4);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    /* faceted: each point has a bright and a shaded half */
    for (let i = 0; i < 10; i++) {
      const tip = -Math.PI / 2 + Math.floor((i + 1) / 2) * TAU / 5;
      const dent = tip + (i % 2 ? -1 : 1) * Math.PI / 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(tip) * r, y + Math.sin(tip) * r);
      ctx.lineTo(x + Math.cos(dent) * r * 0.46, y + Math.sin(dent) * r * 0.46);
      ctx.closePath();
      ctx.lineWidth = 0.6;
      ctx.lineJoin = 'round';
      const bright = i % 2 === 1;
      ctx.fillStyle = ctx.strokeStyle = bright ? '#a39a92' : '#7b7480';
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = lit;
      ctx.fillStyle = ctx.strokeStyle = bright ? '#fff0b8' : '#f5bd4f';
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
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
    const elapsed = still ? Infinity : (now - start) / 1000 - 0.5;
    const progress = Math.min(1.2, Math.max(0, elapsed / LIGHTING_SECONDS) * 1.2);
    const starLit = Math.max(0, Math.min(1, elapsed - LIGHTING_SECONDS + 0.2));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSnow(time, false);
    /* the lit tree warms the air behind it and the snow below */
    ctx.globalCompositeOperation = 'lighter';
    glow(tree.x, tree.base - tree.h * 0.4, tree.h * 0.85, Math.min(1, progress) * 0.4);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(treeLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBulbs(progress, time);
    drawStar(starLit, time);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(giftLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

    const h = Math.min(H * 0.64, W * 1.2);
    tree = { x: W / 2, base: H * 0.9, h, r: h * 0.35 };
    back = layer(drawBackground);
    treeLayer = layer(drawTree);
    giftLayer = layer(drawGifts);
    buildBulbs();

    const rnd = seeded(99);
    flakes = Array.from({ length: Math.round(Math.min(220, W * H / 5200)) }, () => ({
      x: rnd(), y: rnd(), depth: rnd(), phase: rnd() * TAU
    }));
    return true;
  }

  buildGlow();
  resize();
  requestAnimationFrame(render);
  new ResizeObserver(() => {
    if (resize() && still) requestAnimationFrame(render);
  }).observe(root);
  root.addEventListener('click', () => { start = null; });
})();
