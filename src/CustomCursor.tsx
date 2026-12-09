import { useEffect, useState, useRef } from 'react';

export function CustomCursor() {
  const [isHovering, setIsHovering] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const animFrameId = useRef<number | null>(null);

  useEffect(() => {
    // Only enable on fine pointer devices (desktop with mouse)
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }

    document.body.classList.add('has-custom-cursor');

    function onMouseMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return;
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }

      setIsVisible(true);

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest(
          'button, a, input, textarea, select, [role="button"], [tabindex], ' +
          '.interactive-hover, .portrait-photo-frame, .floating-3d-bubble, ' +
          '.room-stage, .section-v-arrow, [data-interactive]'
        ) !== null ||
          target.tagName.toLowerCase() === 'canvas')
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    }

    function onMouseDown() {
      setIsClicking(true);
    }

    function onMouseUp() {
      setIsClicking(false);
    }

    function onMouseLeave() {
      setIsVisible(false);
    }

    function onMouseEnter() {
      setIsVisible(true);
    }

    window.addEventListener('pointermove', onMouseMove, { passive: true });
    window.addEventListener('pointerdown', onMouseDown, { passive: true });
    window.addEventListener('pointerup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    // Ultra-smooth follower loop using requestAnimationFrame directly on the DOM
    function renderLoop() {
      // Smooth linear interpolation for ring
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * 0.18;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * 0.18;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%, -50%)`;
      }

      animFrameId.current = requestAnimationFrame(renderLoop);
    }

    animFrameId.current = requestAnimationFrame(renderLoop);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMouseMove);
      window.removeEventListener('pointerdown', onMouseDown);
      window.removeEventListener('pointerup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div className="custom-cursor-layer" aria-hidden="true">
      {/* Outer trailing magnetic ring */}
      <div
        ref={ringRef}
        className={`custom-cursor-ring ${isHovering ? 'is-hovering' : ''} ${isClicking ? 'is-clicking' : ''}`}
      >
        <span className="ring-inner-visual" />
      </div>

      {/* Inner precise dot */}
      <div
        ref={dotRef}
        className={`custom-cursor-dot ${isHovering ? 'is-hovering' : ''}`}
      />
    </div>
  );
}
