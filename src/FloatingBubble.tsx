import { useState, useRef, useEffect, useCallback, type PointerEvent } from 'react';

import { DEFAULT_BUBBLES, type DynamicBubbleData } from './content';
export type { DynamicBubbleData } from './content';

const EMOJI_CYCLES = ['❤️', '😂', '😊', '☕', '🔥', '✨', '💯', '🚀'];

/** Gap between the photo edge and bubble perimeter at closest approach */
const GAP = 16;

/** Orbital radius multiplier (balanced clearance from profile photo) */
const ORBIT_RADIUS_SCALE = 1.05;

/** Base resting home angles for the 3 bubbles around the photo */
const BUBBLE_HOME_ANGLES: Record<string, number> = {
  intro: -150 * (Math.PI / 180), // ~210 deg: top-left
  drink: -22 * (Math.PI / 180),  // ~338 deg: top-right
  quote: 130 * (Math.PI / 180),  // ~130 deg: bottom-left
};

interface FloatingBubblesProps {
  bubbles?: DynamicBubbleData[];
  photoRef?: React.RefObject<HTMLElement | null>;
}

interface BubbleComputedLayout {
  x: number;
  y: number;
  arrowAngle: number;
  arrowSide: 'right' | 'left' | 'top' | 'bottom';
  arrowPos: number;
  visible: boolean;
}

interface BubblePhysicsState {
  angle: number;
  velocity: number;
  radialOffset: number;
}

/** Utility to compute delta angle unwrapped within [-PI, PI] */
function unwrapDelta(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

export function FloatingBubble({ bubbles = DEFAULT_BUBBLES, photoRef }: FloatingBubblesProps) {
  const [particles, setParticles] = useState<{ id: number; bubbleId: string; emoji: string; x: number; y: number }[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const bubbleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const wakeRef = useRef<() => void>(() => {});
  const containerRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef(0);
  const emojiIdxRef = useRef(0);

  // Independent multi-body physics state per bubble (no global fidget spinner)
  const bubblePhysicsRef = useRef<Record<string, BubblePhysicsState>>({
    intro: { angle: BUBBLE_HOME_ANGLES.intro, velocity: 0, radialOffset: 0 },
    drink: { angle: BUBBLE_HOME_ANGLES.drink, velocity: 0, radialOffset: 0 },
    quote: { angle: BUBBLE_HOME_ANGLES.quote, velocity: 0, radialOffset: 0 },
  });

  // Pointer drag tracking ref (full 2D cursor following)
  const dragRef = useRef<{
    isDragging: boolean;
    activeId: string | null;
    grabOffsetX: number;
    grabOffsetY: number;
    startX: number;
    startY: number;
    lastAngle: number;
    lastTime: number;
    hasMoved: boolean;
  }>({
    isDragging: false,
    activeId: null,
    grabOffsetX: 0,
    grabOffsetY: 0,
    startX: 0,
    startY: 0,
    lastAngle: 0,
    lastTime: 0,
    hasMoved: false,
  });

  // Demand-driven physics; native section positioning handles scrolling.
  useEffect(() => {
    let animId = 0, visible = false, dirty = true;
    let lastTime = 0;
    const container = containerRef.current!;
    const photo = photoRef?.current;
    if (!photo) return;
    const intro = photo.closest('.intro')!;
    const copy = intro.querySelector('.intro-copy')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const transitions = new Map<EventTarget, Set<string>>();
    type Box = { x: number; y: number; w: number; h: number };
    let geometry: { photo: DOMRect; intro: DOMRect; copy: DOMRect; width: number; photoR: number };
    const targets: Record<string, Box> = {};
    let placementKey = '';
    const sizes: Record<string, { w: number; h: number }> = {};
    const poses: Record<string, { x: number; y: number; vx: number; vy: number }> = {};
    const localRect = (el: Element, origin: DOMRect) => {
      const r = el.getBoundingClientRect();
      return new DOMRect(r.left - origin.left, r.top - origin.top, r.width, r.height);
    };
    const wake = () => { if (!animId && visible && !document.hidden) animId = requestAnimationFrame(update); };
    wakeRef.current = wake;
    const invalidate = () => { dirty = true; wake(); };
    // ResizeObserver does not report transforms, including portrait hover expansion.
    const transition = (event: Event) => {
      if (!(event instanceof TransitionEvent) || !(event.target instanceof Element) || event.target.closest('.floating-3d-bubble')) return;
      // Color, shadow and transform transitions do not change orbit geometry.
      if (!/^(width|height|min-height|max-width|font-size|gap|padding.*|margin.*)$/.test(event.propertyName)) return;
      const properties = transitions.get(event.target) ?? new Set<string>();
      if (event.type === 'transitionrun') properties.add(event.propertyName);
      else properties.delete(event.propertyName);
      if (properties.size) transitions.set(event.target, properties);
      else transitions.delete(event.target);
      invalidate();
    };
    intro.addEventListener('transitionrun', transition);
    intro.addEventListener('transitionend', transition);
    intro.addEventListener('transitioncancel', transition);
    photo.addEventListener('pointerenter', wake);
    photo.addEventListener('pointerleave', wake);
    const resize = new ResizeObserver(invalidate);
    [intro, photo, copy, ...Object.values(bubbleRefs.current)].forEach(el => { if (el) resize.observe(el); });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      container.style.visibility = visible ? 'visible' : 'hidden';
      container.querySelectorAll<HTMLElement>('.bubble-sway-motion').forEach(el => { el.style.animationPlayState = visible && !document.hidden ? '' : 'paused'; });
      if (!visible) { cancelAnimationFrame(animId); animId = 0; lastTime = 0; }
      else invalidate();
    });
    intersection.observe(intro);
    document.addEventListener('visibilitychange', invalidate);
    reduced.addEventListener('change', invalidate);
    let prevLayouts: Record<string, BubbleComputedLayout> = {};
    const overlap = (a: Box, b: Box, gap = 18) =>
      Math.max(0, Math.min(a.x + a.w + gap, b.x + b.w) - Math.max(a.x - gap, b.x)) *
      Math.max(0, Math.min(a.y + a.h + gap, b.y + b.h) - Math.max(a.y - gap, b.y));

    const update = (time: number) => {
      animId = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(1 / 30, lastTime ? (time - lastTime) / 1000 : 1 / 60);
      lastTime = time;
      const measured = dirty || transitions.size > 0;
      if (measured) {
        const origin = container.getBoundingClientRect();
        geometry = { photo: localRect(photo, origin), intro: localRect(intro, origin), copy: localRect(copy, origin), width: container.offsetWidth, photoR: photo.offsetWidth / 2 };
        bubbles.forEach(b => {
          const el = bubbleRefs.current[b.id];
          if (el) sizes[b.id] = { w: el.offsetWidth, h: el.offsetHeight };
        });
        const clearance = `${Math.ceil(Math.max(...Object.values(sizes).map(size => size.h), 76))}px`;
        const clearanceChanged = (intro as HTMLElement).style.getPropertyValue('--bubble-measured-height') !== clearance;
        if (clearanceChanged) {
          (intro as HTMLElement).style.setProperty('--bubble-measured-height', clearance);
        }
        dirty = clearanceChanged;
      }
      const photoRect = geometry.photo;
      const photoCx = photoRect.left + photoRect.width / 2;
      const photoCy = photoRect.top + photoRect.height / 2;
      // Solve against the resting circle so hover cannot choose a different orbit.
      const photoR = geometry.photoR;
      const nextPlacementKey = `${dragRef.current.activeId}:${bubbles.map(b => {
        const state = bubblePhysicsRef.current[b.id];
        return `${state?.angle}:${state?.radialOffset}`;
      }).join(',')}`;
      const solve = measured || nextPlacementKey !== placementKey;
      placementKey = nextPlacementKey;
      const copyRect = geometry.copy;
      const obstacle = { x: copyRect.x, y: copyRect.y, w: copyRect.width, h: copyRect.height };
      const occupied: Box[] = [];
      const nextLayouts: Record<string, BubbleComputedLayout> = {};
      let changed = false;
      let moving = false;
      // Held bubbles reserve space first; all other placements use measured rectangles.
      const ordered = [...bubbles].sort((a, b) => Number(b.id === dragRef.current.activeId) - Number(a.id === dragRef.current.activeId));
      ordered.forEach((b, index) => {
        const { w: bw, h: bh } = sizes[b.id] ?? { w: 200, h: 90 };
        const s = bubblePhysicsRef.current[b.id] ??= { angle: BUBBLE_HOME_ANGLES[b.id] ?? index * 2.1, velocity: 0, radialOffset: 0 };
        const held = dragRef.current.isDragging && dragRef.current.activeId === b.id;
        const point = (angle: number, extra: number): Box => {
          const c = Math.cos(angle), sn = Math.sin(angle);
          const radius = (photoR + GAP + Math.hypot(bw / 2 * c, bh / 2 * sn)) * ORBIT_RADIUS_SCALE + extra;
          return { x: photoCx + radius * c - bw / 2, y: photoCy + radius * sn - bh / 2, w: bw, h: bh };
        };
        let target = point(s.angle, held ? s.radialOffset : 0);
        if (!held && (solve || !targets[b.id])) {
          let best = Infinity;
          // Search the full orbit and expanded rings, preferring the release angle.
          // A nearest-valid target is animated below, never clamped onto the screen.
          for (let ring = 0; ring < 7; ring++) {
            for (let step = 0; step < 120; step++) {
              const delta = step === 0 ? 0 : Math.ceil(step / 2) * Math.PI / 60 * (step % 2 ? 1 : -1);
              const candidate = point(s.angle + delta, ring * 24);
              candidate.x = Math.max(8, Math.min(geometry.width - bw - 8, candidate.x));
              candidate.y = Math.max(geometry.intro.top + 14, Math.min(geometry.intro.bottom - bh - 14, candidate.y));
              const right = geometry.width - 8;
              const top = geometry.intro.top + 14;
              const bottom = geometry.intro.bottom - 14;
              const overflow = Math.max(0, 8 - candidate.x) + Math.max(0, candidate.x + bw - right) + Math.max(0, top - candidate.y) + Math.max(0, candidate.y + bh - bottom);
              const nearestX = Math.max(candidate.x, Math.min(candidate.x + bw, photoCx));
              const nearestY = Math.max(candidate.y, Math.min(candidate.y + bh, photoCy));
              const portraitOverlap = Math.max(0, photoR + GAP - Math.hypot(nearestX - photoCx, nearestY - photoCy));
              const collision = overlap(candidate, obstacle, 26) + occupied.reduce((sum, box) => sum + overlap(candidate, box, 24), 0);
              const score = overflow * 100000 + portraitOverlap * 100000 + collision * 100 + Math.abs(delta) * 30 + ring * 18;
              if (score < best) { best = score; target = candidate; }
            }
          }
        }
        if (held || solve || !targets[b.id]) targets[b.id] = { ...target };
        else target = { ...targets[b.id] };
        occupied.push({ ...target });
        if (!held && photo.matches(':hover')) {
          const dx = target.x + bw / 2 - photoCx;
          const dy = target.y + bh / 2 - photoCy;
          const distance = Math.max(1, Math.hypot(dx, dy));
          // Pure radial lift: preserve the resting direction and use the same easing.
          target.x += dx / distance * 10;
          target.y += dy / distance * 10;
        }
        const pose = poses[b.id] ??= { x: target.x, y: target.y, vx: 0, vy: 0 };
        if (held || reduced.matches) {
          pose.x = target.x; pose.y = target.y; pose.vx = pose.vy = 0;
        } else {
          // Critically damped motion starts gently and settles without overshoot.
          const omega = 7;
          for (const axis of ['x', 'y'] as const) {
            const velocity = axis === 'x' ? 'vx' : 'vy';
            const delta = pose[axis] - target[axis];
            const c = pose[velocity] + omega * delta;
            const decay = Math.exp(-omega * dt);
            pose[axis] = target[axis] + (delta + c * dt) * decay;
            pose[velocity] = (pose[velocity] - omega * c * dt) * decay;
          }
        }
        if (Math.hypot(pose.x - target.x, pose.y - target.y, pose.vx, pose.vy) > .08) moving = true;
        const bx = pose.x, by = pose.y;
        const alpha = Math.atan2(by + bh / 2 - photoCy, bx + bw / 2 - photoCx);
        const cosA = Math.cos(alpha), sinA = Math.sin(alpha);

        // Determine nearest edge to photo based on bubble angle relative to portrait
        let arrowSide: 'right' | 'left' | 'top' | 'bottom';
        if (Math.abs(cosA) >= 0.45) {
          arrowSide = cosA < 0 ? 'right' : 'left';
        } else {
          arrowSide = sinA < 0 ? 'bottom' : 'top';
        }

        // Seamless speech tail seating: base width scales with bubble size
        // minCornerMargin ensures tail base sits flush on flat edge right up to the corner curve without protruding
        const minCornerMargin = Math.max(18, Math.min(26, bh * 0.24));
        let arrowPos = 0;
        if (arrowSide === 'right' || arrowSide === 'left') {
          const targetY = photoCy - by;
          const maxPos = Math.max(minCornerMargin, bh - minCornerMargin);
          arrowPos = Math.max(minCornerMargin, Math.min(maxPos, targetY));
        } else {
          const targetX = photoCx - bx;
          const maxPos = Math.max(minCornerMargin, bw - minCornerMargin);
          arrowPos = Math.max(minCornerMargin, Math.min(maxPos, targetX));
        }

        // Dynamic pointing angle from arrow location directly to photo center
        let arrowBaseX = bx;
        let arrowBaseY = by;
        if (arrowSide === 'right') { arrowBaseX = bx + bw; arrowBaseY = by + arrowPos; }
        else if (arrowSide === 'left') { arrowBaseX = bx; arrowBaseY = by + arrowPos; }
        else if (arrowSide === 'bottom') { arrowBaseX = bx + arrowPos; arrowBaseY = by + bh; }
        else { arrowBaseX = bx + arrowPos; arrowBaseY = by; }

        const toPhotoX = photoCx - arrowBaseX;
        const toPhotoY = photoCy - arrowBaseY;
        const angleToPhoto = Math.atan2(toPhotoY, toPhotoX) * (180 / Math.PI);

        let arrowAngle = 0;
        if (arrowSide === 'right') {
          arrowAngle = Math.max(-36, Math.min(36, angleToPhoto));
        } else if (arrowSide === 'left') {
          const delta = angleToPhoto > 0 ? angleToPhoto - 180 : angleToPhoto + 180;
          arrowAngle = Math.max(-36, Math.min(36, delta));
        } else if (arrowSide === 'bottom') {
          arrowAngle = Math.max(-36, Math.min(36, angleToPhoto - 90));
        } else {
          arrowAngle = Math.max(-36, Math.min(36, angleToPhoto + 90));
        }

        const layout: BubbleComputedLayout = {
          x: bx,
          y: by,
          arrowAngle,
          arrowSide,
          arrowPos,
          visible: true,
        };

        const prev = prevLayouts[b.id];
        if (
          !prev ||
          Math.abs(prev.x - layout.x) > 0.3 ||
          Math.abs(prev.y - layout.y) > 0.3 ||
          Math.abs(prev.arrowAngle - layout.arrowAngle) > 0.3 ||
          Math.abs(prev.arrowPos - layout.arrowPos) > 0.3 ||
          prev.arrowSide !== layout.arrowSide ||
          prev.visible !== layout.visible
        ) {
          changed = true;
        }

        nextLayouts[b.id] = layout;
      });

      // 4. Fast direct DOM synchronization
      if (changed) {
        prevLayouts = nextLayouts;
        bubbles.forEach(b => {
          const el = bubbleRefs.current[b.id];
          const layout = nextLayouts[b.id];
          if (!el || !layout) return;

          el.style.transform = `translate3d(${layout.x.toFixed(1)}px,${layout.y.toFixed(1)}px,0)`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';

          const arrowWrap = el.querySelector('.straight-arrow-wrap') as HTMLElement | null;
          if (arrowWrap) {
            arrowWrap.className = `straight-arrow-wrap arrow-on-${layout.arrowSide}`;
            if (layout.arrowSide === 'right' || layout.arrowSide === 'left') {
              arrowWrap.style.top = `${layout.arrowPos.toFixed(1)}px`;
              arrowWrap.style.left = '';
            } else {
              arrowWrap.style.left = `${layout.arrowPos.toFixed(1)}px`;
              arrowWrap.style.top = '';
            }

            const activeSvg = arrowWrap.querySelector(`.arrow-svg-${layout.arrowSide}`) as SVGElement | null;
            if (activeSvg) {
              activeSvg.style.transform = `rotate(${layout.arrowAngle.toFixed(1)}deg)`;
            }
          }

          const surface = el.querySelector('.bubble-surface') as HTMLElement | null;
          if (surface) {
            surface.setAttribute('data-arrow-side', layout.arrowSide);
          }
        });
      }

      if (dirty || moving || transitions.size || dragRef.current.isDragging) wake();
      else lastTime = 0;
    };

    return () => {
      cancelAnimationFrame(animId); resize.disconnect(); intersection.disconnect();
      document.removeEventListener('visibilitychange', invalidate);
      reduced.removeEventListener('change', invalidate);
      intro.removeEventListener('transitionrun', transition);
      intro.removeEventListener('transitionend', transition);
      intro.removeEventListener('transitioncancel', transition);
      photo.removeEventListener('pointerenter', wake);
      photo.removeEventListener('pointerleave', wake);
      (intro as HTMLElement).style.removeProperty('--bubble-measured-height');
      wakeRef.current = () => {};
    };
  }, [bubbles, photoRef]);

  // Pointer Down: Start Drag / Direct 2D Cursor Following
  const handlePointerDown = useCallback((e: PointerEvent<HTMLButtonElement>, id: string) => {
    const photoEl = photoRef?.current;
    const bubbleEl = bubbleRefs.current[id];
    if (!photoEl || !bubbleEl) return;

    const photoRect = photoEl.getBoundingClientRect();
    const photoCx = photoRect.left + photoRect.width / 2;
    const photoCy = photoRect.top + photoRect.height / 2;

    const bubbleRect = bubbleEl.getBoundingClientRect();
    const bubbleCx = bubbleRect.left + bubbleRect.width / 2;
    const bubbleCy = bubbleRect.top + bubbleRect.height / 2;

    // Grab offset from cursor to bubble center so bubble doesn't jump to cursor center
    const grabOffsetX = bubbleCx - e.clientX;
    const grabOffsetY = bubbleCy - e.clientY;

    const pointerAngle = Math.atan2(bubbleCy - photoCy, bubbleCx - photoCx);
    const bubbleState = bubblePhysicsRef.current[id];

    dragRef.current = {
      isDragging: true,
      activeId: id,
      grabOffsetX,
      grabOffsetY,
      startX: e.clientX,
      startY: e.clientY,
      lastAngle: pointerAngle,
      lastTime: performance.now(),
      hasMoved: false,
    };

    if (bubbleState) {
      const boundary = Math.hypot(bubbleEl.offsetWidth / 2 * Math.cos(pointerAngle), bubbleEl.offsetHeight / 2 * Math.sin(pointerAngle));
      bubbleState.angle = pointerAngle;
      bubbleState.radialOffset = Math.hypot(bubbleCx - photoCx, bubbleCy - photoCy) - (photoRect.width / 2 + GAP + boundary) * ORBIT_RADIUS_SCALE;
      bubbleState.velocity = 0;
    }

    setDraggingId(id);
    wakeRef.current();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  }, [photoRef]);

  // Pointer Move: Text bubble strictly follows cursor in 2D space (position and angle update cohesively)
  const handlePointerMove = useCallback((e: PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.isDragging) return;
    const activeId = dragRef.current.activeId;
    if (!activeId) return;

    const photoEl = photoRef?.current;
    if (!photoEl) return;

    const photoRect = photoEl.getBoundingClientRect();
    const photoCx = photoRect.left + photoRect.width / 2;
    const photoCy = photoRect.top + photoRect.height / 2;
    const photoR = photoRect.width / 2;

    const el = bubbleRefs.current[activeId];
    const bw = el ? el.offsetWidth : 210;
    const bh = el ? el.offsetHeight : 80;

    // Movement threshold check
    const movedDist = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
    if (movedDist > 4) {
      dragRef.current.hasMoved = true;
    }

    // Target bubble center strictly follows cursor + grabOffset
    const targetBcx = e.clientX + dragRef.current.grabOffsetX;
    const targetBcy = e.clientY + dragRef.current.grabOffsetY;

    // Compute polar coordinates from photo center
    const dx = targetBcx - photoCx;
    const dy = targetBcy - photoCy;
    const currentDist = Math.max(0.01, Math.hypot(dx, dy));
    const currentAngle = Math.atan2(dy, dx);

    // Compute nominal orbit radius at this angle
    const cosA = Math.cos(currentAngle);
    const sinA = Math.sin(currentAngle);
    const halfW = bw / 2;
    const halfH = bh / 2;
    const boundaryR = Math.sqrt((halfW * cosA) ** 2 + (halfH * sinA) ** 2);
    const nominalR = (photoR + GAP + boundaryR) * ORBIT_RADIUS_SCALE;

    const state = bubblePhysicsRef.current[activeId];
    if (state) {
      const dAngle = unwrapDelta(currentAngle, state.angle);
      // Position and angle change together in lockstep
      state.angle = currentAngle;
      state.radialOffset = currentDist - nominalR;
      state.velocity = dAngle * 0.05; // Gentle rotational velocity tracking with high friction
    }

    wakeRef.current();
    dragRef.current.lastAngle = currentAngle;
    dragRef.current.lastTime = performance.now();
  }, [photoRef]);

  // Pointer Up / Cancel: Slow descent return & persistent angle stop
  const handlePointerUp = useCallback((e: PointerEvent<HTMLButtonElement>, id: string) => {
    const hasMoved = dragRef.current.hasMoved;
    const activeId = dragRef.current.activeId;

    if (activeId && bubblePhysicsRef.current[activeId]) {
      // Clamp release velocity tightly so it stops with heavy friction without sliding
      const s = bubblePhysicsRef.current[activeId];
      s.velocity = Math.max(-0.005, Math.min(0.005, s.velocity));
    }

    dragRef.current.isDragging = false;
    dragRef.current.activeId = null;
    setDraggingId(null);
    wakeRef.current();

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    // If it was a click without dragging, trigger bounce animation & emoji reaction
    if (!hasMoved) {
      const el = bubbleRefs.current[id];
      const surface = el?.querySelector('.bubble-surface') as HTMLElement | null;
      if (surface) {
        surface.getAnimations().forEach(a => a.id === 'bubble-spring' && a.cancel());
        const spring = surface.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(0.94) translateY(2px)' },
            { transform: 'scale(1.06) translateY(-5px)' },
            { transform: 'scale(0.99) translateY(1px)' },
            { transform: 'scale(1)' },
          ],
          { duration: 450, easing: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)' }
        );
        spring.id = 'bubble-spring';
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const emoji = EMOJI_CYCLES[emojiIdxRef.current % EMOJI_CYCLES.length];
      emojiIdxRef.current++;
      const pid = ++counterRef.current;
      setParticles(prev => [...prev.slice(-10), { id: pid, bubbleId: id, emoji, x, y }]);
      setTimeout(() => setParticles(p => p.filter(item => item.id !== pid)), 800);
    }
  }, []);

  return (
    <div ref={containerRef} className="multi-bubbles-container">
      {bubbles.map((item, i) => {
        const hovered = hoveredId === item.id;
        const isThisDragging = draggingId === item.id;
        const initialSide = item.placement.startsWith('left') ? 'right' : 'left';

        return (
          <div
            key={item.id}
            ref={el => { bubbleRefs.current[item.id] = el; }}
            className={`floating-3d-bubble bubble-index-${i} ${hovered ? 'bubble-is-hovered' : ''} ${isThisDragging ? 'bubble-is-dragging' : ''}`}
            style={{ '--bubble-stagger': `${i * -1.6}s` } as React.CSSProperties}
          >
            {/* Pure subpixel GPU floating motion container */}
            <div className={`bubble-sway-motion ${draggingId !== null ? 'sway-paused' : ''}`}>
              <button
                type="button"
                className={`bubble-surface ${isThisDragging ? 'is-dragging' : ''}`}
                data-arrow-side={initialSide}
                onPointerDown={e => handlePointerDown(e, item.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={e => handlePointerUp(e, item.id)}
                onPointerCancel={e => handlePointerUp(e, item.id)}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                aria-label={`${item.title} - ${item.subtitle}`}
              >
                {/* Seamless dynamic organic speech tail */}
                <div className={`straight-arrow-wrap arrow-on-${initialSide}`} aria-hidden="true">
                  {/* Right-pointing speech tail */}
                  <svg className="arrow-svg arrow-svg-right" viewBox="0 0 10 16" width="10" height="16">
                    <rect x="-1" y="0.5" width="2" height="15" fill="var(--bubble-bg)" stroke="none" />
                    <path
                      className="arrow-fill"
                      d="M 0,1.2 C 2.2,2.2 5,4.8 8.2,7.2 C 8.9,7.7 8.9,8.3 8.2,8.8 C 5,11.2 2.2,13.8 0,14.8 Z"
                      fill="var(--bubble-bg)"
                      stroke="none"
                    />
                    <path
                      className="arrow-outline"
                      d="M 0,1.2 C 2.2,2.2 5,4.8 8.2,7.2 C 8.9,7.7 8.9,8.3 8.2,8.8 C 5,11.2 2.2,13.8 0,14.8"
                      fill="none"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {/* Left-pointing speech tail */}
                  <svg className="arrow-svg arrow-svg-left" viewBox="0 0 10 16" width="10" height="16">
                    <rect x="9" y="0.5" width="2" height="15" fill="var(--bubble-bg)" stroke="none" />
                    <path
                      className="arrow-fill"
                      d="M 10,1.2 C 7.8,2.2 5,4.8 1.8,7.2 C 1.1,7.7 1.1,8.3 1.8,8.8 C 5,11.2 7.8,13.8 10,14.8 Z"
                      fill="var(--bubble-bg)"
                      stroke="none"
                    />
                    <path
                      className="arrow-outline"
                      d="M 10,1.2 C 7.8,2.2 5,4.8 1.8,7.2 C 1.1,7.7 1.1,8.3 1.8,8.8 C 5,11.2 7.8,13.8 10,14.8"
                      fill="none"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {/* Bottom-pointing speech tail */}
                  <svg className="arrow-svg arrow-svg-bottom" viewBox="0 0 16 10" width="16" height="10">
                    <rect x="0.5" y="-1" width="15" height="2" fill="var(--bubble-bg)" stroke="none" />
                    <path
                      className="arrow-fill"
                      d="M 1.2,0 C 2.2,2.2 4.8,5 7.2,8.2 C 7.7,8.9 8.3,8.9 8.8,8.2 C 11.2,5 13.8,2.2 14.8,0 Z"
                      fill="var(--bubble-bg)"
                      stroke="none"
                    />
                    <path
                      className="arrow-outline"
                      d="M 1.2,0 C 2.2,2.2 4.8,5 7.2,8.2 C 7.7,8.9 8.3,8.9 8.8,8.2 C 11.2,5 13.8,2.2 14.8,0"
                      fill="none"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {/* Top-pointing speech tail */}
                  <svg className="arrow-svg arrow-svg-top" viewBox="0 0 16 10" width="16" height="10">
                    <rect x="0.5" y="9" width="15" height="2" fill="var(--bubble-bg)" stroke="none" />
                    <path
                      className="arrow-fill"
                      d="M 1.2,10 C 2.2,7.8 4.8,5 7.2,1.8 C 7.7,1.1 8.3,1.1 8.8,1.8 C 11.2,5 13.8,7.8 14.8,10 Z"
                      fill="var(--bubble-bg)"
                      stroke="none"
                    />
                    <path
                      className="arrow-outline"
                      d="M 1.2,10 C 2.2,7.8 4.8,5 7.2,1.8 C 7.7,1.1 8.3,1.1 8.8,1.8 C 11.2,5 13.8,7.8 14.8,10"
                      fill="none"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Bubble Dialogue: Intentional typography & fluid scaling */}
                <div className="bubble-body">
                  <div className="bubble-sender-row">
                    <span className="bubble-tag-dot" aria-hidden="true" />
                    <span className="bubble-tag-label">{item.tag}</span>
                  </div>
                  <h4 className="bubble-title">{item.title}</h4>
                  <p className="bubble-subtitle">{item.subtitle}</p>
                </div>

                {/* Reaction particles */}
                {particles
                  .filter(p => p.bubbleId === item.id)
                  .map(p => (
                    <span
                      key={p.id}
                      className="bubble-floating-emoji"
                      style={{ left: `${p.x}px`, top: `${p.y}px` }}
                      aria-hidden="true"
                    >
                      {p.emoji}
                    </span>
                  ))}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
