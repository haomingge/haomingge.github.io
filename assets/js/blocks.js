/*
 * The home page: a field of plain blocks that rises and sinks like slow waves, and a bit more under the pointer.
 * Around a festival a few small things stand on it.
 */
(() => {
  const canvas = document.querySelector('#blocks canvas');
  const g = canvas.getContext('2d');
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const LOOK = {
    light: {
      low: [233, 236, 239], high: [255, 255, 255], left: ['#e4e8eb', '#c9d0d6'], right: ['#d2d8dd', '#aeb8c1'],
      line: 'rgba(36,48,60,.12)', shade: 'rgba(36,50,64,.05)', edge: 'rgba(255,255,255,.95)'
    },
    dark: {
      low: [25, 29, 33], high: [52, 58, 64], left: ['#2b3136', '#15181b'], right: ['#1f2428', '#0c0e10'],
      line: 'rgba(255,255,255,.06)', shade: 'rgba(0,0,0,.14)', edge: 'rgba(255,255,255,.13)'
    }
  };

  /* what stands where, counted in blocks from the middle; the size is in blocks as well */
  const THINGS = {
    christmas: [
      [-3, 1, 'tree', 1.3], [5, 0, 'tree', 1], [-1, -4, 'hat', 1.05],
      [2, -2, 'gift-red', 1.05], [-4, 5, 'gift-red', 0.85],
      [1, 3, 'gift-green', 1], [6, 4, 'gift-green', 0.85],
      [3, -3, 'gift-white', 0.8], [-5, -2, 'gift-white', 0.9]
    ]
  };
  /* the height of a picture, and where it touches the ground, for a width of 1 */
  const SHAPES = { gift: [1, 0.5, 0.76], tree: [1.3, 0.5, 1.06], hat: [0.78, 0.48, 0.64] };

  const pictures = {};
  const pointer = [1e3, 1e3]; /* the block under it */
  let W, H, S, cells, size, begin, last = 0;

  const smooth = (a, b, v) => {
    v = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return v * v * (3 - 2 * v);
  };

  function layout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    size = W + 'x' + H;
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    S = Math.min(56, Math.max(33, W / 24)); /* half the width of a block */

    const known = {}, far = Math.ceil(W / S / 2 + H / S) + 2;
    cells = [];
    for (let i = -far; i <= far; i++) {
      for (let j = -far; j <= far; j++) {
        const x = (i - j) * S, y = (i + j) * S / 2, d = Math.hypot(x / (W / 2), y / (H / 2));
        if (d < 1.06) {
          cells.push(known[[i, j]] = { i, j, x, y, h: 0, up: 0, wave: 1 - smooth(0.3, 0.98, d), seen: 1 - smooth(0.62, 1.04, d) });
        }
      }
    }
    cells.sort((a, b) => a.i + a.j - b.i - b.j); /* from the back to the front */
    cells.forEach(c => {
      c.near = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([i, j]) => known[[c.i + i, c.j + j]] || { h: 0 });
    });

    (THINGS[root.dataset.festival] || []).forEach(([i, j, name, wide]) => {
      const c = known[[i, j]];
      if (!c || c.seen < 0.7) return;
      c.thing = { name, wide: wide * S * 1.15 };
      if (!pictures[name]) {
        pictures[name] = Object.assign(new Image(), { src: `${canvas.dataset.festival}${root.dataset.festival}/${name}.svg` });
        pictures[name].onload = () => still.matches && draw(0);
      }
    });
  }

  function shape(color, ...p) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function draw(now) {
    if (canvas.clientWidth + 'x' + canvas.clientHeight !== size) layout();
    if (!W) return; /* hidden by the search results */

    const look = LOOK[root.dataset.mode === 'dark' ? 'dark' : 'light'];
    const t = now / 1000, half = S / 2;
    const grown = still.matches ? 1 : smooth(0, 1800, now - begin);
    const sides = [look.left, look.right].map(([a, b]) => {
      const fill = g.createLinearGradient(0, 0, 0, S * 1.9);
      fill.addColorStop(0, a);
      fill.addColorStop(1, b);
      return fill;
    });

    cells.forEach(c => {
      const near = Math.exp(-((c.i - pointer[0]) ** 2 + (c.j - pointer[1]) ** 2) / 3.2);
      c.up += (near - c.up) * 0.07;
      c.h = c.wave * grown * S * (0.86 + 0.6 * c.up
        + 0.6 * Math.sin(c.i * 0.62 + t * 0.5) * Math.cos(c.j * 0.52 - t * 0.38)
        + 0.42 * Math.sin((c.i + c.j) * 0.36 - t * 0.55));
    });

    g.clearRect(0, 0, W, H);
    g.lineWidth = 1;
    g.lineJoin = 'round';

    for (const c of cells) {
      const [upLeft, upRight, right, left] = c.near;
      const bright = Math.min(1, Math.max(0, c.h / S / 1.7));
      const dl = c.h - left.h, dr = c.h - right.h; /* what is seen of the sides */
      g.save();
      g.globalAlpha = c.seen;
      g.translate(W / 2 + c.x, H / 2 + c.y - c.h);
      if (dl > 0.3) shape(sides[0], -S, 0, 0, half, 0, half + dl, -S, dl);
      if (dr > 0.3) shape(sides[1], S, 0, 0, half, 0, half + dr, S, dr);
      shape(`rgb(${look.low.map((v, n) => Math.round(v + (look.high[n] - v) * bright))})`, 0, -half, S, 0, 0, half, -S, 0);

      /* the shadow of the higher ones behind it */
      const a = upLeft.h - c.h, b = upRight.h - c.h;
      if (a > 1) {
        for (const w of [1, 0.66, 0.33]) {
          const v = Math.min(0.62, a / S * 0.8) * w;
          shape(look.shade, 0, -half, -S, 0, -S + S * v, half * v, S * v, -half + half * v);
        }
      }
      if (b > 1) {
        for (const w of [1, 0.5]) {
          const v = Math.min(0.34, b / S * 0.5) * w;
          shape(look.shade, 0, -half, S, 0, S - S * v, half * v, -S * v, -half + half * v);
        }
      }

      g.beginPath();
      g.moveTo(-S, 0);
      g.lineTo(0, -half);
      g.lineTo(S, 0);
      g.lineTo(0, half);
      g.closePath();
      g.strokeStyle = look.line;
      g.stroke();
      if (dl > 1 || dr > 1) { /* light on the edge */
        g.beginPath();
        g.moveTo(-S + 1, 0.4);
        g.lineTo(0, half - 0.6);
        g.lineTo(S - 1, 0.4);
        g.strokeStyle = look.edge;
        g.stroke();
      }

      const picture = c.thing && pictures[c.thing.name];
      if (picture && picture.complete && picture.naturalWidth) {
        const w = c.thing.wide, [tall, x, y] = SHAPES[c.thing.name.split('-')[0]];
        g.globalAlpha = c.seen * grown;
        g.drawImage(picture, -w * x, -w * y - (1 - grown) * 30, w, w * tall);
      }
      g.restore();
    }
  }

  function loop(now) {
    begin = begin || now;
    if (now - last > 24) { /* slow waves do not need more than 40 pictures a second */
      last = now;
      draw(now);
    }
    if (!still.matches) requestAnimationFrame(loop);
  }

  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !W) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left - W / 2) / S, y = (e.clientY - box.top - H / 2 + S * 0.6) / S * 2;
    pointer[0] = (x + y) / 2;
    pointer[1] = (y - x) / 2;
  }, { passive: true });
  root.addEventListener('pointerleave', () => pointer.fill(1e3));

  /* without motion there is only one picture, draw it again when something has changed */
  const redraw = () => still.matches && draw(0);
  window.addEventListener('resize', redraw);
  new MutationObserver(redraw).observe(root, { attributeFilter: ['data-mode'] });

  requestAnimationFrame(loop);
})();
