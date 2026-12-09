import { useState, useRef, useEffect, useCallback, type PointerEvent } from 'react';

export interface DynamicBubbleData {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  placement: 'left-top' | 'right-top' | 'left-bottom' | 'bottom-center' | 'top-center';
  icon?: 'sparkles' | 'quote' | 'coffee';
}

const DEFAULT_BUBBLES: DynamicBubbleData[] = [
  {
    id: 'intro',
    tag: 'Gerard',
    title: 'Hey there, I’m Gerard.',
    subtitle: 'Always happy to talk systems, code, or softball.',
    placement: 'left-top',
    icon: 'sparkles',
  },
  {
    id: 'drink',
    tag: 'Daily Fuel',
    title: 'Kopi C Peng Siu Dai',
    subtitle: 'Less sugar, full speed ahead.',
    placement: 'right-top',
    icon: 'coffee',
  },
  {
    id: 'quote',
    tag: 'Mindset',
    title: 'First make it work.',
    subtitle: 'Then make it right, then make it fast.',
    placement: 'left-bottom',
    icon: 'quote',
  },
];

const EMOJI_CYCLES = ['❤️', '😂', '😊', '☕', '🔥', '✨', '💯', '🚀'];

/** Gap between the photo edge and bubble perimeter at closest approach */
const GAP = 16;

/** Orbital radius multiplier (balanced clearance from profile photo) */
const ORBIT_RADIUS_SCALE = 1.05;

/** Minimum angular separation between two bubbles to avoid overlapping (~54.4 deg) */
const MIN_SEPARATION = 0.95;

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
  const [isResizing, setIsResizing] = useState(false);

  const bubbleRefs = useRef<Record<string, HTMLDivElement | null>>({});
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

  // Track window resize to activate smooth transition only during size changes
  useEffect(() => {
    let resizeTimer: number;
    const handleResize = () => {
      setIsResizing(true);
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => setIsResizing(false), 380);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(resizeTimer);
    };
  }, []);

  // Main 60fps RAF loop: multi-body collision, tension physics, arrow tracking to corners
  useEffect(() => {
    let animId: number;
    let prevLayouts: Record<string, BubbleComputedLayout> = {};

    const update = () => {
      const photoEl = photoRef?.current;
      if (!photoEl) {
        animId = requestAnimationFrame(update);
        return;
      }

      const photoRect = photoEl.getBoundingClientRect();
      const photoCx = photoRect.left + photoRect.width / 2;
      const photoCy = photoRect.top + photoRect.height / 2;
      const photoR = photoRect.width / 2;
      const viewH = window.innerHeight;
      const viewW = window.innerWidth;

      const isDragging = dragRef.current.isDragging;
      const activeId = dragRef.current.activeId;

      const states = bubblePhysicsRef.current;
      const bubbleIds = bubbles.map(b => b.id);

      // 1. Physics update for non-dragged bubbles (slow descent back, persistent rotated angle with heavy friction)
      bubbleIds.forEach(id => {
        const s = states[id];
        if (!s) return;

        if (isDragging && activeId === id) {
          // Dragged bubble is driven strictly by cursor in 2D space
        } else {
          // Slow descent return to nominal orbit:
          // Pulling away return: 0.045 ease-out
          // Pulling inward return: 0.030 ease-out (slightly slower than pulling away)
          if (s.radialOffset > 0.05) {
            s.radialOffset += (0 - s.radialOffset) * 0.045;
          } else if (s.radialOffset < -0.05) {
            s.radialOffset += (0 - s.radialOffset) * 0.030;
          } else {
            s.radialOffset = 0;
          }

          // Heavy friction damping so spin stops promptly with high resistance
          s.velocity *= 0.55;
          if (Math.abs(s.velocity) < 0.0001) s.velocity = 0;
          s.angle += s.velocity;
        }
      });

      // 2. Intelligent Obstacle Avoidance: slow-descent glide away from restricted text areas
      const introEl = document.querySelector('.intro-copy') as HTMLElement | null;
      if (introEl) {
        const iRect = introEl.getBoundingClientRect();
        // Generous safety clearance margin around the text block
        const padX = 24;
        const padY = 18;
        const obsLeft = iRect.left - padX;
        const obsRight = iRect.right + padX;
        const obsTop = iRect.top - padY;
        const obsBottom = iRect.bottom + padY;

        const obsCx = (obsLeft + obsRight) / 2;
        const obsCy = (obsTop + obsBottom) / 2;
        const angleToText = Math.atan2(obsCy - photoCy, obsCx - photoCx);

        bubbleIds.forEach(id => {
          // While actively held by pointer, let the user place it freely
          if (isDragging && activeId === id) return;

          const s = states[id];
          const el = bubbleRefs.current[id];
          if (!s || !el) return;

          const bw = el.offsetWidth || 230;
          const bh = el.offsetHeight || 90;

          // Calculate current bubble boundary box at its 1.5x orbit angle
          const cosA = Math.cos(s.angle);
          const sinA = Math.sin(s.angle);
          const halfW = bw / 2;
          const halfH = bh / 2;
          const boundaryR = Math.sqrt((halfW * cosA) ** 2 + (halfH * sinA) ** 2);
          const baseR = (photoR + GAP + boundaryR) * ORBIT_RADIUS_SCALE;
          const totalR = baseR + s.radialOffset;
          const bcx = photoCx + totalR * cosA;
          const bcy = photoCy + totalR * sinA;
          const bx = bcx - halfW;
          const by = bcy - halfH;

          // 2D AABB intersection check with text obstacle
          const overlapX = Math.min(bx + bw, obsRight) - Math.max(bx, obsLeft);
          const overlapY = Math.min(by + bh, obsBottom) - Math.max(by, obsTop);

          if (overlapX > 0 && overlapY > 0) {
            // Overlapping restricted area: smooth slow descent glide away (no springy velocity bounce)
            const deltaA = unwrapDelta(angleToText, s.angle);
            const pushDir = deltaA >= 0 ? -1 : 1;

            // Decelerating ease-out rate that gently lands right outside the restricted border
            const overlapRatio = Math.min(1, Math.max(0.18, (overlapX * overlapY) / 9000));
            const glideStep = 0.015 * overlapRatio;

            s.angle += pushDir * glideStep;
            // Zero out momentum so motion is a pure calm glide without bouncy overshoot
            s.velocity = 0;
          }
        });
      }

      // 3. Multi-body collision detection & smooth elastic cushion response
      // Run 2 iterations to propagate gentle push forces through multiple adjacent bubbles
      for (let iter = 0; iter < 2; iter++) {
        for (let i = 0; i < bubbleIds.length; i++) {
          for (let j = i + 1; j < bubbleIds.length; j++) {
            const idA = bubbleIds[i];
            const idB = bubbleIds[j];
            const sA = states[idA];
            const sB = states[idB];
            if (!sA || !sB) continue;

            // Angular separation between bubble A and bubble B
            const diff = unwrapDelta(sA.angle, sB.angle);
            const dist = Math.abs(diff);

            if (dist < MIN_SEPARATION) {
              const overlap = MIN_SEPARATION - dist;
              const sign = diff >= 0 ? 1 : -1;

              if (isDragging && activeId === idA) {
                // Dragged A pushes B away with smooth displacement
                sB.angle -= sign * overlap * 0.25;
                sB.velocity = 0;
              } else if (isDragging && activeId === idB) {
                // Dragged B pushes A away with smooth displacement
                sA.angle += sign * overlap * 0.25;
                sA.velocity = 0;
              } else {
                // Both free: smooth soft parting with no bouncy velocity addition
                sA.angle += sign * (overlap * 0.08);
                sB.angle -= sign * (overlap * 0.08);
                sA.velocity = 0;
                sB.velocity = 0;
              }
            }
          }
        }
      }

      // 4. Compute position, nearest edge, and seamless arrow positioning
      const nextLayouts: Record<string, BubbleComputedLayout> = {};
      let changed = false;

      bubbles.forEach(b => {
        const el = bubbleRefs.current[b.id];
        const bw = el ? el.offsetWidth : 230;
        const bh = el ? el.offsetHeight : 90;

        const s = states[b.id] || { angle: BUBBLE_HOME_ANGLES[b.id] ?? 0, velocity: 0, radialOffset: 0 };
        const alpha = s.angle;

        // Accurate ellipse boundary to guarantee uniform GAP around 360 degrees
        const cosA = Math.cos(alpha);
        const sinA = Math.sin(alpha);
        const halfW = bw / 2;
        const halfH = bh / 2;
        const boundaryR = Math.sqrt((halfW * cosA) ** 2 + (halfH * sinA) ** 2);

        // Position bubble center at 1.5x increased orbital radius in viewport coordinates
        const baseR = (photoR + GAP + boundaryR) * ORBIT_RADIUS_SCALE;
        const totalR = baseR + s.radialOffset;
        const bcx = photoCx + totalR * cosA;
        const bcy = photoCy + totalR * sinA;

        let bx = bcx - halfW;
        let by = bcy - halfH;

        // Horizontally clamp within narrow mobile viewports when resting;
        // Never clamp vertically so bubbles stay locked in their exact relative position to the photo during scroll
        if (!isDragging) {
          const pad = 8;
          bx = Math.max(pad, Math.min(viewW - bw - pad, bx));
        }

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

          el.style.left = `${layout.x.toFixed(1)}px`;
          el.style.top = `${layout.y.toFixed(1)}px`;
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

      animId = requestAnimationFrame(update);
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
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
      bubbleState.velocity = 0;
    }

    setDraggingId(id);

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
    <div className={`multi-bubbles-container ${isResizing ? 'is-window-resizing' : ''}`}>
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
