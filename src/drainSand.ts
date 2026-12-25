import sandTexture from './sand-grain.svg';

// A fixed-step height field keeps the work proportional to the tray width.
// Each column holds a depth of sand in pixels, measured up from the floor.
export function drainSand(surface: HTMLElement, canvas: HTMLCanvasElement,
  ready: () => boolean, complete: () => void) {
  const ctx = canvas.getContext('2d');
  if (!ctx) { complete(); return; }
  const w = canvas.width = Math.min(1440, canvas.clientWidth || 1);
  const h = canvas.height = Math.min(960, canvas.clientHeight || 1);
  const count = Math.ceil(w / 4);
  const dx = w / count;
  const depth = new Float32Array(count).fill(h);
  const rate = new Float32Array(count);
  const texture = new Image();
  texture.src = sandTexture;
  let pattern: CanvasPattern | null = null;

  // Narrow, unevenly spaced outlets start faster than the packed areas.
  for (let i = 0; i < count;) {
    const span = Math.ceil((85 + Math.random() * 210) / dx);
    const center = .25 + Math.random() * .5;
    const strength = .38 + Math.random() * .52;
    for (let j = 0; j < span && i < count; j++, i++) {
      const distance = Math.abs(j / span - center);
      rate[i] = .49 + Math.max(0, 1 - distance * 3) * strength + Math.random() * .12;
    }
  }

  const step = 1 / 90;
  let t = 0, remaining = h;
  function advance(loaded: boolean) {
    t += step;
    const floor = loaded ? 0 : h * .12;
    const speed = Math.min(1, t * 5) * h * step;
    remaining = 0;
    for (let i = 0; i < count; i++) {
      depth[i] = Math.max(floor, depth[i] - speed * (rate[i] + Math.max(0, t - 1) * 2));
      remaining = Math.max(remaining, depth[i]);
    }
    // Static friction holds shallow slopes. Above roughly 34 degrees,
    // transfer material downhill in alternating sweeps without adding mass.
    for (let pass = 0; pass < 6; pass++) {
      for (let k = 1; k < count; k++) {
        const i = pass % 2 ? count - k : k;
        const delta = depth[i] - depth[i - 1];
        if (Math.abs(delta) <= dx * .67) continue;
        const slide = (delta - Math.sign(delta) * dx * .54) * .5;
        depth[i] -= slide;
        depth[i - 1] += slide;
      }
    }
  }

  const grains = Array.from({ length: Math.min(w, 900) }, () => ({
    x: Math.random() * w, offset: Math.random(), drift: Math.random() - .5,
    size: .7 + Math.random() * 1.5, shade: Math.random() > .5 ? '#a97942' : '#f8dea7',
  }));
  let frame = 0, last = performance.now(), elapsed = 0;
  const draw = (now: number) => {
    const loaded = ready();
    if (t >= 1.35 && !loaded) {
      // Hold the final layer without repainting while the module loads.
      last = now;
      frame = requestAnimationFrame(draw);
      return;
    }
    elapsed += Math.min(.08, (now - last) / 1000);
    last = now;
    while (elapsed >= step && (t < 1.35 || loaded)) {
      advance(loaded);
      elapsed -= step;
    }
    if (!remaining) { complete(); return; }
    if (t >= 1.35 && !loaded) elapsed = 0;
    if (!pattern && texture.naturalWidth) pattern = ctx.createPattern(texture, 'repeat');
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < count; i++) {
      const y = h - depth[i];
      ctx.lineTo(i * dx, y);
      ctx.lineTo((i + .5) * dx, y - (depth[i] ? Math.random() * 1.4 : 0));
    }
    ctx.lineTo(w, h - depth[count - 1]);
    ctx.lineTo(w, h);
    ctx.save();
    ctx.translate(0, Math.round(h * t * .45));
    ctx.fillStyle = pattern || '#dfc18d';
    ctx.fill();
    ctx.restore();
    if (!surface.style.visibility) surface.style.visibility = 'hidden';

    // Shed grains from the exposed slope. Short trails accelerate downward
    // and disappear into the bed without bouncing back above it.
    for (const grain of grains) {
      const i = Math.floor(grain.x / dx);
      if (!depth[i]) continue;
      const age = (grain.offset + t * (3 + rate[i])) % 1;
      const y = h - depth[i] - (1 - age * age) * rate[i] * 24 * grain.offset;
      ctx.fillStyle = grain.shade;
      ctx.fillRect(grain.x + grain.drift * age * 10, y, grain.size, grain.size);
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    surface.style.visibility = '';
  };
}
