import { useEffect } from 'react';
import { isSectionNavigating, SECTIONS, smoothScrollToSection, stopSectionScroll } from './SectionNavigator';

/** Capture only near an edge; long sections must remain readable in the middle. */
export function useSectionMagnet(suspended: boolean) {
  useEffect(() => {
    if (suspended) return;
    let timer = 0;
    let previous = scrollY;
    let direction = 1;
    const clear = () => clearTimeout(timer);
    const scroll = () => {
      clear();
      if (isSectionNavigating() || document.getElementById('root')?.inert || document.querySelector('dialog[open]')) return;
      if (Math.abs(scrollY - previous) > 1) direction = scrollY > previous ? 1 : -1;
      previous = scrollY;
      timer = window.setTimeout(() => {
        if (isSectionNavigating()) return;
        const height = window.visualViewport?.height ?? innerHeight;
        for (const { id } of SECTIONS.slice(3)) {
          const section = document.getElementById(id);
          if (!section) continue;
          const rect = section.getBoundingClientRect();
          // The end of a tall closing section is a valid reading position, not a departure.
          if (id === 'contact' && document.documentElement.scrollHeight - (scrollY + height) <= 2) continue;
          const visible = Math.max(0, Math.min(rect.bottom, height) - Math.max(rect.top, 0));
          if (visible < height * .8) continue;
          // Align the entry edge from either direction, never skip tall content.
          const offset = direction < 0 && rect.height > height + 2 ? rect.bottom - height : rect.top;
          if (Math.abs(offset) <= 2 || Math.abs(offset) > height * .2) continue;
          if (offset === rect.top) smoothScrollToSection(id);
          else {
            // Bottom alignment uses a transient anchor so the shared easing owns interruption.
            const anchor = document.createElement('span');
            anchor.id = 'section-bottom-anchor';
            anchor.style.cssText = `position:absolute;top:${rect.height - height}px;pointer-events:none`;
            section.append(anchor);
            smoothScrollToSection(anchor.id);
            anchor.remove();
          }
          break;
        }
      }, 180);
    };
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('wheel', clear, { passive: true });
    window.addEventListener('pointerdown', clear);
    window.addEventListener('keydown', clear);
    window.addEventListener('sectionnavigation', clear);
    return () => {
      clear(); stopSectionScroll();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('wheel', clear);
      window.removeEventListener('pointerdown', clear);
      window.removeEventListener('keydown', clear);
      window.removeEventListener('sectionnavigation', clear);
    };
  }, [suspended]);
}
