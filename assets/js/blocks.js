/*
 * The home page: a field of plain blocks that rises and sinks like slow waves. The pointer leaves ripples on it,
 * and a click makes a big one. Around a festival a few small things stand on it, they hop when the pointer passes.
 */
(() => {
  const canvas = document.querySelector('#blocks canvas');
  const g = canvas.getContext('2d');
  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const LOOK = {
    light: {
      low: [233, 236, 239], high: [255, 255, 255], deep: [204, 212, 220], left: ['#e4e8eb', '#c9d0d6'], right: ['#d2d8dd', '#aeb8c1'],
      line: 'rgba(36,48,60,.12)', shade: 'rgba(36,50,64,.05)', edge: 'rgba(255,255,255,.95)'
    },
    dark: {
      low: [25, 29, 33], high: [52, 58, 64], deep: [12, 14, 16], left: ['#2b3136', '#15181b'], right: ['#1f2428', '#0c0e10'],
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
  let W, H, S, cells, known, size, begin, last = 0;
  let pointer = null; /* the place of the mouse, all places are counted in blocks: { i, j, thing } */
  let trail = []; /* its way since the last picture, in short steps: [i, j, length] */
  let ran = 0; /* the way since the last drop */
  let ripples = []; /* { i, j, force, age } */
  let busy = -1e4; /* the time of the last touch */

  const clamp = (v, max = 1) => Math.min(max, Math.max(0, v));
  const mix = (a, b, v) => a.map((c, n) => c + (b[n] - c) * v);
  const smooth = (a, b, v) => {
    v = clamp((v - a) / (b - a));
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

    const far = Math.ceil(W / S / 2 + H / S) + 2;
    known = {};
    cells = [];
    for (let i = -far; i <= far; i++) {
      for (let j = -far; j <= far; j++) {
        const x = (i - j) * S, y = (i + j) * S / 2, d = Math.hypot(x / (W / 2), y / (H / 2));
        if (d < 1.06) {
          cells.push(known[[i, j]] = { i, j, x, y, h: 0, ripple: 0, wave: 1 - smooth(0.3, 0.98, d), seen: 1 - smooth(0.62, 1.04, d) });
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
      c.thing = { name, wide: wide * S * 1.15, hop: 1 };
      if (!pictures[name]) {
        pictures[name] = Object.assign(new Image(), { src: `${canvas.dataset.festival}${root.dataset.festival}/${name}.svg` });
        pictures[name].onload = redraw;
      }
    });
  }

  const drop = (i, j, force) => ripples.push({ i, j, force, age: 0 });

  const thingOn = (i, j) => (known[[Math.round(i), Math.round(j)]] || {}).thing;
  const startle = thing => { if (thing && thing.hop > 0.9) thing.hop = 0; };
  /* the corner and the size of its picture, seen from the middle of its block */
  const frameOf = ({ name, wide }) => {
    const [tall, x, y] = SHAPES[name.split('-')[0]];
    return [-wide * x, -wide * y, wide, wide * tall];
  };

  /* `dt` seconds go by */
  function move(dt, t, grown) {
    for (const [i, j, length] of trail) {
      ran += length;
      if (ran > 0.9) {
        ran = 0;
        drop(i, j, 0.3);
      }
      startle(thingOn(i, j));
    }
    trail = [];
    ripples = ripples.filter(r => (r.age += dt) < 2.4).slice(-240);

    for (const c of cells) {
      /* a drop makes a ring: a crest between two troughs, it runs outwards and gets lower */
      c.ripple = 0;
      for (const r of ripples) {
        const x = (Math.sqrt((c.i - r.i) ** 2 + (c.j - r.j) ** 2) - r.age * 7) / 1.15;
        if (Math.abs(x) < 4) c.ripple += r.force * (1 - x * x) * Math.exp(-x * x / 2 - r.age / 0.85) * clamp(r.age / 0.08);
      }
      /* where many crests meet they do not pile up to towers, 2.4 blocks are the limit */
      if (c.ripple > 1.2) c.ripple = 2.4 - 1.2 * Math.exp(1 - c.ripple / 1.2);

      if (c.thing && c.thing.hop < 1) {
        const flying = c.thing.hop < 0.8;
        c.thing.hop += dt * 2;
        if (flying && c.thing.hop >= 0.8) drop(c.i, c.j, 0.35); /* it lands */
      }
      c.h = c.wave * grown * S * (0.86 + c.ripple
        + 0.6 * Math.sin(c.i * 0.62 + t * 0.5) * Math.cos(c.j * 0.52 - t * 0.38)
        + 0.42 * Math.sin((c.i + c.j) * 0.36 - t * 0.55));
    }
  }

  function shape(color, ...p) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function draw(grown) {
    const look = LOOK[root.dataset.mode === 'dark' ? 'dark' : 'light'], half = S / 2;
    const sides = [look.left, look.right].map(([a, b]) => {
      const fill = g.createLinearGradient(0, 0, 0, S * 1.9);
      fill.addColorStop(0, a);
      fill.addColorStop(1, b);
      return fill;
    });

    g.clearRect(0, 0, W, H);
    g.lineWidth = 1;
    g.lineJoin = 'round';

    for (const c of cells) {
      const [upLeft, upRight, right, left] = c.near;
      const level = mix(look.low, look.high, clamp(c.h / S / 1.7));
      const top = mix(level, c.ripple < 0 ? look.deep : look.high, clamp(Math.abs(c.ripple) * 1.5, 0.85));
      const dl = c.h - left.h, dr = c.h - right.h; /* what is seen of the sides */
      g.save();
      g.globalAlpha = c.seen;
      g.translate(W / 2 + c.x, H / 2 + c.y - c.h);
      if (dl > 0.3) shape(sides[0], -S, 0, 0, half, 0, half + dl, -S, dl);
      if (dr > 0.3) shape(sides[1], S, 0, 0, half, 0, half + dr, S, dr);
      shape(`rgb(${top.map(Math.round)})`, 0, -half, S, 0, 0, half, -S, 0);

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

      if (c.thing) {
        g.globalAlpha = c.seen * grown;
        put(c.thing, (1 - grown) * 30);
      }
      g.restore();
    }
  }

  /* it crouches, flies and lands while `hop` goes from 0 to 1 */
  function put(thing, high) {
    const picture = pictures[thing.name];
    if (!picture.complete || !picture.naturalWidth) return;
    const hop = clamp(thing.hop), way = clamp((hop - 0.16) / 0.64);
    let flat;
    if (hop < 0.16) flat = 0.16 * Math.sin(hop / 0.16 * Math.PI / 2);
    else if (hop < 0.28) flat = 0.16 - 0.26 * (hop - 0.16) / 0.12;
    else if (hop < 0.8) flat = -0.1 + 0.1 * (hop - 0.28) / 0.52;
    else flat = 0.15 * Math.sin((hop - 0.8) / 0.2 * Math.PI);
    g.translate(0, -high - 4 * way * (1 - way) * S * 0.95);
    g.scale(1 + flat, 1 - flat);
    g.drawImage(picture, ...frameOf(thing));
  }

  function frame(now) {
    if (canvas.clientWidth + 'x' + canvas.clientHeight !== size) layout();
    if (!W) return; /* hidden by the search results */
    const grown = still.matches ? 1 : smooth(0, 1800, now - begin);
    move(clamp((now - last) / 1000, 0.05), still.matches ? 0 : now / 1000, grown);
    draw(grown);
  }

  function loop(now) {
    begin = begin || now;
    if (now - last > 24 || now - busy < 2500) { /* slow waves do not need more than 40 pictures a second, ripples do */
      frame(now);
      last = now;
    }
    if (!still.matches) requestAnimationFrame(loop);
  }

  /* the block that is seen at a place in the window, and the thing there */
  function find(e) {
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left - W / 2, y = e.clientY - box.top - H / 2;
    let high = S * 0.86;
    for (let n = cells.length - 1; n >= 0; n--) { /* the first one from the front */
      const c = cells[n];
      if (Math.abs(x - c.x) / S + Math.abs(y - c.y + c.h) / (S / 2) <= 1) {
        high = c.h;
        break;
      }
    }
    const i = (x / S + (y + high) / S * 2) / 2, j = ((y + high) / S * 2 - x / S) / 2;
    const owner = cells.find(c => { /* a picture is higher than its block */
      if (!c.thing) return false;
      const [left, up, wide, tall] = frameOf(c.thing), dx = x - c.x - left, dy = y - c.y + c.h - up;
      return dx >= 0 && dx <= wide && dy >= 0 && dy <= tall;
    });
    return { i, j, thing: owner ? owner.thing : thingOn(i, j) };
  }

  const free = e => W && !still.matches && !e.target.closest('a, button, input, #sidebar, #topbar-wrapper, #mask');

  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const old = pointer;
    pointer = free(e) ? find(e) : null;
    if (!old || !pointer) return;
    busy = performance.now();
    startle(pointer.thing);
    const di = pointer.i - old.i, dj = pointer.j - old.j, way = Math.hypot(di, dj), steps = Math.min(40, Math.ceil(way / 0.3));
    for (let n = 1; n <= steps; n++) {
      trail.push([old.i + di * n / steps, old.j + dj * n / steps, Math.min(way, 6) / steps]);
    }
  }, { passive: true });
  root.addEventListener('pointerleave', () => { pointer = null; });

  window.addEventListener('pointerdown', e => {
    if (e.button || !free(e)) return;
    const { i, j, thing } = find(e);
    busy = performance.now();
    drop(i, j, 1.5);
    startle(thing);
  });

  /* without motion there is only one picture, draw it again when something has changed */
  const redraw = () => still.matches && frame(0);
  window.addEventListener('resize', redraw);
  new MutationObserver(redraw).observe(root, { attributeFilter: ['data-mode'] });

  requestAnimationFrame(loop);
})();
