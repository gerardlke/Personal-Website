import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useProjectMagnet } from './useProjectMagnet';
import { projects } from './content';
import { ProjectCardMedia } from './ProjectCardMedia';
import { PoolBuoy } from './PoolBuoy';
import { resolvePoolContact } from './poolPhysics';
import { PoolRipples } from './PoolRipples';
import { asset } from './assets';

export const projectTone = (index: number) => ({ '--project-tone': `var(--project-${projects[index].id})` } as CSSProperties);
type Pose = { x: number; y: number; w: number; h: number; angle: number };
type Body = Pose & { settling: number; waddle: number; velocity: Pose; heading: number; turnAt: number; course: number; rippleAt: number };
const zero = (): Pose => ({ x: 0, y: 0, w: 0, h: 0, angle: 0 });
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const wrap = (v: number, width: number) => ((v % width) + width) % width;
const distance = (v: number, width: number) => wrap(v + width / 2, width) - width / 2;

const objects = [
  ...projects.map(project => ({ id: project.id, name: project.name, project, kind: 'project' })),
  { id: 'passion', name: 'Coming soon', project: null, kind: 'draft' },
  { id: 'duck', name: 'Duck', project: null, kind: 'duck' },
  { id: 'ring', name: 'Rainbow buoy', project: null, kind: 'rainbow' },
  { id: 'red-buoy', name: 'Red and white buoy', project: null, kind: 'red' },
  { id: 'orange-buoy', name: 'Orange buoy', project: null, kind: 'orange' },
  { id: 'duck-medium', name: 'Medium duck', project: null, kind: 'duck' },
  { id: 'duck-small', name: 'Small duck', project: null, kind: 'duck' },
];

const cardCount = projects.length + 1;
const category = (i: number) => i === projects.length ? 'Passion' : i < 2 ? 'Projects' : 'Hackathons';
const cardScale = (i: number) => i === projects.length ? .9 : i < 2 ? 1 : .88;

/** Shared physical bodies on a horizontal cylinder; edge copies share the exact pose. */
export function FloatingProjectCards({ reduced, suspended, onOpen }: {
  reduced: boolean; suspended: boolean; onOpen: (index: number, trigger: HTMLButtonElement) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const elements = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const positions = useRef<{ x: number; y: number }[]>([]);
  const bounds = useRef({ w: 1, h: 1 });
  const headingBottom = useRef(20);
  const entered = useRef(false), visible = useRef(false);
  const hovered = useRef<number | null>(null), focused = useRef<number | null>(null);
  const wake = useRef(() => {});
  const drag = useRef<{ index: number; started: number; startX: number; startY: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [quacks, setQuacks] = useState<Record<number, { text: string; size: number; sleeping?: boolean; fading?: boolean }>>({});
  const restingDucks = useRef(new Set<number>());
  const sleepPhase = useRef<Record<number, 'tired' | 'sleep' | 'waking' | 'fading'>>({});
  const napCountdown = useRef<Record<number, number>>({});
  const quackAnchors = useRef<Record<number, HTMLSpanElement | null>>({});
  const quackTimers = useRef<Record<number, number>>({});
  const pickupTimer = useRef(0);
  useEffect(() => () => { clearTimeout(pickupTimer.current); Object.values(quackTimers.current).forEach(clearTimeout); }, []);
  function showQuack(index: number, quack: { text: string; size: number }, duration = 1500) {
    clearTimeout(quackTimers.current[index]);
    setQuacks(current => ({ ...current, [index]: quack }));
    quackTimers.current[index] = window.setTimeout(() => setQuacks(current => { const next = { ...current }; delete next[index]; return next; }), duration);
  }
  function clearSleep(index: number) {
    clearTimeout(quackTimers.current[index]);
    restingDucks.current.delete(index);
    delete sleepPhase.current[index];
    napCountdown.current[index] = 35 + Math.random() * 55;
    setQuacks(current => { const next = { ...current }; delete next[index]; return next; });
    wake.current();
  }
  function fadeSleep(index: number) {
    if (sleepPhase.current[index] === 'tired') return;
    clearTimeout(quackTimers.current[index]);
    sleepPhase.current[index] = 'fading';
    setQuacks(current => ({ ...current, [index]: { text: '', size: 12, sleeping: true, fading: true } }));
    quackTimers.current[index] = window.setTimeout(() => clearSleep(index), 2400);
  }
  function sleepDuck(index: number) {
    restingDucks.current.add(index);
    sleepPhase.current[index] = 'sleep';
    const body = bodies.current[index];
    body.waddle = 0; body.velocity.x = -7; body.velocity.y = 0;
    clearTimeout(quackTimers.current[index]);
    setQuacks(current => ({ ...current, [index]: { text: '', size: 12, sleeping: true } }));
    wake.current();
  }
  function wakeDuck(index: number) {
    if (sleepPhase.current[index] === 'tired') return;
    clearTimeout(quackTimers.current[index]);
    sleepPhase.current[index] = 'waking';
    setQuacks(current => ({ ...current, [index]: { text: '', size: 12, sleeping: true, fading: true } }));
    quackTimers.current[index] = window.setTimeout(() => {
      clearSleep(index);
      if (drag.current?.index === index) {
        drag.current.started = performance.now();
        pickupQuacks(index);
      }
    }, 1200);
  }
  function tireDuck(index: number) {
    if (restingDucks.current.has(index)) return;
    restingDucks.current.add(index);
    sleepPhase.current[index] = 'tired';
    if (drag.current?.index === index) clearTimeout(pickupTimer.current);
    clearTimeout(quackTimers.current[index]);
    bodies.current[index].waddle = 0;
    setQuacks(current => ({ ...current, [index]: { text: "ok I'm tired.", size: 12 } }));
    announce("ok I'm tired.");
    quackTimers.current[index] = window.setTimeout(() => {
      sleepDuck(index);
      if (drag.current?.index !== index) fadeSleep(index);
    }, 8000);
  }
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!visible.current || document.hidden || settings.current.suspended) return;
      objects.forEach((object, i) => {
        if (object.kind !== 'duck' || !bodies.current[i] || restingDucks.current.has(i) || drag.current?.index === i || focused.current === i) return;
        napCountdown.current[i] = (napCountdown.current[i] ?? 35 + Math.random() * 55) - 1;
        if (napCountdown.current[i] > 0) return;
        sleepDuck(i);
        quackTimers.current[i] = window.setTimeout(() => fadeSleep(i), 12000 + Math.random() * 14000);
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  useLayoutEffect(() => {
    if (!Object.keys(quacks).length) return;
    let frame = 0;
    const positionBubbles = () => {
      const field = stage.current?.getBoundingClientRect();
      if (!field) return;
      Object.keys(quacks).forEach(key => {
        const i = Number(key), body = bodies.current[i], anchor = quackAnchors.current[i];
        const face = elements.current[i * 3 + 1]?.querySelector('button');
        const img = face?.querySelector('img');
        if (!body || !anchor || !face || !img) return;
        const bubble = anchor.querySelector('.duck-quack');
        if (!restingDucks.current.has(i) && bubble && bubble.getBoundingClientRect().height >= innerHeight) tireDuck(i);
        // Follow the beak through the artwork's roll, pickup lift and body rotation.
        const imageHeight = Math.min(body.h, body.w * img.naturalHeight / img.naturalWidth);
        const roll = new DOMMatrix(getComputedStyle(img).transform);
        const lift = new DOMMatrix(getComputedStyle(face).transform);
        const beak = new DOMPoint(0, imageHeight * (quacks[i].sleeping ? .23 : .47) - body.h * .05).matrixTransform(roll);
        const lifted = new DOMPoint(beak.x, beak.y + body.h * .05).matrixTransform(lift);
        const angle = body.angle * Math.PI / 180;
        const x = field.left + wrap(body.x, bounds.current.w) + lifted.x * Math.cos(angle) - lifted.y * Math.sin(angle);
        const y = field.top + body.y + lifted.x * Math.sin(angle) + lifted.y * Math.cos(angle);
        anchor.style.transform = `translate3d(${x}px,${y - 15}px,0)`;
        anchor.style.visibility = suspended || field.bottom <= 0 || field.top >= innerHeight ? 'hidden' : 'visible';
      });
      frame = requestAnimationFrame(positionBubbles);
    };
    positionBubbles();
    return () => cancelAnimationFrame(frame);
  }, [quacks, suspended]);
  function pickupQuacks(index: number) {
    clearTimeout(pickupTimer.current);
    if (restingDucks.current.has(index)) return;
    const letters = ['Q', 'U', 'A', 'C', 'K'];
    let previousWord = '';
    const call = () => {
      const held = drag.current;
      if (restingDucks.current.has(index) || held?.index !== index || document.hidden || settings.current.suspended) return;
      const elapsed = performance.now() - held.started;
      const level = elapsed < 2400 ? 0 : elapsed < 4500 ? 1 : elapsed < 6500 ? 2 : 3;
      const phrases = [['quack', 'quack.'], ['Quack', 'Quack.'], ['Quack!', 'QUACK!'], ['QUACK!!']][level];
      const interval = [1600, 1100, 750, 500][level];
      // A prolonged hold reveals the hidden escalation, with no authored size cap.
      const impatience = Math.max(0, (elapsed - 10000) / 1000);
      const stretchSteps = Math.floor(impatience / 2);
      // Redistribute the growing letter budget for a fresh voice on every call.
      const repeats = [1, 1, 1, 1, 1];
      for (let n = 0; n < stretchSteps; n++) repeats[Math.floor(Math.random() * letters.length)]++;
      const spell = () => letters.map((letter, i) => letter.repeat(repeats[i])).join('');
      if (stretchSteps && spell() === previousWord) {
        const from = repeats.findIndex(count => count > 1);
        repeats[from]--;
        repeats[(from + 1 + Math.floor(Math.random() * 4)) % letters.length]++;
      }
      const word = spell();
      previousWord = word;
      const text = level === 3 ? `${word}${'!'.repeat(2 + stretchSteps)}` : phrases[Math.floor(Math.random() * phrases.length)];
      const size = level === 3 ? 20 + Math.pow(impatience, 1.4) : [12, 14, 17][level];
      // Each call clears before the next; gaps shorten along with the cadence.
      showQuack(index, { text, size }, interval * .72);
      pickupTimer.current = window.setTimeout(call, interval);
    };
    call();
  }
  const [announcement, announce] = useState('');
  const settings = useRef({ reduced, suspended });
  settings.current = { reduced, suspended };
  useProjectMagnet(stage, suspended);

  const hoverTimer = useRef(0);
  function clearHover() {
    clearTimeout(hoverTimer.current); hovered.current = null; wake.current();
  }
  function hover(index: number) {
    clearHover(); hovered.current = index;
    hoverTimer.current = window.setTimeout(clearHover, 5000); wake.current();
  }
  useEffect(() => {
    const reset = () => { clearHover(); clearTimeout(pickupTimer.current); const held = drag.current; drag.current = null; if (held && restingDucks.current.has(held.index)) fadeSleep(held.index); };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => { clearTimeout(hoverTimer.current); window.removeEventListener('blur', reset); document.removeEventListener('visibilitychange', reset); };
  }, []);

  function dimensions(index = 0) {
    const { w, h } = bounds.current;
    const narrow = w < 620;
    const compact = h < 780 && w >= 900;
    const width = compact ? Math.min(350, w * .27) : Math.min(narrow ? 158 : 290, w * (narrow ? .40 : .215));
    const top = headingBottom.current;
    const height = Math.max(narrow ? 180 : compact ? 280 : 260, Math.min(width * 1.48, (h - top - 44) / (narrow ? 3.05 : 2.05)));
    const prop = index >= cardCount;
    const duck = objects[index].kind === 'duck';
    const duckScale = objects[index].id === 'duck-small' ? .62 : objects[index].id === 'duck-medium' ? .8 : 1;
    const duckHeight = clamp(Math.min(w * .115, h * .145), 64, 130) * duckScale;
    const buoySize = clamp(Math.min(w * .09, h * .08), 42, 68);
    const draft = objects[index].kind === 'draft';
    const bodyHeight = draft ? clamp(width * .36, 68, 94) : prop ? (duck ? duckHeight : buoySize) : height * cardScale(index);
    return { width: draft ? clamp(width * .68, 124, 198) : prop ? (duck ? duckHeight * (2 / 3) : buoySize) : width * cardScale(index), height: bodyHeight, margin: top + bodyHeight / 2 + 12, travel: Math.max(1, h - top - bodyHeight - 48) }; 
  }
  function moveTo(index: number, x: number, y: number) {
    const size = dimensions(index);
    positions.current[index] = { x: wrap(x / bounds.current.w, 1), y: clamp((y - size.margin) / size.travel, 0, 1) };
  }
  function seedPositions() {
    const placed: { x: number; y: number }[] = [];
    objects.forEach((_, i) => {
      const size = dimensions(i);
      let best = { x: Math.random(), y: Math.random() }, bestScore = -Infinity;
      for (let attempt = 0; attempt < 180; attempt++) {
        const candidate = { x: Math.random(), y: Math.random() };
        let score = Infinity;
        placed.forEach((point, j) => {
          const other = dimensions(j);
          const dx = Math.abs(distance((candidate.x - point.x) * bounds.current.w, bounds.current.w));
          const dy = Math.abs(size.margin + candidate.y * size.travel - other.margin - point.y * other.travel);
          const gapX = dx - (size.width + other.width) / 2 - 16;
          const gapY = dy - (size.height + other.height) / 2 - 16;
          const clearance = Math.max(gapX, gapY);
          const same = i < cardCount && j < cardCount && category(i) === category(j);
          score = Math.min(score, clearance - (same ? 65 : 0));
        });
        if (score > bestScore) { best = candidate; bestScore = score; }
      }
      placed.push(best);
    });
    return placed;
  }

  useLayoutEffect(() => {
    const container = stage.current;
    if (!container) return;
    let frame = 0, last = 0, clock = 0;
    const ripples = new PoolRipples();
    const ink = getComputedStyle(container).getPropertyValue('--ink').trim();
    const paint = (body: Body, i: number) => {
      const width = bounds.current.w;
      const x = wrap(body.x, width);
      // Copies are offset by exactly one circumference, including rotation and scale.
      [-1, 0, 1].forEach((copy, n) => {
        const el = elements.current[i * 3 + n];
        if (!el) return;
        el.style.width = `${body.w}px`;
        el.style.height = `${body.h}px`;
        el.style.transform = `translate3d(${x + copy * width - body.w / 2}px,${body.y - body.h / 2}px,0) rotate(${body.angle}deg)`;
        el.style.setProperty('--card-title-size', `${clamp(body.w * .125, 22, 38)}px`);
        el.style.setProperty('--body-angle', `${-body.angle}deg`);
        el.style.setProperty('--waddle', `${body.waddle > 0 && !settings.current.reduced ? Math.sin((1.15 - body.waddle) * Math.PI * 6) * 2.5 * Math.sin(Math.PI * body.waddle / 1.15) : 0}deg`);
        el.dataset.focused = String(hovered.current === i || focused.current === i);
        el.dataset.dragging = String(drag.current?.index === i);
        el.dataset.sleeping = String(restingDucks.current.has(i));
        el.dataset.swimming = String(!restingDucks.current.has(i) && objects[i].kind === 'duck' && !settings.current.reduced && !settings.current.suspended && visible.current && !document.hidden && drag.current?.index !== i && focused.current !== i && Math.hypot(body.velocity.x, body.velocity.y) > 3);

      });
    };
    const draw = (time: number) => {
      frame = 0;
      const dt = Math.min((time - (last || time - 16)) / 1000, .032);
      last = time;
      const { reduced: quiet, suspended: covered } = settings.current;
      if (!visible.current || document.hidden || covered) { bodies.current.forEach(paint); return; }
      const { w, h } = bounds.current, size = dimensions(), active = drag.current;
      if (!quiet) clock += dt;
      else ripples.clear();
      const points = positions.current;
      if (entered.current) {
        points.forEach((point, i) => {
          if (active?.index === i) { moveTo(i, active.x, active.y); return; }
          if (i < cardCount && !quiet && focused.current !== i && hovered.current !== i) {
            point.x = wrap(point.x - dt * (7 + i * .55) / w, 1);
            point.y = clamp(point.y + Math.sin(clock * .19 + i * 2.1) * dt * .006, 0, 1);
          }
        });
        // Separate rotated card footprints, using the shortest distance across the seam.
        // No fixed slots: repulsion changes their persistent positions in both axes.
        for (let a = 0; a < cardCount; a++) for (let b = a + 1; b < cardCount; b++) {
          const dx = distance((points[b].x - points[a].x) * w, w);
          const sa = dimensions(a), sb = dimensions(b);
          const dy = sb.margin + points[b].y * sb.travel - sa.margin - points[a].y * sa.travel;
          const categoryGap = category(a) === category(b) ? (w < 620 ? 16 : 55) : 0;
          const overlapX = (sa.width + sb.width) / 2 + (w < 620 ? 12 : 44) + categoryGap - Math.abs(dx);
          const overlapY = (sa.height + sb.height) / 2 + (w < 620 ? 18 : 64) + categoryGap - Math.abs(dy);
          if (overlapX <= 0 || overlapY <= 0) continue;
          const pinA = active?.index === a || focused.current === a;
          const pinB = active?.index === b || focused.current === b;
          // Equal card masses; dragged and keyboard-focused cards stay pinned.
          const inverseA = pinA ? 0 : a < cardCount ? 1 / (16 * cardScale(a) ** 2) : 1;
          const inverseB = pinB ? 0 : b < cardCount ? 1 / (16 * cardScale(b) ** 2) : 1;
          const total = inverseA + inverseB || 1;
          const shareA = inverseA / total, shareB = inverseB / total;
          const weight = quiet ? .18 : Math.min(.18, dt * 3);
          if (overlapX < overlapY || size.travel < size.height) {
            const push = (dx >= 0 ? 1 : -1) * overlapX * weight / w;
            if (!pinA) points[a].x = wrap(points[a].x - push * shareA, 1);
            if (!pinB) points[b].x = wrap(points[b].x + push * shareB, 1);
          } else {
            const push = (dy >= 0 ? 1 : -1) * overlapY * weight;
            if (!pinA) points[a].y = clamp(points[a].y - push / sa.travel * shareA, 0, 1);
            if (!pinB) points[b].y = clamp(points[b].y + push / sb.travel * shareB, 0, 1);
          }
        }
      }
      let moving = false;
      bodies.current.forEach((body, i) => {
        const point = positions.current[i], size = dimensions(i);
        const target: Pose = {
          x: entered.current || i >= cardCount ? body.x + distance(point.x * w - body.x, w) : w / 2 + (i - 2.5) * 3,
          y: entered.current || i >= cardCount ? size.margin + point.y * size.travel : h / 2 + (i - 2.5) * 2,
          w: size.width, h: size.height,
          angle: entered.current ? [-4, 3, -2, 4, -3, 2, -2, -8, 8, -5, 12, -10, 18][i] : (i - 2.5) * 4,
        };
        if (!quiet && entered.current && active?.index !== i && focused.current !== i) {
          target.y += Math.sin(clock * (.58 + i * .035) + i * 1.8) * 4;
          target.angle += Math.sin(clock * .3 + i) * .8;
        }
        if (active?.index === i) { target.x = active.x; target.y = clamp(active.y, size.margin, size.margin + size.travel); target.angle = i < cardCount ? 0 : body.angle; }
        if (objects[i].kind === 'duck') { target.angle = body.angle; body.velocity.angle = 0; }
        const freeProp = i >= cardCount && entered.current && !quiet && active?.index !== i && (focused.current !== i || body.waddle > 0);
        if (freeProp) {
          const duck = objects[i].kind === 'duck';
          if (duck && !restingDucks.current.has(i) && body.waddle <= 0 && clock >= body.turnAt) {
            // Look ahead in several directions; open water wins over a blocked course.
            let best = -Infinity, course = body.course;
            const wander = body.heading + (Math.random() - .5) * .8;
            for (let n = 0; n < 16; n++) {
              const candidate = wander + n * Math.PI / 8;
              let clearance = 160;
              for (const reach of [35, 75, 120]) {
                const px = body.x + Math.cos(candidate) * reach, py = body.y + Math.sin(candidate) * reach;
                clearance = Math.min(clearance, py - size.margin, size.margin + size.travel - py);
                bodies.current.forEach((other, j) => {
                  if (j === i || active?.index === j) return;
                  const dx = distance(px - other.x, w), dy = py - other.y;
                  const angle = other.angle * Math.PI / 180;
                  const x = dx * Math.cos(angle) + dy * Math.sin(angle), y = -dx * Math.sin(angle) + dy * Math.cos(angle);
                  const hx = other.w * (j < cardCount ? .5 : objects[j].kind === 'duck' ? .32 : .43);
                  const hy = other.h * (j < cardCount ? .5 : .43);
                  const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy;
                  clearance = Math.min(clearance, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - body.w * .3);
                });
              }
              const continuity = Math.cos(candidate - body.heading) * 18;
              const score = clearance + continuity;
              if (score > best) { best = score; course = candidate; }
            }
            body.course = course;
            body.turnAt = clock + .9 + Math.random() * .6;
          }
          if (duck && !restingDucks.current.has(i) && body.waddle <= 0) {
            const turn = Math.atan2(Math.sin(body.course - body.heading), Math.cos(body.course - body.heading));
            body.heading += clamp(turn * .5, -.38, .38) * dt;
          }
          const waddling = duck && body.waddle > 0;
          const speed = restingDucks.current.has(i) ? 0 : waddling ? 42 + 12 * Math.sin((1.15 - body.waddle) * Math.PI * 6) : duck ? 14 + (130 - size.height) * .04 : 7;
          const friction = duck ? 2.1 : 3.2;
          // Water rapidly damps impacts, while propulsion and the leftward current remain.
          const targetX = restingDucks.current.has(i) ? -7 : duck ? Math.cos(body.heading) * speed - (waddling ? 0 : 2) : -speed;
          const targetY = duck ? Math.sin(body.heading) * speed : 0;
          body.velocity.x += (targetX - body.velocity.x) * (1 - Math.exp(-friction * dt));
          body.velocity.y += (targetY - body.velocity.y) * (1 - Math.exp(-friction * dt));
          body.x += body.velocity.x * dt;
          body.y += body.velocity.y * dt;
          if (duck) {
            // The duck turns deliberately; a sideways bump does not instantly spin its head.
            const facing = body.heading * 180 / Math.PI - 90;
            if (!restingDucks.current.has(i) && body.waddle <= 0) body.angle += clamp(distance(facing - body.angle, 360), -24 * dt, 24 * dt);
            target.angle = body.angle; body.velocity.angle = 0;
            if (!restingDucks.current.has(i) && clock > body.rippleAt && Math.hypot(body.velocity.x, body.velocity.y) > 5) {
              const a = (body.angle + 90) * Math.PI / 180;
              ripples.emit(body.x - Math.cos(a) * body.h * .49, body.y - Math.sin(a) * body.h * .49, clock);
              body.rippleAt = clock + .95;
            }
          } else target.angle = body.angle;
        }
        (Object.keys(target) as (keyof Pose)[]).forEach(key => {
          if (freeProp && (key === 'x' || key === 'y')) return;
          if (quiet) { body[key] = target[key]; body.velocity[key] = 0; return; }
          const stiffness = active?.index === i ? 230 : i < cardCount ? 76 : 145;
          body.velocity[key] += ((target[key] - body[key]) * stiffness - body.velocity[key] * (active?.index === i ? 30 : i < cardCount ? 21 : 17)) * dt;
          body[key] += body.velocity[key] * dt;
          if (Math.abs(target[key] - body[key]) > .08 || Math.abs(body.velocity[key]) > .08) moving = true;
        });
      });
      if (entered.current) {
        const material = (i: number) => ({
          mass: i < cardCount ? 16 * cardScale(i) ** 2 : objects[i].kind === 'duck' ? 2.4 + Math.pow(dimensions(i).height / dimensions(cardCount).height, 2) * 4 : 1,
          round: i >= cardCount,
          pinned: active?.index === i || (focused.current === i && bodies.current[i].waddle <= 0),
          lifted: i >= cardCount && active?.index === i,
        });
        // Released props resolve penetration gradually; inverse mass gives the heavier body a small recoil.
        for (let pass = 0; pass < 5; pass++) {
          for (let a = 0; a < bodies.current.length; a++) for (let b = a + 1; b < bodies.current.length; b++) {
            const sliding = bodies.current[a].settling > 0 || bodies.current[b].settling > 0;
            resolvePoolContact(bodies.current[a], bodies.current[b], material(a), material(b), w, sliding && !quiet ? 1 - Math.exp(-(1 + 2 * Math.min(1, (4 - Math.max(bodies.current[a].settling, bodies.current[b].settling)) / .7)) * dt / 5) : 1);
          }
          bodies.current.forEach((body, i) => {
            if (i < cardCount || active?.index === i) return;
            const d = dimensions(i);
            const low = headingBottom.current + Math.max(body.w, body.h) * .48 + 12;
            const high = h - Math.max(body.w, body.h) * .48 - 12;
            if (body.y < low || body.y > high) {
              body.y = clamp(body.y, low, Math.max(low, high));
              body.velocity.y *= -.2;
            }
            if (focused.current !== i || body.waddle > 0) moveTo(i, body.x, body.y);
            // Keep resize dimensions referenced here so each prop retains its own scale.
            if (quiet) { body.w = d.width; body.h = d.height; }
          });
        }
      }
      bodies.current.forEach(body => { body.settling = Math.max(0, body.settling - dt); body.waddle = Math.max(0, body.waddle - dt); });
      bodies.current.forEach(paint);
      if (water.current) ripples.paint(water.current, bodies.current, cardCount, active?.index, clock, w, h, ink);
      if (moving || !quiet || active) frame = requestAnimationFrame(draw);
    };
    const start = () => { if (!frame) { last = 0; frame = requestAnimationFrame(draw); } };
    wake.current = start;
    const measure = () => {
      const heading = container.closest('#projects')?.querySelector('.section-title')?.getBoundingClientRect();
      headingBottom.current = heading ? heading.bottom - container.getBoundingClientRect().top + 20 : 20;
      const old = bounds.current;
      bounds.current = { w: Math.max(1, container.clientWidth), h: Math.max(1, container.clientHeight) };
      if (!positions.current.length) {
        positions.current = seedPositions();
        bodies.current = objects.map((_, i) => ({ settling: 0, waddle: 0, x: bounds.current.w / 2 + (i - 2.5) * 3, y: bounds.current.h / 2, w: dimensions(i).width, h: dimensions(i).height, angle: (i - 2.5) * 4, velocity: zero(), heading: i * 2.4, course: i * 2.4, turnAt: 0, rippleAt: i * .1 }));
      } else if (old.w !== bounds.current.w) {
        // Change the initial packing when the aspect class changes. Existing
        // bodies spring into that distribution, then immediately resume free motion.
        if ((old.w < 620) !== (bounds.current.w < 620)) positions.current = seedPositions();
        // Keep the same winding number when the circumference changes.
        bodies.current.forEach(body => { body.x *= bounds.current.w / old.w; body.velocity.x *= bounds.current.w / old.w; });
      }
      if (!entered.current) bodies.current.forEach((body, i) => {
        if (i < cardCount) return;
        const d = dimensions(i), point = positions.current[i];
        body.x = point.x * bounds.current.w; body.y = d.margin + point.y * d.travel;
      });
      bodies.current.forEach(paint);
      start();
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    const intersection = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      if (entry.intersectionRatio >= .28) {
        if (!entered.current) bodies.current.forEach((body, i) => {
          if (i < cardCount) return;
          const d = dimensions(i), point = positions.current[i];
          body.x = point.x * bounds.current.w; body.y = d.margin + point.y * d.travel;
        });
        entered.current = true; container.dataset.expanded = 'true';
      }
      start();
    }, { threshold: [0, .28] });
    intersection.observe(container);
    document.addEventListener('visibilitychange', start);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect(); document.removeEventListener('visibilitychange', start); wake.current = () => {}; };
  }, []);
  useEffect(() => { wake.current(); }, [reduced, suspended]);

  function down(event: PointerEvent<HTMLButtonElement>, index: number, copy: number) {
    if (event.button !== 0 || !bodies.current[index]) return;
    if (copy) event.preventDefault();
    const body = bodies.current[index];
    drag.current = { index, started: performance.now(), startX: event.clientX, startY: event.clientY, dx: body.x - event.clientX, dy: body.y - event.clientY, x: body.x, y: body.y, moved: false };
    if (index >= cardCount) { focused.current = null; body.velocity.x = 0; body.velocity.y = 0; }
    if (objects[index].kind === 'duck') {
      if (restingDucks.current.has(index)) wakeDuck(index);
      else pickupQuacks(index);
    }
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    wake.current();
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    if (!active) return;
    if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) > 7) active.moved = true;
    if (!active.moved) return;
    active.x = event.clientX + active.dx; active.y = event.clientY + active.dy;
  }
  function end(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const active = drag.current;
    if (!active) return;
    suppressClick.current = active.moved || cancelled || (active.index >= cardCount && performance.now() - active.started > 250);
    if (active.index >= cardCount) { const body = bodies.current[active.index]; body.settling = 4; body.velocity.x = 0; body.velocity.y = 0; moveTo(active.index, body.x, body.y); }
    if (active.moved) { moveTo(active.index, active.x, active.y); announce(`${objects[active.index].name} repositioned.`); }
    clearTimeout(pickupTimer.current);
    drag.current = null;
    if (restingDucks.current.has(active.index)) fadeSleep(active.index);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    wake.current();
  }

  return <>
    <div className="project-card-field" ref={stage} aria-label="Project collection">
      <canvas className="pool-ripples" ref={water} aria-hidden="true"/>
      {objects.flatMap((object, i) => [-1, 0, 1].map((copy, n) => <div className={i < cardCount ? "floating-project" : "floating-project floating-prop"} data-project={object.id} data-copy={copy} aria-hidden={copy !== 0 ? true : undefined} key={`${object.id}-${copy}`} ref={el => { elements.current[i * 3 + n] = el; }} style={{ ...(object.kind === 'draft' ? ({ '--project-tone': 'var(--project-passion)' } as CSSProperties) : object.project ? projectTone(i) : {}), '--card-order': i + 1 } as CSSProperties}>
        <button className={i < cardCount ? "project-card-face" : `project-prop-face project-prop-${object.kind}`} type="button" id={copy === 0 ? `project-card-${object.id}` : undefined} data-restore-focus={`project-card-${object.id}`} tabIndex={copy === 0 ? 0 : -1} aria-label={object.kind === 'draft' ? 'Coming soon - Passion project' : `${object.project ? "Open" : "Nudge"} ${object.name}`} aria-describedby="project-move-help"
          onPointerEnter={event => { if (event.pointerType === 'mouse') { hover(i); } }}
          onPointerLeave={clearHover}
          onFocus={() => { if (copy === 0) { if (document.activeElement?.matches(':focus-visible')) focused.current = i; wake.current(); } }} onBlur={() => { focused.current = null; wake.current(); }}
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            const body = bodies.current[i];
            moveTo(i, body.x + (event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0), body.y + (event.key === 'ArrowUp' ? -32 : event.key === 'ArrowDown' ? 32 : 0));
            if (i >= cardCount) { body.x += event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0; body.y += event.key === 'ArrowUp' ? -32 : event.key === 'ArrowDown' ? 32 : 0; body.velocity.x = 0; body.velocity.y = 0; }
            announce(`${object.name} repositioned.`); wake.current();
          }}
          onDragStart={event => event.preventDefault()} onPointerDown={event => down(event, i, copy)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)} onLostPointerCapture={event => { if (drag.current) end(event, true); }}
          onClick={event => { if (!suppressClick.current || event.detail === 0) { if (object.project) onOpen(i, event.currentTarget); else if (object.kind === 'draft') announce('Coming soon. Passion project details will be added later.'); else {
              const body = bodies.current[i], rect = event.currentTarget.getBoundingClientRect();
              const dx = event.detail ? rect.x + rect.width / 2 - event.clientX : 0;
              const dy = event.detail ? rect.y + rect.height / 2 - event.clientY : -1;
              const length = Math.hypot(dx, dy);
              const nx = length > 1 ? dx / length : 0, ny = length > 1 ? dy / length : -1;
              const duck = object.kind === 'duck';
              if (duck && restingDucks.current.has(i)) return;
              if (duck) {
                const variants = [{ text: 'quack', size: 12 }, { text: 'quack.', size: 12 }, { text: 'quack...', size: 11 }, { text: 'Quack!', size: 15 }, { text: 'QUACK!', size: 18 }];
                const quack = variants[Math.floor(Math.random() * variants.length)];
                showQuack(i, quack);
                body.waddle = 1.15;
                body.heading = (body.angle + 90) * Math.PI / 180;
                body.course = body.heading;
                body.velocity.angle = 0;
                announce(quack.text);
              }
              const forwardX = duck ? Math.cos(body.heading) : nx, forwardY = duck ? Math.sin(body.heading) : ny;
              if (reduced || (!duck && focused.current === i)) moveTo(i, body.x + forwardX * (duck ? 36 : 115), body.y + forwardY * (duck ? 36 : 115));
              if (!reduced) { body.velocity.x = forwardX * (duck ? 42 : 135); body.velocity.y = forwardY * (duck ? 42 : 135); }
              clearHover(); wake.current();
            } } suppressClick.current = false; }}>
          {object.project ? <>
          <span className="project-card-year">{object.project.date.match(/\b20\d{2}\b/)?.[0] ?? 'In progress'}</span>
          <span className="project-card-category">{category(i)}</span>
          <span className="project-card-heading">{object.name.replace(/^Project /, '')}</span>
          <span className="project-card-summary">{object.project.summary.split(/(3D concept map|shared local network|sources|shared interests|supporting sources|AI-assisted planning)/g).map((part, index) => index % 2 ? <span className="project-keyword" key={index}>{part}</span> : part)}</span>
          <ProjectCardMedia project={object.project}/>
          <span className="project-card-footer"><span className="project-card-skills" aria-label="Skills">{object.project.tags.join(' \u00b7 ')}</span></span>
          </> : object.kind === 'draft' ? <><span className="project-card-category">Passion</span><span className="project-card-heading">Coming soon</span></> : object.kind === 'duck'  ? <><img src={asset('assets/projects/mallard-swimming.png')} alt="" draggable={false}/></> : <PoolBuoy kind={object.kind}/>}

        </button>
      </div>))}
    </div>
    {createPortal(<div className="duck-quack-layer" aria-hidden="true">
      {Object.entries(quacks).map(([key, quack]) => <span className="duck-quack-anchor" data-duck={objects[Number(key)].id} key={key} ref={el => { quackAnchors.current[Number(key)] = el; }}>
        {quack.sleeping ? <span className="duck-sleep" data-reduced={reduced} data-fading={quack.fading}>
          {[0, 1, 2].map(n => <span key={n} style={{ '--sleep-order': n } as CSSProperties}>Z</span>)}
        </span> : <span className="duck-quack" style={{ fontSize: quack.size }}>{quack.text}</span>}
      </span>)}
    </div>, document.body)}
    <span className="project-sr-only" id="project-move-help">Press Enter to open a project or nudge an object. Use arrow keys to reposition. Drag a card anywhere in the pool. On touchscreens, drag sideways; swipe vertically to scroll the page.</span>
    <span className="project-sr-only" aria-live="polite">{announcement}</span>
  </>;
}
