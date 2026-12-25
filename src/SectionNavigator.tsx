import { sectionEase } from './scrollMotion';
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';

let cancelScroll: (() => void) | null = null;
export function stopSectionScroll() { cancelScroll?.(); }
export function setSectionNavigation(active: boolean, resettle = true) {
  const wasActive = isSectionNavigating();
  document.documentElement.dataset.sectionNavigation = String(active);
  if (active) window.dispatchEvent(new Event('sectionnavigation'));
  else if (wasActive && resettle) window.dispatchEvent(new Event('sectionnavigationend'));
}
export function isSectionNavigating() {
  return document.documentElement.dataset.sectionNavigation === 'true';
}

// Match position and speed where the short acceleration meets the cubic coast.
function headerEase(t: number) {
  const ramp = .12;
  const distance = 3 * ramp / (2 + ramp);
  return t < ramp
    ? distance * (t / ramp) ** 2
    : 1 - (1 - distance) * ((1 - t) / (1 - ramp)) ** 3;
}

export function smoothScrollToSection(targetId: string, motion: 'standard' | 'header' = 'standard') {
  stopSectionScroll();
  const target = document.getElementById(targetId);
  const destination = targetId === 'home' ? 0 : (target?.getBoundingClientRect().top ?? 0) + scrollY;
  smoothScrollToPosition(destination, motion);
}

/** Also supports the bottom edge of reading sections without temporary DOM anchors. */
export function smoothScrollToPosition(destination: number, motion: 'standard' | 'header' = 'standard') {
  stopSectionScroll();
  const targetY = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, destination));
  const from = scrollY;
  const screens = Math.abs(targetY - from) / innerHeight;
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches || targetY === from ? 0
    : motion === 'header' ? 1.3 * Math.min(1450, 900 + 90 * screens) : 460;
  const ease = motion === 'header' ? headerEase : sectionEase;
  const start = performance.now();
  let frame = 0;
  const cancel = (event?: Event) => {
    cancelAnimationFrame(frame);
    setSectionNavigation(false, !(event instanceof KeyboardEvent && event.key === 'Escape'));
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('pointerdown', cancel);
    window.removeEventListener('touchmove', cancel);
    window.removeEventListener('keydown', key);
    cancelScroll = null;
  };
  const key = (event: KeyboardEvent) => {
    if (['Escape', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancel(event);
  };
  cancelScroll = cancel;
  setSectionNavigation(true);
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('pointerdown', cancel);
  window.addEventListener('touchmove', cancel, { passive: true });
  window.addEventListener('keydown', key);
  const tick = (now: number) => {
    const t = duration ? Math.max(0, Math.min(1, (now - start) / duration)) : 1;
    const eased = ease(t);
    window.scrollTo({ top: from + (targetY - from) * eased, behavior: 'instant' });
    if (t < 1) frame = requestAnimationFrame(tick);
    else cancel();
  };
  frame = requestAnimationFrame(tick);
}

/* ──────────────────────────────────────────────────────────
   Section definitions — ordered top to bottom on the page
   ────────────────────────────────────────────────────────── */
export const SECTIONS = [
  { id: 'home',       label: 'Home',       desc: 'Home' },
  { id: 'desk',       label: '3D Room',    desc: 'My Room in 3D' },
  { id: 'projects',   label: 'Projects',   desc: 'Putting ideas to work' },
  { id: 'about',      label: 'About',      desc: 'Past lifetimes' },
  { id: 'leadership', label: 'Leadership', desc: 'Leadership' },
  { id: 'contact', label: "Let's connect!", desc: "Let's connect!" },
] as const;

/**
 * Unified Slim Vertical Section Navigator:
 * - Thinner, more compact geometry
 * - Custom responsive description tabs on hover for arrows and dots
 * - Dynamic background color matching the active section (including #d2c9bb in the 3D room)
 * - Ultra-smooth slow-in slow-out transitions on all state changes
 */
export function SectionNav() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [justClicked, setJustClicked] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; position: number; grabOffset: number } | null>(null);
  const [trackGeometry, setTrackGeometry] = useState({ first: 0, span: 0 });
  const [marker, setMarker] = useState(0);
  const [dragging, setDragging] = useState(false);
  const clickTimeout = useRef<number>(0);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const dots = track.querySelectorAll<HTMLElement>('.section-nav-dot');
      const first = dots[0], last = dots[dots.length - 1];
      if (first && last) setTrackGeometry({ first: first.offsetTop + first.offsetHeight / 2, span: last.offsetTop - first.offsetTop });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  // Frame-accurate active section detection on scroll & resize
  useEffect(() => {
    let frame = 0;
    let tops: number[] = [];
    let walkthroughEnd = 0;
    const walkthrough = SECTIONS.findIndex(section => section.id === 'about');
    const measure = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      tops = SECTIONS.map(sec => sec.id === 'home' ? 0 : Math.min(max, (document.getElementById(sec.id)?.getBoundingClientRect().top ?? 0) + scrollY));
      walkthroughEnd = tops[walkthrough] + Math.max(0, (document.getElementById('about')?.offsetHeight ?? 0) - innerHeight);
      schedule();
    };
    const updateActive = () => {
      frame = 0;
      if (drag.current) return;
      let index = 0;
      while (index < tops.length - 2 && scrollY > tops[index + 1]) index++;
      const start = index === walkthrough ? walkthroughEnd : tops[index];
      const position = Math.min(tops.length - 1, index + Math.max(0, scrollY - start) / Math.max(1, tops[index + 1] - start));
      setMarker(position);
      setActiveIdx(Math.round(position));
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(updateActive); };
    measure();
    const layout = new ResizeObserver(measure);
    const observeLayout = () => {
      layout.disconnect();
      document.querySelectorAll('main, .site-header, .intro, .section-buffer, main > section, .portfolio > section').forEach(element => layout.observe(element));
      measure();
    };
    observeLayout();
    // The lazy room replaces an equal-height placeholder, which need not
    // trigger a resize. Refresh its cached stop and observe the new section.
    const structure = new MutationObserver(observeLayout);
    const main = document.querySelector('main');
    if (main) structure.observe(main, { childList: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      stopSectionScroll();
      clearTimeout(clickTimeout.current);
      setSectionNavigation(false);
      layout.disconnect();
      structure.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
    };
  }, []);

  const goTo = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(SECTIONS.length - 1, idx));
    smoothScrollToSection(SECTIONS[clamped].id);

    // Visual feedback pulse on click
    setJustClicked(true);
    window.clearTimeout(clickTimeout.current);
    clickTimeout.current = window.setTimeout(() => setJustClicked(false), 700);
  }, []);

  useEffect(() => {
    const blur = () => {
      if (!drag.current) return;
      const index = Math.round(drag.current.position);
      drag.current = null;
      setDragging(false);
      goTo(index);
    };
    window.addEventListener('blur', blur);
    return () => window.removeEventListener('blur', blur);
  }, [goTo]);

  const goPrev = useCallback(() => goTo(activeIdx - 1), [activeIdx, goTo]);
  const goNext = useCallback(() => goTo(activeIdx + 1), [activeIdx, goTo]);

  const moveMarker = (clientY: number) => {
    const dots = trackRef.current?.querySelectorAll<HTMLElement>('.section-nav-dot');
    if (!dots?.length || !drag.current) return;
    const first = dots[0].getBoundingClientRect(), last = dots[dots.length - 1].getBoundingClientRect();
    const raw = Math.max(0, Math.min(SECTIONS.length - 1, (clientY - drag.current.grabOffset - first.top - first.height / 2) / (last.top - first.top) * (SECTIONS.length - 1)));
    // Smooth attraction to each detent, without trapping the thumb there.
    const nearest = Math.round(raw), delta = raw - nearest;
    const position = nearest + delta * (.35 + .65 * Math.abs(delta) * 2);
    drag.current.position = position;
    setMarker(position);
    setActiveIdx(Math.round(position));
    const low = Math.floor(position), high = Math.min(SECTIONS.length - 1, low + 1);
    const top = (i: number) => SECTIONS[i].id === 'home' ? 0 : Math.min(document.documentElement.scrollHeight - innerHeight, (document.getElementById(SECTIONS[i].id)?.getBoundingClientRect().top ?? 0) + scrollY);
    window.scrollTo({ top: top(low) + (top(high) - top(low)) * (position - low), behavior: 'instant' });
  };
  const finishDrag = () => {
    if (!drag.current) return;
    const index = Math.round(drag.current.position);
    drag.current = null;
    setDragging(false);
    setSectionNavigation(false);
    goTo(index);
  };

  const isFirst = activeIdx === 0;
  const isLast = activeIdx === SECTIONS.length - 1;
  const isRoom = SECTIONS[activeIdx].id === 'desk';

  return (
    <aside
      className={`section-nav-rail ${hovered || justClicked || dragging ? 'is-expanded' : ''} ${justClicked ? 'is-clicked' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="navigation"
      aria-label="Page section navigation"
      data-theme={isRoom ? 'room' : 'paper'}
    >
      <div className="section-nav-shell" data-theme={isRoom ? 'room' : 'paper'}>
        {/* Top / Up Arrow */}
        <button
          type="button"
          className="section-nav-arrow section-nav-arrow--up"
          onClick={goPrev}
          disabled={isFirst}
          aria-label={isFirst ? 'At the top of the page' : `Previous: ${SECTIONS[Math.max(0, activeIdx - 1)].label}`}
        >
          <svg className="section-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="18 15 12 9 6 15" />
          </svg>
          <span className="section-nav-tab" aria-hidden="true">
            <span className="section-nav-tab-label">{isFirst ? 'Top of page' : `Previous · ${SECTIONS[activeIdx - 1].label}`}</span>
          </span>
        </button>

        {/* Vertically aligned section indicator dots */}
        <div ref={trackRef} className={`section-nav-dots ${dragging ? 'is-dragging' : ''}`}>
          <button type="button" className="section-nav-thumb" role="slider" aria-label="Scroll through sections"
            aria-orientation="vertical" aria-valuemin={1} aria-valuemax={SECTIONS.length} aria-valuenow={activeIdx + 1} aria-valuetext={SECTIONS[activeIdx].label}
            style={{ top: `${trackGeometry.first + trackGeometry.span * marker / (SECTIONS.length - 1)}px` }}
            onPointerDown={event => {
              stopSectionScroll();
              event.currentTarget.setPointerCapture(event.pointerId);
              const bounds = event.currentTarget.getBoundingClientRect();
              drag.current = { pointer: event.pointerId, position: marker, grabOffset: event.clientY - bounds.top - bounds.height / 2 };
              setDragging(true);
              setSectionNavigation(true);
              event.preventDefault();
            }}
            onPointerMove={event => { if (drag.current?.pointer === event.pointerId) moveMarker(event.clientY); }}
            onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
            onKeyDown={event => {
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? SECTIONS.length - 1 : ['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key) ? activeIdx + 1 : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key) ? activeIdx - 1 : null;
              if (next !== null) { event.preventDefault(); event.stopPropagation(); goTo(next); }
            }}>
            <span className="section-nav-grip" />
            <span className="section-nav-tab" aria-hidden="true">
              <span className="section-nav-tab-idx">{String(activeIdx + 1).padStart(2, '0')}</span>
              <span className="section-nav-tab-label">{SECTIONS[activeIdx].desc}</span>
            </span>
          </button>
          {SECTIONS.map((sec, i) => {
            const isActive = i === activeIdx;
            return (
              <button
                key={sec.id}
                type="button"
                className={`section-nav-dot ${isActive ? 'is-active' : ''}`}
                onClick={() => goTo(i)}
                aria-current={isActive ? 'location' : undefined}
                aria-label={`Section ${i + 1} of ${SECTIONS.length}: ${sec.label}`}
              >
                <span className="section-nav-pip" />
                <span className="section-nav-tab" aria-hidden="true">
                  <span className="section-nav-tab-idx">0{i + 1}</span>
                  <span className="section-nav-tab-label">{sec.desc}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom / Down Arrow */}
        <button
          type="button"
          className="section-nav-arrow section-nav-arrow--down"
          onClick={goNext}
          disabled={isLast}
          aria-label={isLast ? 'At the bottom of the page' : `Next: ${SECTIONS[Math.min(SECTIONS.length - 1, activeIdx + 1)].label}`}
        >
          <svg className="section-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
          <span className="section-nav-tab" aria-hidden="true">
            <span className="section-nav-tab-label">{isLast ? 'End of page' : `Next · ${SECTIONS[activeIdx + 1].label}`}</span>
          </span>
        </button>
      </div>
    </aside>
  );
}
