import { useEffect } from 'react';
import { isSectionNavigating, SECTIONS } from './SectionNavigator';

function normalizeWheelDelta(event: WheelEvent) {
  let dy = event.deltaY;
  if (event.deltaMode === 1) dy *= 32;
  else if (event.deltaMode === 2) dy *= window.innerHeight * 0.85;
  return dy;
}

function hasScrollableAncestor(target: EventTarget | null, deltaY: number) {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.documentElement && node !== document.body) {
    if (node.scrollHeight > node.clientHeight + 1) {
      const overflowY = getComputedStyle(node).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll') {
        const canDown = deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1;
        const canUp = deltaY < 0 && node.scrollTop > 1;
        if (canDown || canUp) return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Viscous wheel scroll with subtle damping and near-immediate stop on release.
 * Applies stronger resistance inside a section and lighter resistance between sections.
 */
export function useViscousScroll(suspended: boolean) {
  useEffect(() => {
    if (suspended) return;
    let frame = 0;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let lastTime = 0;
    let lastWheelAt = 0;

    // Cache section document-Y spans so wheel events never force synchronous layout.
    let cachedScrollHeight = -1;
    let sectionSpans: Array<{ top: number; bottom: number }> = [];
    const invalidateSpans = () => { cachedScrollHeight = -1; };
    const ensureSpans = () => {
      const sh = document.documentElement.scrollHeight;
      if (sh === cachedScrollHeight && sectionSpans.length) return;
      cachedScrollHeight = sh;
      const scrollYNow = window.scrollY;
      sectionSpans = [];
      for (const { id } of SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (id === 'home') {
          const introBottom = document.querySelector('.intro')?.getBoundingClientRect().bottom ?? 0;
          sectionSpans.push({ top: 0, bottom: scrollYNow + introBottom });
        } else {
          const rect = el.getBoundingClientRect();
          sectionSpans.push({ top: scrollYNow + rect.top, bottom: scrollYNow + rect.bottom });
        }
      }
    };

    const withinSectionFactor = (scrollYNow: number) => {
      ensureSpans();
      const height = window.visualViewport?.height ?? window.innerHeight;
      let maxCoverage = 0;
      for (let i = 0; i < sectionSpans.length; i++) {
        const top = sectionSpans[i].top - scrollYNow;
        const bottom = sectionSpans[i].bottom - scrollYNow;
        const visible = Math.max(0, Math.min(bottom, height) - Math.max(top, 0));
        const coverage = visible / Math.max(1, height);
        if (coverage > maxCoverage) maxCoverage = coverage;
      }
      const t = Math.max(0, Math.min(1, (maxCoverage - 0.55) / 0.35));
      return t * t * (3 - 2 * t);
    };

    const stop = () => {
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      currentY = window.scrollY;
      targetY = currentY;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - (lastTime || now - 16)) / 1000));
      lastTime = now;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY));

      // High viscous damping: smooth while scrolling, stops almost immediately on release.
      const idleMs = now - lastWheelAt;
      const damping = idleMs > 55 ? 36 : 24;
      const diff = targetY - currentY;
      if (Math.abs(diff) <= 0.45) {
        currentY = targetY;
        window.scrollTo({ top: currentY, behavior: 'instant' });
        return;
      }
      currentY += diff * (1 - Math.exp(-damping * dt));
      window.scrollTo({ top: currentY, behavior: 'instant' });
      frame = requestAnimationFrame(tick);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      if (isSectionNavigating() || document.getElementById('root')?.inert || document.querySelector('dialog[open]')) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      const rawDy = normalizeWheelDelta(event);
      if (Math.abs(rawDy) < 0.5) return;
      if (hasScrollableAncestor(event.target, rawDy)) return;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if ((rawDy < 0 && window.scrollY <= 0) || (rawDy > 0 && window.scrollY >= maxScroll)) return;

      event.preventDefault();

      // Resync if native scroll moved the page since our last frame.
      if (!frame) {
        currentY = window.scrollY;
        targetY = currentY;
      }

      // More viscous resistance inside a section (0.56x), lighter between sections (0.92x).
      const inside = withinSectionFactor(currentY);
      const gain = 0.92 - inside * 0.36;
      const step = rawDy * gain;

      // Clamp target lead tightly so no floaty momentum accumulates after lifting fingers.
      const maxLead = inside > 0.5 ? 95 : 135;
      targetY = Math.max(0, Math.min(maxScroll, targetY + step));
      const lead = targetY - currentY;
      if (Math.abs(lead) > maxLead) targetY = currentY + Math.sign(lead) * maxLead;

      lastWheelAt = performance.now();
      if (!frame) {
        lastTime = lastWheelAt;
        frame = requestAnimationFrame(tick);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(event.key)) stop();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', invalidateSpans, { passive: true });
    window.addEventListener('sectionnavigation', stop);
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', invalidateSpans);
      window.removeEventListener('sectionnavigation', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', stop);
    };
  }, [suspended]);
}
