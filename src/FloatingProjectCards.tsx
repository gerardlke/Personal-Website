import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useProjectMagnet } from './useProjectMagnet';
import { projects, type Project } from './content';
import { RiverCardContent, prepareTitle, captureCard } from './RiverCardContent';
import { PoolBuoy } from './PoolBuoy';
import { cardTiltStep, cardTiltTarget, MAX_CARD_TILT } from './cardTilt';
import { poolOverlap, resolvePoolContact, type Point } from './poolPhysics';
import { PoolRipples, type ContourRippleMode } from './PoolRipples';
import { asset } from './assets';


const PROJECT_ACCENTS: Record<string, { accent: string; hover: string; deep: string }> = {
  onion: { accent: '#38523c', hover: '#243929', deep: '#1e3022' },
  veasna: { accent: '#38523c', hover: '#243929', deep: '#1e3022' },
  rag: { accent: '#2b4d63', hover: '#1e3849', deep: '#172c3a' },
  geekedin: { accent: '#2b4d63', hover: '#1e3849', deep: '#172c3a' },
  highlieter: { accent: '#2b4d63', hover: '#1e3849', deep: '#172c3a' },
  same: { accent: '#2b4d63', hover: '#1e3849', deep: '#172c3a' },
};
const DEFAULT_ACCENT = { accent: '#5a412a', hover: '#422f1d', deep: '#322316' };

export const projectTone = (index: number) => {
  const id = projects[index]?.id ?? 'passion';
  const palette = PROJECT_ACCENTS[id] ?? DEFAULT_ACCENT;
  return {
    '--project-tone': `var(--project-${id})`,
    '--project-accent': palette.accent,
    '--project-accent-hover': palette.hover,
    '--project-accent-deep': palette.deep,
  } as CSSProperties;
};

export interface RiverOpenPayload {
  index: number;
  trigger: HTMLButtonElement;
  rect: { x: number; y: number; width: number; height: number };
  angle: number;
  axis: string;
  tilt: number;
  pose: ReturnType<typeof captureCard>;
}

export interface RiverSnapshot {
  width: number;
  height: number;
  restAngle: number;
  landing: { x: number; y: number };
}

export interface FloatingRiverHandle {
  getCardSnapshot: (index: number) => RiverSnapshot | null;
  landCard: (index: number) => void;
  clearSelection: () => void;
}

type Pose = { x: number; y: number; w: number; h: number; angle: number };
type Body = Pose & {
  settling: number;
  waddle: number;
  dropBob: number;
  velocity: Pose;
  heading: number;
  turnAt: number;
  course: number;
  rippleAt: number;
  foot?: number;
  hull?: Point[];
};
type PropKind = 'duck' | 'red' | 'rainbow' | 'orange';
type PoolObject =
  | { id: string; name: string; project: Project; kind: 'project'; restAngle: number }
  | { id: 'passion'; name: 'Agent P'; project: null; kind: 'draft'; restAngle: number }
  | { id: string; name: string; project: null; kind: PropKind; sizeSeed: number; restAngle: number };
type StackLink = { base: number; top: number; offsetX: number; offsetY: number; angleOffset: number };

const zero = (): Pose => ({ x: 0, y: 0, w: 0, h: 0, angle: 0 });
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const wrap = (v: number, width: number) => ((v % width) + width) % width;
const distance = (v: number, width: number) => wrap(v + width / 2, width) - width / 2;

// Match pointer travel at the bank, then progressively resist further pull.
function dragHeight(y: number, size: { margin: number; travel: number; height: number }) {
  const edge = clamp(y, size.margin, size.margin + size.travel);
  const reach = clamp(size.height * .6, 48, 132);
  return edge + (y - edge) / (1 + Math.abs(y - edge) / reach);
}

// Rounded rectangular visible perimeter: no repulsion or layout padding.
const CARD_HULL: Point[] = [
  { x: -.46, y: -.5 }, { x: .46, y: -.5 }, { x: .5, y: -.43 }, { x: .5, y: .43 },
  { x: .46, y: .5 }, { x: -.46, y: .5 }, { x: -.5, y: .43 }, { x: -.5, y: -.43 },
];
const cardCount = projects.length + 1;
const MAX_PROP_PAIRS = 8;
const BUOY_KINDS: Array<{ kind: Exclude<PropKind, 'duck'>; baseId: string; label: string }> = [
  { kind: 'red', baseId: 'red-buoy', label: 'Red and white buoy' },
  { kind: 'rainbow', baseId: 'ring', label: 'Rainbow buoy' },
  { kind: 'orange', baseId: 'orange-buoy', label: 'Orange buoy' },
];
const CARD_ANGLES = [-3.2, 2.6, -1.8, 3.4, -2.5, 1.9, -2.2];

/** Responsive duck/buoy pair count: ~5 each at 1440px, ~3 at 720px, always >= 1, extrapolated wider/narrower. */
const propPairCount = (width: number) => clamp(Math.round((width + 60) / 295), 1, MAX_PROP_PAIRS);

function buildPoolObjects(): PoolObject[] {
  const cards: PoolObject[] = [
    ...projects.map((project, i) => ({
      id: project.id,
      name: project.name,
      project,
      kind: 'project' as const,
      restAngle: (CARD_ANGLES[i] ?? 0) + (Math.random() - 0.5) * 2.4,
    })),
    {
      id: 'passion',
      name: 'Agent P',
      project: null,
      kind: 'draft' as const,
      restAngle: (CARD_ANGLES[projects.length] ?? -2) + (Math.random() - 0.5) * 2.2,
    },
  ];
  const props: PoolObject[] = [];
  for (let pair = 0; pair < MAX_PROP_PAIRS; pair++) {
    const buoySpec = BUOY_KINDS[pair % BUOY_KINDS.length];
    const suffix = pair < BUOY_KINDS.length ? '' : `-${Math.floor(pair / BUOY_KINDS.length) + 1}`;
    props.push({
      id: `${buoySpec.baseId}${suffix}`,
      name: buoySpec.label,
      project: null,
      kind: buoySpec.kind,
      sizeSeed: Math.random(),
      restAngle: (Math.random() - 0.5) * 32,
    });
    props.push({
      id: pair === 0 ? 'duck' : `duck-${pair + 1}`,
      name: 'Duck',
      project: null,
      kind: 'duck',
      sizeSeed: Math.random(),
      restAngle: (Math.random() - 0.5) * 36,
    });
  }
  return [...cards, ...props];
}

/** Shared physical bodies on a horizontal cylinder; edge copies share the exact pose. */
export function FloatingProjectCards({
  reduced,
  suspended,
  transitioningIndex = null,
  riverRef,
  onOpen,
}: {
  reduced: boolean;
  suspended: boolean;
  transitioningIndex?: number | null;
  riverRef?: MutableRefObject<FloatingRiverHandle | null>;
  onOpen: (payload: RiverOpenPayload) => void;
}) {
  const poolRef = useRef<PoolObject[] | null>(null);
  if (!poolRef.current) poolRef.current = buildPoolObjects();
  const pool = poolRef.current;

  const [pairCount, setPairCount] = useState(() => propPairCount(typeof window !== 'undefined' ? window.innerWidth : 1440));
  const activeCountRef = useRef(cardCount + pairCount * 2);
  activeCountRef.current = cardCount + pairCount * 2;
  const activeObjects = pool.slice(0, cardCount + pairCount * 2);

  const stage = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const elements = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const positions = useRef<{ x: number; y: number }[]>([]);
  // Insertion order puts the most recently released object above earlier slides.
  const slides = useRef(new Map<number, number[]>());
  const stacks = useRef<StackLink[]>([]);
  const bounds = useRef({ w: 1, h: 1 });
  const headingBottom = useRef(20);
  const entered = useRef(false), visible = useRef(false);
  const unfoldRemaining = useRef(0);
  const hovered = useRef<number | null>(null), focused = useRef<number | null>(null);
  const wake = useRef(() => {});
  const drag = useRef<{
    index: number;
    started: number;
    startX: number;
    startY: number;
    dx: number;
    dy: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    lastTime: number;
    moved: boolean;
    lifted: boolean;
  } | null>(null);
  const holdTimer = useRef(0);
  const pendingRipples = useRef<{ index: number; mode: ContourRippleMode; count: number; point?: { x: number; y: number } }[]>([]);
  const suppressClick = useRef(false);
  const [quacks, setQuacks] = useState<Record<number, { text: string; size: number; sleeping?: boolean; fading?: boolean }>>({});
  const restingDucks = useRef(new Set<number>());
  const sleepPhase = useRef<Record<number, 'tired' | 'sleep' | 'waking' | 'fading'>>({});
  const napCountdown = useRef<Record<number, number>>({});
  const quackAnchors = useRef<Record<number, HTMLSpanElement | null>>({});
  const quackTimers = useRef<Record<number, number>>({});
  const pickupTimer = useRef(0);

  const isDuck = (i: number) => pool[i]?.kind === 'duck';
  const isBuoy = (i: number) => i >= cardCount && pool[i]?.kind !== 'duck';
  const category = (i: number) => {
    const item = pool[i];
    return item.kind === 'project' ? item.project.category : 'Passion';
  };
  const cardScale = (i: number) => {
    const item = pool[i];
    if (item.kind === 'draft') return .62;
    return item.kind === 'project' && item.project.category === 'Projects' ? 1 : .84;
  };
  const findStackByTop = (i: number) => stacks.current.find(link => link.top === i);
  const findStackByBase = (i: number) => stacks.current.find(link => link.base === i);
  const detachProp = (i: number) => {
    stacks.current = stacks.current.filter(link => link.top !== i && link.base !== i);
  };

  useEffect(() => () => { clearTimeout(pickupTimer.current); clearTimeout(holdTimer.current); Object.values(quackTimers.current).forEach(clearTimeout); }, []);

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
    if (body) { body.waddle = 0; body.velocity.x = -7; body.velocity.y = 0; }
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
    if (bodies.current[index]) bodies.current[index].waddle = 0;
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
      for (let i = cardCount; i < activeCountRef.current; i++) {
        if (!isDuck(i) || !bodies.current[i] || restingDucks.current.has(i) || drag.current?.index === i || focused.current === i) continue;
        napCountdown.current[i] = (napCountdown.current[i] ?? 35 + Math.random() * 55) - 1;
        if (napCountdown.current[i] > 0) continue;
        sleepDuck(i);
        quackTimers.current[i] = window.setTimeout(() => fadeSleep(i), 12000 + Math.random() * 14000);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  useLayoutEffect(() => {
    if (!Object.keys(quacks).length) return;
    let frame = 0;
    let onScreen = false;
    const container = stage.current!;
    const wakeBubbles = () => { if (!frame && onScreen && !document.hidden && !suspended) frame = requestAnimationFrame(positionBubbles); };
    const positionBubbles = () => {
      frame = 0;
      if (!onScreen || document.hidden || suspended) return;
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
        const x = wrap(body.x, bounds.current.w) + lifted.x * Math.cos(angle) - lifted.y * Math.sin(angle);
        const y = body.y + lifted.x * Math.sin(angle) + lifted.y * Math.cos(angle);
        anchor.style.transform = `translate3d(${x}px,${y - 15}px,0)`;
      });
      frame = requestAnimationFrame(positionBubbles);
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) { cancelAnimationFrame(frame); frame = 0; }
      wakeBubbles();
    });
    observer.observe(container);
    document.addEventListener('visibilitychange', wakeBubbles);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', wakeBubbles); };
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
      const impatience = Math.max(0, (elapsed - 10000) / 1000);
      const stretchSteps = Math.floor(impatience / 2);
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
      showQuack(index, { text, size }, interval * .72);
      pickupTimer.current = window.setTimeout(call, interval);
    };
    call();
  }
  const [announcement, announce] = useState('');
  const settings = useRef({ reduced, suspended, transitioningIndex });
  settings.current = { reduced, suspended, transitioningIndex };
  useProjectMagnet(stage, suspended);

  const tilt = useRef({ x: 0, y: 0 });
  function aim(event: PointerEvent<HTMLButtonElement>, i: number) {
    if (event.pointerType !== 'mouse' || i >= cardCount || settings.current.reduced) return;
    const body = bodies.current[i];
    if (!body) return;
    // Children ignore pointer events, so offsets stay in the flat button's coordinates.
    tilt.current = cardTiltTarget(event.nativeEvent.offsetX, event.nativeEvent.offsetY, body.w, body.h);
  }
  // A wrapped card has three DOM copies sharing one hover state.
  function prepareCopies(index: number) {
    if (index >= projects.length) return;
    const face = elements.current[index * 3 + 1]?.firstElementChild as HTMLElement | null;
    if (face) prepareTitle(face, [0, 2].map(n => elements.current[index * 3 + n]));
  }
  const hoverTimer = useRef(0);
  // Snapshot the card only when each crest reaches the water.
  const landings = useRef(new Map<number, { remaining: number; next: number; impact?: () => void }>());
  function queueLanding(index: number, remaining: number, impact?: () => void) {
    landings.current.set(index, { remaining, next: 0, impact });
  }
  const pendingDrop = useRef<{ index: number; land: () => void } | null>(null);
  function clearHover() {
    clearTimeout(hoverTimer.current);
    const index = hovered.current;
    const drop = pendingDrop.current;
    pendingDrop.current = null;
    if (drop) drop.land();
    else if (index !== null && index < cardCount) {
      const body = bodies.current[index];
      if (body && !settings.current.reduced && !settings.current.suspended) {
        queueLanding(index, 3);
      }
    }
    hovered.current = null; wake.current();
  }
  function hover(index: number) {
    if (hovered.current === index) return;
    clearHover(); hovered.current = index;
    if (index < cardCount && !settings.current.reduced) pendingRipples.current.push({ index, mode: 'pickup', count: 1 });
    // Props keep their idle expiry; card previews stay open until pointer exit.
    if (index >= cardCount) hoverTimer.current = window.setTimeout(clearHover, 5000);
    wake.current();
  }
  useEffect(() => {
    const reset = () => { clearHover(); clearTimeout(pickupTimer.current); const held = drag.current; drag.current = null; if (held && restingDucks.current.has(held.index)) fadeSleep(held.index); };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => { clearTimeout(hoverTimer.current); window.removeEventListener('blur', reset); document.removeEventListener('visibilitychange', reset); };
  }, []);

  function dimensions(index = 0) {
    const { w, h } = bounds.current;
    const narrow = w < 640;
    const top = headingBottom.current;
    const availH = Math.max(220, h - top - 34);
    const item = pool[index];
    const prop = index >= cardCount;
    if (prop && item.kind !== 'project' && item.kind !== 'draft') {
      const duck = item.kind === 'duck';
      // Min sizes at max screen height scaled up 1.7x (duckMin: 54 -> 92, buoyMin: 46 -> 78)
      const duckMin = clamp(h * 0.088, 36, 92);
      const duckMax = clamp(h * 0.148, 62, 126);
      const duckHeight = duckMin + item.sizeSeed * (duckMax - duckMin);
      const buoyMin = clamp(h * 0.076, 32, 78);
      const buoyMax = clamp(h * 0.108, 48, 96);
      const buoySize = buoyMin + item.sizeSeed * (buoyMax - buoyMin);
      const bodyHeight = duck ? duckHeight : buoySize;
      const bodyWidth = duck ? duckHeight * (2 / 3) : buoySize;
      return { width: bodyWidth, height: bodyHeight, margin: top + bodyHeight / 2 + 12, travel: Math.max(1, h - top - bodyHeight - 44) };
    }

    // Two phone lanes or three desktop lanes. Blend the compact correction
    // in as the rows get shallow, without a fixed minimum desktop width.
    const laneWidth = narrow ? w * .44 : Math.min(w * .284, 408);
    const rowHeight = narrow ? availH * .233 : Math.min(laneWidth * .74, availH * .381);
    const compact = clamp((.66 - rowHeight / laneWidth) / .20, 0, 1);
    const height = Math.min(rowHeight * (1 + .25 * compact), availH * (narrow ? .28 : .45));
    // The title rail leaves 85% for a full-width 16:9 video. Reserve a
    // pixel for fractional layout and rounding after category scaling.
    const width = Math.min(laneWidth * (1 - .15 * compact), (height - 1) * 16 / (9 * .85));

    if (item.kind === 'draft') {
      const bodyWidth = narrow ? Math.min(width, 152) : Math.min(width * .53, w * .145);
      const bodyHeight = Math.min(height * (narrow ? .45 : .62), bodyWidth * .95);
      return { width: bodyWidth, height: bodyHeight, margin: top + bodyHeight / 2 + 14, travel: Math.max(1, h - top - bodyHeight - 44) };
    }
    const scale = cardScale(index);
    const bodyWidth = width * scale;
    const bodyHeight = height * scale;
    return { width: bodyWidth, height: bodyHeight, margin: top + bodyHeight / 2 + 14, travel: Math.max(1, h - top - bodyHeight - 44) };
  }

  function moveTo(index: number, x: number, y: number) {
    const size = dimensions(index);
    positions.current[index] = { x: wrap(x / bounds.current.w, 1), y: clamp((y - size.margin) / size.travel, 0, 1) };
  }

  function seedOnePosition(i: number, placed: { x: number; y: number }[]) {
    const size = dimensions(i);
    // Two loose lanes use the whole narrow river before free drifting begins.
    if (bounds.current.w < 640 && i < cardCount) {
      const slot = [0, 2, 1, 3, 4, 5, 6][i];
      const row = Math.floor(slot / 2);
      const rowHeights = [0, 1, 4, 6].map(index => dimensions(index).height);
      const available = bounds.current.h - headingBottom.current - 44;
      const gap = Math.max(4, (available - rowHeights.reduce((sum, h) => sum + h, 0)) / 3);
      const rowTop = headingBottom.current + 18 + rowHeights.slice(0, row).reduce((sum, h) => sum + h + gap, 0);
      const targetY = rowTop + rowHeights[row] / 2;
      return { x: slot % 2 ? .725 : .26, y: clamp((targetY - size.margin) / size.travel, 0, 1) };
    }
    // Two rows of three leave a shared pocket for the smaller draft.
    if (i < cardCount) {
      const row = [0, 2, 0, 2, 0, 2, 1][i];
      const x = [.16, .40, .445, .13, .71, .695, .91][i];
      return { x: x + (Math.random() - .5) * .012, y: [.035, .50, .965][row] };
    }
    let best = { x: Math.random(), y: Math.random() }, bestScore = -Infinity;
    const narrow = bounds.current.w < 640;
    const cardGapPad = narrow ? 20 : 58;
    const similarPropPenalty = narrow ? 55 : 130;
    for (let attempt = 0; attempt < 220; attempt++) {
      const candidate = { x: Math.random(), y: Math.random() };
      let score = Infinity;
      placed.forEach((point, j) => {
        if (!point) return;
        const other = dimensions(j);
        const dx = Math.abs(distance((candidate.x - point.x) * bounds.current.w, bounds.current.w));
        const dy = Math.abs(size.margin + candidate.y * size.travel - other.margin - point.y * other.travel);
        const pad = i < cardCount && j < cardCount ? cardGapPad : 16;
        const gapX = dx - (size.width + other.width) / 2 - pad;
        const gapY = dy - (size.height + other.height) / 2 - pad;
        const clearance = Math.max(gapX, gapY);
        const sameCategory = i < cardCount && j < cardCount && category(i) === category(j);
        const samePropGroup = i >= cardCount && j >= cardCount && ((isDuck(i) && isDuck(j)) || (isBuoy(i) && isBuoy(j)));
        score = Math.min(score, clearance - (sameCategory ? 55 : 0) - (samePropGroup ? similarPropPenalty : 0));
      });
      if (score > bestScore) { best = candidate; bestScore = score; }
    }
    return best;
  }

  function seedPositions(count = activeCountRef.current) {
    const placed: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) placed.push(seedOnePosition(i, placed));
    return placed;
  }

  useLayoutEffect(() => {
    const container = stage.current;
    if (!container) return;
    let frame = 0, last = 0, clock = 0;
    let reseedTimer = 0, narrowReseedPending = false;
    let staticSpread = false;
    const ripples = new PoolRipples();
    const ink = getComputedStyle(container).getPropertyValue('--ink').trim();
    type PaintCache = {
      w: number;
      h: number;
      hidden: boolean;
      waddle: string;
      dropScale: string;
      dropY: string;
      focused: boolean;
      dragging: boolean;
      slideLayer: number;
      transitioning: boolean;
      sleeping: boolean;
      swimming: boolean | undefined;
      stacked: string;
      collar: boolean;
      collarW: number;
      collarH: number;
      collarOx: number;
      collarOy: number;
      collarAngle: number;
      collarWaddle: string;
    };
    let nextStreak = 1, streak = -1;
    const angles = pool.map(() => ({ x: 0, y: 0 }));
    // Arrival times share the river clock, so hiding the tab pauses the sequence.
    const arrivals = new Map<number, number>();
    let arrivalClock = 0;
    const spreadTime = .68;
    const fallTime = .38;
    const paintCache: (PaintCache | undefined)[] = [];
    const paint = (body: Body, i: number) => {
      if (i >= activeCountRef.current) return;
      const width = bounds.current.w;
      const x = wrap(body.x, width);
      const quiet = settings.current.reduced;
      const topLink = findStackByTop(i);
      const stackedRole = topLink ? 'top' : findStackByBase(i) ? 'base' : '';
      const isCollar = Boolean(topLink && isBuoy(i) && isDuck(topLink.base));
      const collarBase = isCollar && topLink ? bodies.current[topLink.base] : null;
      const isTransitioning = settings.current.transitioningIndex === i;
      const isFocused = !settings.current.suspended && (hovered.current === i || focused.current === i);
      const isDragging = drag.current?.index === i && Boolean(drag.current.lifted);
      const slideLayer = slides.current.size ? Array.from(slides.current.keys()).indexOf(i) + 1 : 0;
      const isSleeping = restingDucks.current.has(i);
      const isSwimming = !isSleeping && !topLink && isDuck(i) && !quiet && !settings.current.suspended && visible.current && !document.hidden && drag.current?.index !== i && focused.current !== i && Math.hypot(body.velocity.x, body.velocity.y) > 3;

      const waddleVal = body.waddle > 0 && !quiet
        ? `${(Math.sin((1.15 - body.waddle) * Math.PI * 6) * 2.5 * Math.sin(Math.PI * body.waddle / 1.15)).toFixed(2)}deg`
        : '0deg';
      const dropProgress = body.dropBob > 0 && !quiet ? 1 - body.dropBob / 0.72 : 1;
      const buoyancyPhase = clock * (.82 + i * .027) + i * 1.9;
      const heave = !quiet && entered.current && !isDragging && !isFocused && !topLink
        ? Math.sin(buoyancyPhase) * (i < cardCount ? 2.2 : .8) : 0;
      const dropScaleVal = dropProgress < 1
        ? (1 - Math.sin(dropProgress * Math.PI * 2.2) * 0.065 * Math.exp(-dropProgress * 2.8)).toFixed(4)
        : '1';
      const dropYVal = `${(heave + (dropProgress < 1 ? Math.sin(dropProgress * Math.PI * 2.2) * 5.5 * Math.exp(-dropProgress * 2.8) : 0)).toFixed(2)}px`;
      const collarWaddleVal = isCollar && collarBase && collarBase.waddle > 0 && !quiet
        ? `${(Math.sin((1.15 - collarBase.waddle) * Math.PI * 6) * 2.5 * Math.sin(Math.PI * collarBase.waddle / 1.15)).toFixed(2)}deg`
        : '0deg';

      const rw = Math.round(body.w * 10) / 10;
      const rh = Math.round(body.h * 10) / 10;
      const reach = Math.max(body.w, body.h) * 0.75;

      for (let n = 0; n < 3; n++) {
        const copy = n - 1;
        const slot = i * 3 + n;
        const el = elements.current[slot];
        if (!el) continue;

        let c = paintCache[slot];
        if (!c) {
          c = {
            w: -1, h: -1, hidden: false,
            waddle: '', dropScale: '', dropY: '',
            focused: false, dragging: false, slideLayer: 0,
            transitioning: false, sleeping: false, swimming: undefined,
            stacked: '', collar: false,
            collarW: -1, collarH: -1, collarOx: NaN, collarOy: NaN, collarAngle: NaN, collarWaddle: '',
          };
          paintCache[slot] = c;
        }

        const cx = x + copy * width;
        const arrival = arrivals.get(i);
        const waiting = !quiet && i >= cardCount && (!entered.current || (arrival !== undefined && arrivalClock < arrival - fallTime));
        const offscreen = waiting || (!quiet && copy !== 0 && (arrival !== undefined || cx + reach < 0 || cx - reach > width));
        if (offscreen) {
          if (!c.hidden) {
            c.hidden = true;
            el.style.visibility = 'hidden';
          }
          continue;
        }
        if (c.hidden) {
          c.hidden = false;
          el.style.visibility = '';
        }

        let projection = '';
        if (arrival !== undefined) {
          // Render the lens pose once even when the frame crosses the start time.
          const fall = el.inert ? clamp((arrivalClock - arrival + fallTime) / fallTime, 0, 1) : 0;
          // Start on the same side of the lens as the landing point. The
          // farther from the axis, the greater the lateral travel.
          const near = 1 - fall;
          const lensX = width / 2 + (cx - width / 2) * .38;
          el.style.translate = `${(lensX - cx) * near ** 2}px ${(bounds.current.h / 2 - body.y) * near ** 2}px`;
          projection = ` scale(${1 + 19 * near ** 4})`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'none';
          el.style.zIndex = '38';
          el.inert = true;
        }
        if (c.w !== rw) { c.w = rw; el.style.width = `${rw}px`; }
        if (c.h !== rh) { c.h = rh; el.style.height = `${rh}px`; }
        el.style.transform = `translate3d(${(cx - body.w / 2).toFixed(2)}px,${(body.y - body.h / 2).toFixed(2)}px,0) rotate(${body.angle.toFixed(2)}deg)${projection}`;

        if (i >= cardCount && c.waddle !== waddleVal) { c.waddle = waddleVal; el.style.setProperty('--waddle', waddleVal); }
        {
          if (c.dropScale !== dropScaleVal) { c.dropScale = dropScaleVal; el.style.setProperty('--drop-scale', dropScaleVal); }
          if (c.dropY !== dropYVal) { c.dropY = dropYVal; el.style.setProperty('--drop-y', dropYVal); }
        }
        if (settings.current.suspended && c.focused) {
          const face = el.firstElementChild as HTMLElement;
          for (const prop of ['--tilt','--axis','--edge-x','--edge-y']) face.style.removeProperty(prop);
        }
        if (c.focused !== isFocused) {
          if (isFocused && i < cardCount) {
            const padX = Math.min(width / 2, body.w * .65);
            el.style.setProperty('--lift-x', clamp(x, padX, width - padX) - x + 'px');
          }
          c.focused = isFocused;
          el.dataset.focused = String(isFocused);
        }
        if (c.dragging !== isDragging) { c.dragging = isDragging; el.dataset.dragging = String(isDragging); }
        if (c.slideLayer !== slideLayer) {
          c.slideLayer = slideLayer;
          el.dataset.settling = String(slideLayer > 0);
          el.style.setProperty('--slide-layer', String(slideLayer));
        }
        if (c.transitioning !== isTransitioning) { c.transitioning = isTransitioning; el.dataset.transitioning = String(isTransitioning); }
        if (c.sleeping !== isSleeping) { c.sleeping = isSleeping; el.dataset.sleeping = String(isSleeping); }
        if (isDuck(i) && c.swimming !== isSwimming) { c.swimming = isSwimming; el.dataset.swimming = String(isSwimming); }
        if (c.stacked !== stackedRole) {
          c.stacked = stackedRole;
          if (stackedRole) el.dataset.stacked = stackedRole;
          else delete el.dataset.stacked;
        }
        if (c.collar !== isCollar) { c.collar = isCollar; el.dataset.collar = String(isCollar); }
        if (isCollar && collarBase && topLink) {
          const cw = Math.round(collarBase.w * 10) / 10;
          const ch = Math.round(collarBase.h * 10) / 10;
          const ox = -topLink.offsetX;
          const oy = -topLink.offsetY;
          const ca = -topLink.angleOffset;
          if (c.collarW !== cw) { c.collarW = cw; el.style.setProperty('--collar-duck-w', `${cw}px`); }
          if (c.collarH !== ch) { c.collarH = ch; el.style.setProperty('--collar-duck-h', `${ch}px`); }
          if (c.collarOx !== ox) { c.collarOx = ox; el.style.setProperty('--collar-offset-x', `${ox}px`); }
          if (c.collarOy !== oy) { c.collarOy = oy; el.style.setProperty('--collar-offset-y', `${oy}px`); }
          if (c.collarAngle !== ca) { c.collarAngle = ca; el.style.setProperty('--collar-angle', `${ca}deg`); }
          if (c.collarWaddle !== collarWaddleVal) { c.collarWaddle = collarWaddleVal; el.style.setProperty('--collar-waddle', collarWaddleVal); }
        }
      }
    };

    const draw = (time: number) => {
      frame = 0;
      // A stalled first render must not consume the entire entrance in one tick.
      const elapsed = Math.min(.064, (time - (last || time - 16)) / 1000);
      const dt = Math.min(elapsed, .032);
      last = time;
      const activeCount = activeCountRef.current;
      const { reduced: quiet, suspended: covered } = settings.current;
      if (covered) for (const angle of angles) angle.x = angle.y = 0;
      if (!visible.current || document.hidden || covered) {
        for (let i = 0; i < activeCount; i++) if (bodies.current[i]) paint(bodies.current[i], i);
        return;
      }
      const { w, h } = bounds.current, active = drag.current;
      if (!quiet) clock += dt;
      if (quiet || clock >= nextStreak) {
        if (streak >= 0) for (let n = 0; n < 3; n++)
          elements.current[streak * 3 + n]?.firstElementChild?.removeAttribute('data-streak');
        streak = quiet ? -1 : (streak + 1 + Math.floor(Math.random() * (projects.length - 1))) % projects.length;
        if (streak >= 0) for (let n = 0; n < 3; n++)
          elements.current[streak * 3 + n]?.firstElementChild?.setAttribute('data-streak', '');
        nextStreak = clock + 4 + Math.random() * 2;
      }
      for (let i = 0; i < cardCount; i++) {
        const a = angles[i], activeTilt = !quiet && hovered.current === i && !active;
        if (!activeTilt && !a.x && !a.y) continue;
        if (activeTilt && Math.hypot(tilt.current.x - a.x, tilt.current.y - a.y) < .0005) continue;
        const k = quiet ? 1 : cardTiltStep(dt);
        a.x += ((activeTilt ? tilt.current.x : 0) - a.x) * k;
        a.y += ((activeTilt ? tilt.current.y : 0) - a.y) * k;
        let amount = Math.hypot(a.x, a.y);
        if (!activeTilt && amount < .002) amount = a.x = a.y = 0;
        for (let n = 0; n < 3; n++) {
          const face = elements.current[i * 3 + n]?.firstElementChild as HTMLElement | null;
          if (!face) continue;
          face.style.setProperty('--axis', amount ? [a.y.toFixed(4), (-a.x).toFixed(4), 0].join(',') : '1,0,0');
          face.style.setProperty('--tilt', (Math.min(1, amount) * MAX_CARD_TILT).toFixed(2) + 'deg');
          face.style.setProperty('--edge-x', (a.x * 4).toFixed(2) + 'px');
          face.style.setProperty('--edge-y', (a.y * 4).toFixed(2) + 'px');
        }
      }
      if (quiet) { ripples.clear(); pendingRipples.current = []; landings.current.clear(); }
      if (pendingRipples.current.length && !quiet) {
        for (const req of pendingRipples.current) {
          const b = bodies.current[req.index];
          if (b) {
            for (let k = 0; k < req.count; k++) {
              ripples.emitContour(b, clock + k * 0.19, req.mode, !isBuoy(req.index));
            }
          }
          if (req.point) {
            ripples.emit(req.point.x, req.point.y, clock, req.mode === 'drop' ? 1.35 : 1.1);
          }
        }
        pendingRipples.current = [];
      }
      if (arrivals.size) arrivalClock += elapsed;
      if (unfoldRemaining.current > 0) unfoldRemaining.current = Math.max(0, unfoldRemaining.current - elapsed);
      if (entered.current && !unfoldRemaining.current && !arrivals.size && container.dataset.settled !== 'true') container.dataset.settled = 'true';
      if (quiet && entered.current && staticSpread && !active) {
        // Reserve the first static spread before solving prop contacts. A
        // stacked entrance otherwise lets props displace the draft across rows.
        for (let i = 0; i < cardCount; i++) positions.current[i] = seedOnePosition(i, []);
      }
      const unfolding = entered.current && unfoldRemaining.current > 0;

      // Direct hull-to-hull collisions handle all card contact with no invisible repulsion buffer.

      for (const [i, at] of arrivals) {
        if (!quiet && i < activeCount && arrivalClock < at) continue;
        arrivals.delete(i);
        for (let n = 0; n < 3; n++) {
          const el = elements.current[i * 3 + n];
          if (!el) continue;
          el.style.translate = el.style.opacity = el.style.pointerEvents = el.style.zIndex = '';
          el.inert = false;
        }
        if (quiet || i >= activeCount) continue;
        const body = bodies.current[i];
        body.settling = 4;
        body.dropBob = .72;
        body.rippleAt = clock + .8;
        const targets = [];
        for (let j = 0; j < activeCount; j++) {
          if (j !== i && !arrivals.has(j) && poolOverlap(body,bodies.current[j],true,j >= cardCount,w)) targets.push(j);
        }
        if (targets.length) slides.current.set(i,targets);
        else pendingRipples.current.push({index:i,mode:'drop',count:3});
      }
      let moving = false;
      for (let i = 0; i < activeCount; i++) {
        if (arrivals.has(i)) continue;
        const body = bodies.current[i];
        const point = positions.current[i];
        if (!body || !point) continue;
        const itemSize = dimensions(i);
        const stackedOnBase = findStackByTop(i);
        if (stackedOnBase) {
          if (quiet) { body.w = itemSize.width; body.h = itemSize.height; }
          else {
            body.w += (itemSize.width - body.w) * Math.min(1, dt * 10);
            body.h += (itemSize.height - body.h) * Math.min(1, dt * 10);
          }
          continue;
        }

        const isCard = i < cardCount;

        // Free-floating buoyant driftwood physics once unfolded.
        // Hand the last subpixel back to ordinary drift so the spring cannot stall at the edge.
        const outside = body.y < itemSize.margin - .5 || body.y > itemSize.margin + itemSize.travel + .5;
        if (isCard && !outside && pendingDrop.current?.index !== i && settings.current.transitioningIndex !== i && entered.current && !unfolding && !quiet && active?.index !== i) {
          body.w += (itemSize.width - body.w) * Math.min(1, dt * 10);
          body.h += (itemSize.height - body.h) * Math.min(1, dt * 10);

          const heldStill = focused.current === i || hovered.current === i;
          // Gentle leftward stream + subtle buoyant bobbing; heavy water drag preserves real bounce momentum!
          const driftX = heldStill ? 0 : -(6.5 + i * 0.72);
          const bobY = heldStill ? 0 : Math.sin(clock * (0.64 + i * 0.045) + i * 1.9) * 6.5;
          const waterDrag = heldStill ? 5.2 : 1.45;
          body.velocity.x += (driftX - body.velocity.x) * (1 - Math.exp(-waterDrag * dt));
          body.velocity.y += (bobY - body.velocity.y) * (1 - Math.exp(-waterDrag * dt));
          body.x += body.velocity.x * dt;
          body.y += body.velocity.y * dt;

          // Ordinary drift stays inside the river. Released overscroll uses the pose spring below.
          const lowY = itemSize.margin;
          const highY = itemSize.margin + itemSize.travel;
          if (body.y < lowY) {
            body.y = lowY;
            if (body.velocity.y < 0) body.velocity.y *= -0.45;
          } else if (body.y > highY) {
            body.y = highY;
            if (body.velocity.y > 0) body.velocity.y *= -0.45;
          }

          // Buoyant rotational rocking & gentle recovery from off-center collision spin.
          const targetAngle = pool[i].restAngle + (heldStill ? 0 : Math.sin(clock * 0.38 + i * 1.4) * 1.45);
          const angleDiff = distance(targetAngle - body.angle, 360);
          body.velocity.angle += (angleDiff * 3.4 - body.velocity.angle * 2.3) * dt;
          body.angle += body.velocity.angle * dt;

          // A crest sheds as the timber dips, using the exact visual heave
          // phase rather than a random independent ripple timer.
          const immersion = Math.sin(clock * (.82 + i * .027) + i * 1.9);
          if (!heldStill && immersion > .8 && clock > body.rippleAt) {
            ripples.emitContour(body, clock, 'ambient');
            body.rippleAt = clock + 4;
          }

          moveTo(i, body.x, body.y);
          moving = true;
          continue;
        }

        const target: Pose = {
          x: entered.current || i >= cardCount ? body.x + distance(point.x * w - body.x, w) : w / 2 + (i - 2.5) * 3,
          y: entered.current || i >= cardCount ? itemSize.margin + point.y * itemSize.travel : h / 2 + (i - 2.5) * 2,
          w: itemSize.width, h: itemSize.height,
          angle: entered.current ? pool[i].restAngle : (i - 2.5) * 4,
        };
        if (active?.index === i) {
          target.x = active.x;
          target.y = isCard ? dragHeight(active.y, itemSize)
            : clamp(active.y, itemSize.margin, itemSize.margin + itemSize.travel);
          target.angle = isCard ? pool[i].restAngle * 0.25 : body.angle;
        }
        if (isDuck(i)) { target.angle = body.angle; body.velocity.angle = 0; }
        const freeProp = i >= cardCount && entered.current && !quiet && active?.index !== i && (focused.current !== i || body.waddle > 0);
        if (freeProp) {
          const duck = isDuck(i);
          if (duck && !restingDucks.current.has(i) && body.waddle <= 0 && clock >= body.turnAt) {
            let best = -Infinity, course = body.course;
            const wander = body.heading + (Math.random() - .5) * .8;
            for (let n = 0; n < 16; n++) {
              const candidate = wander + n * Math.PI / 8;
              let clearance = 160;
              for (const reach of [35, 75, 120]) {
                const px = body.x + Math.cos(candidate) * reach, py = body.y + Math.sin(candidate) * reach;
                clearance = Math.min(clearance, py - itemSize.margin, itemSize.margin + itemSize.travel - py);
                for (let j = 0; j < activeCount; j++) {
                  const other = bodies.current[j];
                  if (!other || arrivals.has(j) || j === i || active?.index === j || findStackByTop(j)) continue;
                  const dx = distance(px - other.x, w), dy = py - other.y;
                  const angle = other.angle * Math.PI / 180;
                  const x = dx * Math.cos(angle) + dy * Math.sin(angle), y = -dx * Math.sin(angle) + dy * Math.cos(angle);
                  const hx = other.w * (j < cardCount ? .48 : isDuck(j) ? .32 : .43);
                  const hy = other.h * (j < cardCount ? .45 : .43);
                  const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy;
                  clearance = Math.min(clearance, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - body.w * .3);
                }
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
          const carrying = Boolean(findStackByBase(i));
          const waddling = duck && body.waddle > 0;
          const speed = restingDucks.current.has(i) ? 0 : waddling ? 42 + 12 * Math.sin((1.15 - body.waddle) * Math.PI * 6) : duck ? (14 + (130 - itemSize.height) * .04) * (carrying ? .78 : 1) : 7;
          const friction = duck ? 2.1 : 3.2;
          const targetX = restingDucks.current.has(i) ? -7 : duck ? Math.cos(body.heading) * speed - (waddling ? 0 : 2) : -speed;
          const targetY = duck ? Math.sin(body.heading) * speed : 0;
          body.velocity.x += (targetX - body.velocity.x) * (1 - Math.exp(-friction * dt));
          body.velocity.y += (targetY - body.velocity.y) * (1 - Math.exp(-friction * dt));
          body.x += body.velocity.x * dt;
          body.y += body.velocity.y * dt;
          if (duck) {
            const facing = body.heading * 180 / Math.PI - 90;
            if (!restingDucks.current.has(i) && body.waddle <= 0) body.angle += clamp(distance(facing - body.angle, 360), -24 * dt, 24 * dt);
            target.angle = body.angle; body.velocity.angle = 0;
            const forward = body.velocity.x * Math.cos(body.heading) + body.velocity.y * Math.sin(body.heading);
            if (!restingDucks.current.has(i) && clock > body.rippleAt && forward > 5) {
              body.foot = -(body.foot ?? (i % 3 ? 1 : -1));
              const effort = clamp(forward / 18, .45, 1.45) * (.85 + Math.random() * .3);
              ripples.emitWake(body, clock, body.foot, effort);
              // Propulsion and the water impulse share one beat, with glides between strokes.
              body.velocity.x += Math.cos(body.heading) * 2.4 * effort;
              body.velocity.y += Math.sin(body.heading) * 2.4 * effort;
              body.rippleAt = clock + clamp(body.h * .17 / forward, .56, 1.35) * (.88 + Math.random() * .28) / .7;
            }
          } else target.angle = body.angle;
        }
        (Object.keys(target) as (keyof Pose)[]).forEach(key => {
          if (freeProp && (key === 'x' || key === 'y')) return;
          if (quiet) { body[key] = target[key]; body.velocity[key] = 0; return; }
          const stiffness = active?.index === i ? 230 : isCard ? 105 : 145;
          const damping = active?.index === i ? 30 : isCard ? 19 : 17;
          body.velocity[key] += ((target[key] - body[key]) * stiffness - body.velocity[key] * damping) * dt;
          body[key] += body.velocity[key] * dt;
          if (Math.abs(target[key] - body[key]) > .08 || Math.abs(body.velocity[key]) > .08) moving = true;
        });
        if (isCard && active?.index === i) moveTo(i, body.x, body.y);
      }

      // Sample after spring integration and before contacts so the initial
      // impulse reaches neighbours only once the returning card touches down.
      for (const [index, landing] of landings.current) {
        const body = bodies.current[index];
        if (!body || active?.index === index || settings.current.transitioningIndex === index) {
          landings.current.delete(index);
          continue;
        }
        if (clock < landing.next) continue;
        const { margin, travel } = dimensions(index);
        if (body.y < margin || body.y > margin + travel) continue;
        if (!landing.next) {
          body.dropBob = .72;
          if (landing.impact) {
            landing.impact();
            ripples.emit(body.x, body.y, clock, 1.35);
            landing.impact = undefined;
          }
        }
        ripples.emitContour(body, clock, 'drop');
        landing.next = clock + .19;
        if (--landing.remaining === 0) landings.current.delete(index);
      }

      if (entered.current && !unfolding) {
        const duckRefHeight = clamp(h * .13, 54, 118);
        const propMass = (i: number) => isDuck(i) ? 2.4 + Math.pow(dimensions(i).height / duckRefHeight, 2) * 4 : 1;
        const material = (i: number) => {
          const carrying = findStackByBase(i);
          const baseMass = i < cardCount ? 26 * cardScale(i) ** 2 : propMass(i);
          return {
            mass: carrying ? baseMass + propMass(carrying.top) : baseMass,
            round: i >= cardCount,
            pinned: settings.current.transitioningIndex === i || (quiet && staticSpread && !active && i < cardCount) || (active?.index === i && !active.lifted) || (focused.current === i && bodies.current[i].waddle <= 0),
            lifted: arrivals.has(i) || Boolean(landings.current.get(i)?.impact) || pendingDrop.current?.index === i || (active?.index === i && Boolean(active.lifted)) || Boolean(findStackByTop(i)),
          };
        };
        const materials = Array.from({ length: activeCount }, (_, i) => material(i));
        for (let pass = 0; pass < (quiet ? 32 : 4); pass++) {
          for (let a = 0; a < activeCount; a++) for (let b = a + 1; b < activeCount; b++) {
            const ba = bodies.current[a], bb = bodies.current[b];
            if (!ba || !bb) continue;
            const sliding = ba.settling > 0 || bb.settling > 0;
            const bothCards = a < cardCount && b < cardCount;
            // When a dropped driftwood lands on another, ramp separation progressively so it lands, bumps, and glides apart without teleporting.
            const settleProgress = bothCards && sliding ? clamp(1 - Math.max(ba.settling, bb.settling) / 2.4, 0, 1) : 1;
            const correction =
              sliding && !quiet
                ? bothCards
                  ? 1 - Math.exp(-(1.25 + 4 * settleProgress) * dt / 4)
                  : 1 - Math.exp(-(1 + 2 * Math.min(1, (4 - Math.max(ba.settling, bb.settling)) / .7)) * dt / 4)
                : 1;
            const hit = resolvePoolContact(ba, bb, materials[a], materials[b], w, correction);
            // Emit dynamic contour + point water ripples when two driftwood planks bump cleanly into each other.
            if (hit && bothCards && !quiet && hit.impact > 6 && clock > Math.min(ba.rippleAt, bb.rippleAt) - 0.9) {
              ripples.emit(hit.x, hit.y, clock, clamp(hit.impact / 45, 0.85, 1.45));
              ripples.emitContour(ba, clock, 'bump');
              ripples.emitContour(bb, clock, 'bump');
              ba.rippleAt = clock + 0.65;
              bb.rippleAt = clock + 0.65;
            }
          }
          if (quiet) for (let i = 0; i < cardCount; i++) {
            const body = bodies.current[i], d = dimensions(i);
            // Static cards cannot drift back into view after crossing the seam.
            const inset = Math.min(w / 2, body.w / 2 + 5);
            const right = w - inset - (w < 640 && body.y > h * .33 && body.y < h * .67 ? 20 : 0);
            body.x = clamp(wrap(body.x, w), inset, right);
            if (active?.index !== i) body.y = clamp(body.y, d.margin, d.margin + d.travel);
            moveTo(i, body.x, body.y);
          }
          for (let i = cardCount; i < activeCount; i++) {
            const body = bodies.current[i];
            if (!body || active?.index === i || findStackByTop(i)) continue;
            const d = dimensions(i);
            const low = headingBottom.current + Math.max(body.w, body.h) * .48 + 12;
            const high = h - Math.max(body.w, body.h) * .48 - 12;
            if (body.y < low || body.y > high) {
              body.y = clamp(body.y, low, Math.max(low, high));
              body.velocity.y *= -.2;
            }
            if (focused.current !== i || body.waddle > 0) moveTo(i, body.x, body.y);
            if (quiet) { body.w = d.width; body.h = d.height; }
          }
        }
      }

      for (const [index, targets] of slides.current) {
        const body = bodies.current[index];
        for (let n = targets.length - 1; n >= 0; n--) {
          const j = targets[n];
          if (index >= activeCount || j >= activeCount || active?.index === j ||
              !poolOverlap(body, bodies.current[j], index >= cardCount, j >= cardCount, w)) {
            targets.splice(n, 1);
          }
        }
        if (!targets.length || quiet) slides.current.delete(index);
      }

      // Keep every stacked top prop locked onto its base prop.
      for (const link of stacks.current) {
        const base = bodies.current[link.base];
        const top = bodies.current[link.top];
        if (!base || !top) continue;
        if (isBuoy(link.top) && isDuck(link.base)) {
          link.offsetX = 0;
          link.offsetY = base.h * 0.16;
        }
        const rad = base.angle * Math.PI / 180;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        top.x = base.x + link.offsetX * cos - link.offsetY * sin;
        top.y = base.y + link.offsetX * sin + link.offsetY * cos;
        top.velocity.x = base.velocity.x;
        top.velocity.y = base.velocity.y;
        top.angle = base.angle + link.angleOffset;
        moveTo(link.top, top.x, top.y);
      }
      for (let i = 0; i < activeCount; i++) {
        const body = bodies.current[i];
        if (!body) continue;
        if (i < cardCount && entered.current && !unfolding && active?.index !== i) {
          // Store the nearest legal resting point without clipping the live pose.
          moveTo(i, body.x, body.y);
        }
        body.settling = Math.max(0, body.settling - dt);
        body.waddle = Math.max(0, body.waddle - dt);
        body.dropBob = Math.max(0, body.dropBob - dt);
        if (body.dropBob > 0) moving = true;
        paint(body, i);
      }
      if (entered.current) staticSpread = false;
      if (water.current) ripples.paint(water.current, bodies.current.slice(0, activeCount), cardCount, active?.index ?? (hovered.current !== null && hovered.current < cardCount ? hovered.current : undefined), clock, w, h, ink);
      if (moving || !quiet || active) frame = requestAnimationFrame(draw);
    };
    const start = () => { if (!frame) { last = 0; frame = requestAnimationFrame(draw); } };
    wake.current = start;
    const ensureBody = (i: number) => {
      if (bodies.current[i]) return;
      if (!positions.current[i]) positions.current[i] = seedOnePosition(i, positions.current.slice(0, activeCountRef.current));
      const d = dimensions(i), pt = positions.current[i];
      const item = pool[i];
      bodies.current[i] = {
        settling: 0, waddle: 0, dropBob: 0,
        x: i >= cardCount ? pt.x * bounds.current.w : bounds.current.w / 2 + (i - 2.5) * 3,
        y: i >= cardCount ? d.margin + pt.y * d.travel : bounds.current.h / 2,
        w: d.width, h: d.height,
        angle: i >= cardCount ? item.restAngle : (i - 2.5) * 4,
        velocity: zero(), heading: i * 2.4, course: i * 2.4, turnAt: 0, rippleAt: i * .1,
        hull: i < cardCount ? CARD_HULL : undefined,
      };
    };
    const measure = () => {
      const heading = container.closest('#projects')?.querySelector('.section-title')?.getBoundingClientRect();
      const headingEdge = heading ? heading.bottom - container.getBoundingClientRect().top : 20;
      headingBottom.current = headingEdge + 18;
      const old = bounds.current;
      bounds.current = { w: Math.max(1, container.clientWidth), h: Math.max(1, container.clientHeight) };
      if (old.w >= 640 && bounds.current.w < 640) narrowReseedPending = true;
      if (bounds.current.w >= 640) { narrowReseedPending = false; clearTimeout(reseedTimer); }
      if (narrowReseedPending) {
        container.dataset.reflowing = 'true';
        clearTimeout(reseedTimer);
        reseedTimer = window.setTimeout(() => {
          narrowReseedPending = false;
          positions.current = seedPositions(activeCountRef.current);
          for (let i = 0; i < activeCountRef.current; i++) {
            const body = bodies.current[i], d = dimensions(i), point = positions.current[i];
            if (!body || !point) continue;
            body.x = point.x * bounds.current.w; body.y = d.margin + point.y * d.travel;
            if (settings.current.reduced) { body.w = d.width; body.h = d.height; }
            body.velocity = zero();
          }
          container.dataset.reflowing = 'false';
          start();
        }, 240);
      }
      if (old.w !== bounds.current.w || old.h !== bounds.current.h) staticSpread = true;
      const nextPairs = propPairCount(bounds.current.w);
      const nextActiveCount = cardCount + nextPairs * 2;
      if (nextActiveCount !== activeCountRef.current) {
        if (nextActiveCount < activeCountRef.current) {
          paintCache.length = nextActiveCount * 3;
          stacks.current = stacks.current.filter(link => link.base < nextActiveCount && link.top < nextActiveCount);
          for (let i = nextActiveCount; i < activeCountRef.current; i++) {
            if (restingDucks.current.has(i)) clearSleep(i);
            if (drag.current?.index === i) drag.current = null;
          }
        }
        activeCountRef.current = nextActiveCount;
        setPairCount(nextPairs);
      }
      if (!positions.current.length) {
        positions.current = seedPositions(activeCountRef.current);
        bodies.current = Array.from({ length: activeCountRef.current }, (_, i) => {
          const d = dimensions(i), pt = positions.current[i];
          const item = pool[i];
          return {
            settling: 0, waddle: 0, dropBob: 0,
            x: i >= cardCount ? pt.x * bounds.current.w : bounds.current.w / 2 + (i - 2.5) * 3,
            y: i >= cardCount ? d.margin + pt.y * d.travel : bounds.current.h / 2,
            w: d.width, h: d.height,
            angle: i >= cardCount ? item.restAngle : (i - 2.5) * 4,
            velocity: zero(), heading: i * 2.4, course: i * 2.4, turnAt: 0, rippleAt: i * .1,
            hull: i < cardCount ? CARD_HULL : undefined,
          };
        });
      } else {
        for (let i = 0; i < activeCountRef.current; i++) ensureBody(i);
        if (old.w !== bounds.current.w) {
          if ((old.w < 640) !== (bounds.current.w < 640)) {
            positions.current = seedPositions(activeCountRef.current);
            for (let i = 0; i < activeCountRef.current; i++) {
              const body = bodies.current[i], d = dimensions(i), pt = positions.current[i];
              if (!body || !pt) continue;
              body.w = d.width; body.h = d.height;
              body.x = pt.x * bounds.current.w;
              body.y = d.margin + pt.y * d.travel;
              body.velocity = zero();
            }
          } else {
            for (let i = 0; i < activeCountRef.current; i++) {
              const body = bodies.current[i];
              if (!body) continue;
              body.x *= bounds.current.w / old.w;
              body.velocity.x *= bounds.current.w / old.w;
            }
          }
        }
      }
      if (!entered.current) {
        for (let i = cardCount; i < activeCountRef.current; i++) {
          const body = bodies.current[i], d = dimensions(i), point = positions.current[i];
          if (!body || !point) continue;
          body.x = point.x * bounds.current.w; body.y = d.margin + point.y * d.travel;
        }
      }
      for (let i = 0; i < activeCountRef.current; i++) if (bodies.current[i]) paint(bodies.current[i], i);
      start();
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    const heading = container.closest('#projects')?.querySelector('.section-title');
    if (heading) resize.observe(heading);
    const intersection = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      if (entry.intersectionRatio >= .28) {
        if (!entered.current) {
          staticSpread = true;
          unfoldRemaining.current = settings.current.reduced ? 0 : spreadTime;
          const drops: {x:number; y:number}[] = [];
          const firstSide = Math.random() < .5 ? -1 : 1;
          const sides = [firstSide, -firstSide];
          const counts = [0,0];
          for (let i = cardCount; i < activeCountRef.current; i++) {
            const body = bodies.current[i], d = dimensions(i), point = positions.current[i];
            if (!body || !point) continue;
            if (!settings.current.reduced) {
              // Balance each kind separately. Randomize which side starts
              // each pair, then choose a clear point on that side.
              const kind = isDuck(i) ? 1 : 0;
              if (counts[kind] && counts[kind] % 2 === 0) sides[kind] = Math.random() < .5 ? -1 : 1;
              const side = sides[kind] * (counts[kind]++ % 2 ? -1 : 1);
              let best = -1;
              for (let trial = 0; trial < 18; trial++) {
                const x = .5 + side * (.04 + Math.random() * .39);
                const y = .04 + Math.random() * .92;
                const nearest = drops.reduce((gap, other) => Math.min(gap,
                  Math.hypot((x-other.x)*bounds.current.w,(y-other.y)*d.travel)), Infinity);
                if (nearest > best) { best = nearest; point.x = x; point.y = y; }
              }
              drops.push({x:point.x,y:point.y});
              arrivals.set(i, spreadTime + fallTime + (i - cardCount) * .2);
            }
            body.x = point.x * bounds.current.w; body.y = d.margin + point.y * d.travel;
          }
        }
        entered.current = true; container.dataset.expanded = 'true';
      }
      start();
    }, { threshold: [0, .28] });
    intersection.observe(container);
    document.addEventListener('visibilitychange', start);
    return () => { clearTimeout(reseedTimer); cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect(); document.removeEventListener('visibilitychange', start); wake.current = () => {}; };
  }, []);
  useEffect(() => { wake.current(); }, [reduced, suspended, pairCount, transitioningIndex]);

  function tryStackProp(draggedIndex: number) {
    if (draggedIndex < cardCount) return false;
    if (findStackByTop(draggedIndex) || findStackByBase(draggedIndex)) return false;
    const body = bodies.current[draggedIndex];
    if (!body) return false;
    const w = bounds.current.w;
    let bestTarget = -1, bestDist = Infinity;
    for (let j = cardCount; j < activeCountRef.current; j++) {
      if (j === draggedIndex) continue;
      if (findStackByTop(j) || findStackByBase(j)) continue;
      const opposite = (isDuck(draggedIndex) && isBuoy(j)) || (isBuoy(draggedIndex) && isDuck(j));
      if (!opposite) continue;
      const other = bodies.current[j];
      if (!other) continue;
      const d = Math.hypot(distance(body.x - other.x, w), body.y - other.y);
      const reach = (Math.max(body.w, body.h) + Math.max(other.w, other.h)) * 0.56;
      if (d <= reach && d < bestDist) {
        bestDist = d;
        bestTarget = j;
      }
    }
    if (bestTarget < 0) return false;
    const base = bodies.current[bestTarget];
    const buoyOnDuck = isBuoy(draggedIndex) && isDuck(bestTarget);
    let offsetX = 0, offsetY = 0;
    if (buoyOnDuck) {
      offsetX = 0;
      offsetY = base.h * 0.16;
    } else {
      const dx = distance(body.x - base.x, w);
      const dy = body.y - base.y;
      const rad = -base.angle * Math.PI / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const localX = dx * cos - dy * sin;
      const localY = dx * sin + dy * cos;
      const maxOffset = Math.min(base.w, base.h) * 0.14;
      const mag = Math.hypot(localX, localY);
      const scale = mag > maxOffset && mag > 0 ? maxOffset / mag : 1;
      offsetX = localX * scale;
      offsetY = localY * scale;
    }
    stacks.current.push({
      base: bestTarget,
      top: draggedIndex,
      offsetX,
      offsetY,
      angleOffset: distance(body.angle - base.angle, 360),
    });
    body.settling = 0;
    base.settling = 0;
    body.velocity.x = base.velocity.x;
    body.velocity.y = base.velocity.y;
    const duckIndex = isDuck(draggedIndex) ? draggedIndex : bestTarget;
    if (!restingDucks.current.has(duckIndex)) showQuack(duckIndex, { text: 'quack!', size: 13 }, 1100);
    announce(`${pool[draggedIndex].name} placed on ${pool[bestTarget].name}.`);
    return true;
  }

  function down(event: PointerEvent<HTMLButtonElement>, index: number, copy: number) {
    if (event.button !== 0 || !bodies.current[index]) return;
    if (copy) event.preventDefault();
    if (pendingDrop.current?.index === index) pendingDrop.current = null;
    slides.current.delete(index);
    landings.current.delete(index);
    if (findStackByTop(index)) {
      detachProp(index);
      announce(`${pool[index].name} lifted off.`);
    }
    const body = bodies.current[index];
    const now = performance.now();
    clearTimeout(holdTimer.current);
    drag.current = {
      index,
      started: now,
      startX: event.clientX,
      startY: event.clientY,
      dx: body.x - event.clientX,
      dy: body.y - event.clientY,
      x: body.x,
      y: body.y,
      vx: 0,
      vy: 0,
      lastTime: now,
      moved: false,
      lifted: index >= cardCount,
    };
    if (index < cardCount) {
      // Holding a driftwood plank for 150ms lifts it above the water and creates pickup ripples.
      holdTimer.current = window.setTimeout(() => {
        if (drag.current && drag.current.index === index && !drag.current.lifted) {
          drag.current.lifted = true;
          pendingRipples.current.push({ index, mode: 'pickup', count: 2 });
          wake.current();
        }
      }, 150);
    }
    if (index >= cardCount) { focused.current = null; body.velocity.x = 0; body.velocity.y = 0; }
    if (isDuck(index)) {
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
    if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) > 7) {
      const newlyLifted = !active.lifted && active.index < cardCount;
      active.moved = true;
      active.lifted = true;
      clearTimeout(holdTimer.current);
      if (newlyLifted) {
        pendingRipples.current.push({ index: active.index, mode: 'pickup', count: 2 });
      }
    }
    if (!active.moved) return;
    const now = performance.now();
    const dt = Math.max(0.008, (now - active.lastTime) / 1000);
    const nextX = event.clientX + active.dx;
    const nextY = event.clientY + active.dy;
    active.vx = active.vx * 0.55 + ((nextX - active.x) / dt) * 0.45;
    active.vy = active.vy * 0.55 + ((nextY - active.y) / dt) * 0.45;
    active.x = nextX;
    active.y = nextY;
    active.lastTime = now;
  }
  function end(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    clearTimeout(holdTimer.current);
    const active = drag.current;
    if (!active) return;
    const heldMs = performance.now() - active.started;
    suppressClick.current = active.moved || cancelled || active.lifted && heldMs > 220 || (active.index >= cardCount && heldMs > 250);
    const body = bodies.current[active.index];
    if (body && active.moved) {
      const d = dimensions(active.index);
      body.x = active.x;
      // Preserve the actual lifted position when the pointer outruns the spring.
      if (active.index >= cardCount || settings.current.reduced) {
        body.y = clamp(active.y, d.margin, d.margin + d.travel);
      }
    }
    if (active.index >= cardCount) {
      if (body) {
        const stacked = !cancelled && active.moved && tryStackProp(active.index);
        if (!stacked) {
          body.settling = 4; body.velocity.x = 0; body.velocity.y = 0;
          if (active.lifted && !settings.current.reduced && !cancelled) {
            body.dropBob = .72;
            pendingRipples.current.push({ index: active.index, mode: 'drop', count: 3 });
          }
          moveTo(active.index, body.x, body.y);
        }
      }
    } else if (body && active.lifted && !settings.current.reduced) {
      const impact = () => {
        body.settling = 2.4;
        body.velocity.x = clamp(active.vx * 0.18, -95, 95);
        const d = dimensions(active.index);
        body.velocity.y = body.y < d.margin || body.y > d.margin + d.travel
          ? 0 : clamp(active.vy * 0.18, -85, 85);
        const w = bounds.current.w;
        const dropMass = 26 * cardScale(active.index) ** 2;
        const splashRadius = Math.max(body.w, body.h) * 1.2;
        for (let j = 0; j < activeCountRef.current; j++) {
          if (j === active.index || findStackByTop(j)) continue;
          const other = bodies.current[j];
          if (!other) continue;
          const dx = distance(other.x - body.x, w);
          const dy = other.y - body.y;
          const dist = Math.hypot(dx, dy);
          const reach = splashRadius + Math.max(other.w, other.h) * 0.45;
          if (dist >= reach) continue;
          const nx = dist > 1 ? dx / dist : Math.cos(j * 1.7 + 0.4);
          const ny = dist > 1 ? dy / dist : Math.sin(j * 1.7 + 0.4);
          const falloff = Math.pow(1 - dist / reach, 1.25);
          const otherMass = j < cardCount ? 26 * cardScale(j) ** 2 : (isDuck(j) ? 4.2 : 1.2);
          const directLanding = j < cardCount && Math.abs(dx) < (body.w + other.w) * 0.48 && Math.abs(dy) < (body.h + other.h) * 0.48;
          const pushSpeed = clamp((dropMass / (otherMass + 3)) * (directLanding ? 58 : 95) * falloff, 22, j < cardCount ? 245 : 240);
          other.velocity.x += nx * pushSpeed;
          other.velocity.y += ny * pushSpeed;
          if (j < cardCount) {
            other.velocity.angle = clamp(other.velocity.angle + (nx * ny >= 0 ? 1 : -1) * falloff * 20, -28, 28);
            if (directLanding) {
              // Dropped right onto another log: both dip, recoil smoothly off each other, and churn extra ripples!
              other.dropBob = Math.max(other.dropBob, 0.64);
              other.settling = Math.max(other.settling, 0.78);
              body.velocity.x -= nx * pushSpeed * 0.85;
              body.velocity.y -= ny * pushSpeed * 0.85;
              body.velocity.angle = clamp(body.velocity.angle - (nx * ny >= 0 ? 1 : -1) * 16, -28, 28);
              pendingRipples.current.push({ index: j, mode: 'bump', count: 2, point: { x: (body.x + other.x) * 0.5, y: (body.y + other.y) * 0.5 } });
            }
          }
        }
      };
      const land = () => queueLanding(active.index, 3, impact);
      if (event.pointerType === 'mouse' && active.moved && !cancelled) {
        hover(active.index);
        pendingDrop.current = { index: active.index, land };
      } else land();
    }
    if (active.moved && !findStackByTop(active.index)) {
      if (body && !settings.current.reduced) {
        const targets: number[] = [];
        for (let j = 0; j < activeCountRef.current; j++) {
          if (j !== active.index && !findStackByTop(j) &&
              poolOverlap(body, bodies.current[j], active.index >= cardCount, j >= cardCount, bounds.current.w)) targets.push(j);
        }
        if (targets.length) slides.current.set(active.index, targets);
      }
      moveTo(active.index, active.x, active.y);
      announce(`${pool[active.index].name} repositioned.`);
    }
    clearTimeout(pickupTimer.current);
    drag.current = null;
    if (restingDucks.current.has(active.index)) fadeSleep(active.index);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    wake.current();
  }

  useEffect(() => {
    if (!riverRef) return;
    riverRef.current = {
      clearSelection() {
        focused.current = null;
        clearHover();
      },
      getCardSnapshot(index: number) {
        const obj = pool[index];
        const body = bodies.current[index];
        const stageEl = stage.current;
        if (!obj || obj.kind !== 'project' || !body || !stageEl) return null;
        const stageRect = stageEl.getBoundingClientRect();
        const w = body.w || 340;
        const h = body.h || 170;
        return {
          width: w,
          height: h,
          restAngle: body.angle,
          landing: {
            x: stageRect.left + wrap(body.x, bounds.current.w),
            y: stageRect.top + body.y,
          },
        };
      },
      landCard(index: number) {
        const obj = pool[index];
        const body = bodies.current[index];
        if (!obj || obj.kind !== 'project' || !body) return;
        focused.current = null;
        hovered.current = null;
        for (let n = 0; n < 3; n++) {
          const face = elements.current[index * 3 + n]?.firstElementChild as HTMLElement | null;
          for (const prop of ['--tilt','--axis','--edge-x','--edge-y']) face?.style.removeProperty(prop);
        }
        // The covered river is frozen. Its vacant slot is already collision-resolved.
        moveTo(index, body.x, body.y);
        if (!settings.current.reduced) {
          queueLanding(index, 2);
        }
        wake.current();
      },
    };
    return () => {
      riverRef.current = null;
    };
  }, [riverRef, pool]);

  return <>
    <div className="project-card-field" ref={stage} aria-label="Project collection">
      <canvas className="pool-ripples" ref={water} aria-hidden="true"/>
      {activeObjects.flatMap((object, i) => [-1, 0, 1].map((copy, n) => {
        return <div
          data-covered={transitioningIndex === i || undefined}
          className={i < cardCount ? "floating-project floating-driftwood" : "floating-project floating-prop"}
          data-project={object.id}
          data-copy={copy}
          aria-hidden={copy !== 0 ? true : undefined}
          key={`${object.id}-${copy}`}
          ref={el => { elements.current[i * 3 + n] = el; }}
          style={{ ...(object.kind === 'draft' ? ({ '--project-tone': 'var(--project-passion)', '--project-accent': 'var(--river-card-brown)' } as CSSProperties) : object.project ? projectTone(i) : {}), '--card-order': i + 1 } as CSSProperties}
        >
          <button
            className={i < cardCount ? "project-card-face river-card" : `project-prop-face project-prop-${object.kind}`}
            type="button"
            id={copy === 0 ? `project-card-${object.id}` : undefined}
            data-restore-focus={`project-card-${object.id}`}
            tabIndex={copy === 0 ? 0 : -1}
            aria-label={object.kind === 'draft' ? object.name + ' - Passion project, coming soon' : `${object.project ? "Open" : "Nudge"} ${object.name}`}
            aria-describedby="project-move-help"
            onPointerEnter={event => { if (event.pointerType === 'mouse') { prepareCopies(i); aim(event, i); hover(i); } }}
            onPointerLeave={clearHover}
            onFocus={() => { prepareCopies(i); if (copy === 0) { if (document.activeElement?.matches(':focus-visible')) focused.current = i; wake.current(); } }}
            onBlur={() => { focused.current = null; wake.current(); }}
            onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
              event.preventDefault();
              if (findStackByTop(i)) detachProp(i);
              const body = bodies.current[i];
              const dx = event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0;
              const dy = event.key === 'ArrowUp' ? -32 : event.key === 'ArrowDown' ? 32 : 0;
              body.x += dx; body.y += dy;
              body.velocity.x = 0; body.velocity.y = 0;
              moveTo(i, body.x, body.y);
              announce(`${object.name} repositioned.`); wake.current();
            }}
            onDragStart={event => event.preventDefault()}
            onPointerDown={event => down(event, i, copy)}
            onPointerMove={event => { aim(event, i); move(event); }}
            onPointerUp={event => end(event)}
            onPointerCancel={event => end(event, true)}
            onLostPointerCapture={event => { if (drag.current) end(event, true); }}
            onClick={event => {
              if (!suppressClick.current || event.detail === 0) {
                if (object.project) {
                  const body = bodies.current[i];
                  const rect = event.currentTarget.getBoundingClientRect();
                  const faceMatrix = new DOMMatrix(getComputedStyle(event.currentTarget).transform);
                  const faceScaleX = Math.hypot(faceMatrix.a, faceMatrix.b);
                  const faceScaleY = Math.hypot(faceMatrix.c, faceMatrix.d);
                  const unrotatedW = body ? body.w * faceScaleX : rect.width;
                  const unrotatedH = body ? body.h * faceScaleY : rect.height;
                  const cardCx = rect.x + rect.width * 0.5;
                  const cardCy = rect.y + rect.height * 0.5;
                  onOpen({
                    index: i,
                    trigger: event.currentTarget,
                    rect: {
                      x: cardCx - unrotatedW / 2,
                      y: cardCy - unrotatedH / 2,
                      width: unrotatedW,
                      height: unrotatedH,
                    },
                    angle: body?.angle ?? 0,
                    axis: event.currentTarget.style.getPropertyValue('--axis') || '1,0,0',
                    tilt: parseFloat(event.currentTarget.style.getPropertyValue('--tilt')) || 0,
                    pose: captureCard(event.currentTarget),
                  });
                } else if (object.kind === 'draft') {
                  announce('Agent P. Coming soon. Passion project details will be added later.');
                } else {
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
                }
              }
              suppressClick.current = false;
            }}
          >

            {object.project ? <RiverCardContent project={object.project} />
              : object.kind === 'draft' ? <span className="river-card-draft"><span>Passion</span><strong>{object.name}</strong><span>Coming soon</span></span> : object.kind === 'duck' ? <><img src={asset('assets/projects/mallard-swimming.png')} alt="" draggable={false}/></> : <PoolBuoy kind={object.kind}/>}
          </button>
          {i >= cardCount && object.kind !== 'duck' && <span className="duck-collar-head" aria-hidden="true"><img src={asset('assets/projects/mallard-swimming.png')} alt="" draggable={false}/></span>}
        </div>;
      }))}
    </div>
    {stage.current && createPortal(<div className="duck-quack-layer" aria-hidden="true">
      {Object.entries(quacks).map(([key, quack]) => {
        const idx = Number(key);
        const item = pool[idx];
        if (!item) return null;
        return <span className="duck-quack-anchor" data-duck={item.id} key={key} ref={el => { quackAnchors.current[idx] = el; }}>
          {quack.sleeping ? <span className="duck-sleep" data-reduced={reduced} data-fading={quack.fading}>
            {[0, 1, 2].map(n => <span key={n} style={{ '--sleep-order': n } as CSSProperties}>Z</span>)}
          </span> : <span className="duck-quack" style={{ fontSize: quack.size }}>{quack.text}</span>}
        </span>;
      })}
    </div>, stage.current)}
    <span className="project-sr-only" id="project-move-help">Press Enter to open a project or nudge an object. Use arrow keys to reposition. Drag a card anywhere in the pool. On touchscreens, drag sideways; swipe vertically to scroll the page.</span>
    <span className="project-sr-only" aria-live="polite">{announcement}</span>
  </>;
}
