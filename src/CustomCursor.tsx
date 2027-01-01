import { useEffect, useRef } from 'react';

const nativeControls = 'dialog[open], input:not(.demo-timeline), textarea, select, [contenteditable]:not([contenteditable=false]), video[controls], audio[controls], iframe, :disabled, [aria-disabled=true]';
const draggable = '[data-draggable=true], [role=slider], .floating-3d-bubble, .floating-project, .lg-canvas, [data-toy-held=true]';
const actions = 'button, a[href], summary, [role=button], [role=tab], .interactive-hover, .portrait-photo-frame, .contact-card, .lg-comment, [data-interactive], .showcase-third-cell, .clinic-route-interactive li';

export function CustomCursor() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current!;
    const point = layer.querySelector<HTMLElement>('.custom-cursor-point')!;
    const ring = layer.querySelector<HTMLElement>('.custom-cursor-ring')!;
    const mouse = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let keyboardActive = false;
    let target: Element | null = null;
    let room: HTMLElement | null = null;
    let x = 0, y = 0, ringX = 0, ringY = 0;
    let frame = 0, last = 0, moved = false;
    let showcase = false, native = false;

    function reset() {
      if (frame) cancelAnimationFrame(frame);
      frame = last = 0;
      target = null;
      layer.hidden = true;
      delete layer.dataset.pressed;
      document.body.classList.remove('has-custom-cursor');
    }

    function draw(now: number) {
      frame = 0;
      if (moved) {
        point.style.transform = `translate3d(${x}px,${y}px,0)`;
        // The 3D room hit-tests different objects on the same canvas.
        if (room) setMode(room.style.cursor === 'pointer' ? 'action' : room.style.cursor === 'grab' ? 'drag' : 'default');
        moved = false;
      }
      if (!showcase) {
        const dx = ringX - x, dy = ringY - y;
        const distance = Math.hypot(dx, dy);
        // Keep the tip inside the halo, independent of input or display frequency.
        const trail = !last || reduced.matches ? 0 : Math.min(10, distance * Math.exp(-(now - last) / 42));
        const fraction = trail > .2 ? trail / distance : 0;
        ringX = x + dx * fraction;
        ringY = y + dy * fraction;
        ring.style.transform = `translate3d(${ringX}px,${ringY}px,0)`;
        if (fraction) frame = requestAnimationFrame(draw);
      }
      last = now;
      if (layer.hidden) {
        layer.hidden = false;
        document.body.classList.add('has-custom-cursor');
      }
    }

    function setMode(mode: 'drag' | 'action' | 'default') {
      if (layer.dataset.mode !== mode) layer.dataset.mode = mode;
    }

    function track(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !mouse.matches) {
        if (!layer.hidden || frame) reset();
        return;
      }
      // Scrolling after Tab can move a new pointer target under a stationary mouse.
      if (keyboardActive && event.type !== 'pointermove' && event.type !== 'pointerdown') return;
      keyboardActive = false;
      const next = event.target;
      if (!(next instanceof Element)) return;
      if (next !== target || event.type === 'pointerover') {
        native = Boolean(next.closest(nativeControls));
        if (native) {
          reset();
          target = next;
          return;
        }
        target = next;
        const arrow = Boolean(next.closest('.project-modal-backdrop, .room-project-deck'));
        if (showcase !== arrow) {
          showcase = arrow;
          layer.dataset.showcase = String(arrow);
          last = 0;
        }
        room = !arrow && next instanceof HTMLCanvasElement ? next.closest<HTMLElement>('.room-stage') : null;
        if (!room) setMode(next.closest(draggable) ? 'drag' : next.closest(actions) ? 'action' : 'default');
      }
      if (native) return;
      if (event.type === 'pointerdown') layer.dataset.pressed = 'true';
      if (event.type === 'pointerup') delete layer.dataset.pressed;
      x = event.clientX;
      y = event.clientY;
      moved = true;
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function keyboard(event: KeyboardEvent) {
      if (event.key === 'Tab' || event.key === 'Escape') {
        keyboardActive = true;
        reset();
      }
    }
    const controller = new AbortController();
    const options = { passive: true, capture: true, signal: controller.signal };
    for (const type of ['pointermove', 'pointerover', 'pointerdown', 'pointerup'] as const) {
      window.addEventListener(type, track, options);
    }
    window.addEventListener('keydown', keyboard, options);
    window.addEventListener('pointercancel', reset, options);
    window.addEventListener('blur', reset, { signal: controller.signal });
    document.addEventListener('mouseleave', reset, { signal: controller.signal });
    document.addEventListener('visibilitychange', reset, options);
    mouse.addEventListener('change', reset, options);
    return () => { controller.abort(); reset(); };
  }, []);

  return (
    <div ref={layerRef} className="custom-cursor-layer" hidden aria-hidden="true">
      <div className="custom-cursor-ring"><span className="ring-inner-visual" /></div>
      <div className="custom-cursor-point">
        <div className="custom-cursor-dot" />
        <svg className="custom-cursor-2d" viewBox="0 0 28 32" width="28" height="32">
          <path d="M2.5 2.5L2.5 26.2L8.9 20.1L13.3 29.3L17.4 27.3L13.1 18.2L22.5 18.2L2.5 2.5Z"
            strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
