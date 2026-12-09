import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { asset } from './assets';
import { leadershipContinents, leadershipPhotos, type LeadershipPhoto } from './leadershipGlobeContent';
import type { createLeadershipGlobe } from './leadershipGlobeScene';
import { createLeadershipJourney } from './leadershipJourney';
import { LeadershipTrail } from './LeadershipTrail';
import './LeadershipGlobe.css';

function PrintImage({ photo }: { photo: LeadershipPhoto }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo.image]);
  return photo.image && !failed
    ? <img src={asset(photo.image)} alt={photo.alt ?? photo.title} draggable={false} onError={() => setFailed(true)}/>
    : <span className="lg-empty-print">{failed ? 'Image unavailable. Story still available.' : 'Photograph to come'}</span>;
}

/** Same slack-rope spring and gravity as the archived museum sign. */
function PhotoSign({ photo, closing, fallback, close }: { photo: LeadershipPhoto; closing: boolean; fallback: boolean; close: () => void }) {
  const sign = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const el = sign.current!, media = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    const animate = () => {
      cancelAnimationFrame(raf);
      if (closing) return;
      if (media.matches) { el.style.transform = 'none'; return; }
      let y = -window.innerHeight, velocity = 0, previous = performance.now();
      const tick = (now: number) => {
        const dt = Math.min((now - previous) / 1000, .025); previous = now;
        for (let n = 0; n < 4; n++) {
          const step = dt / 4, extension = Math.max(0, y + 12);
          velocity += (2400 - extension * 200 - (extension > 0 ? velocity * 9 : velocity * .5)) * step;
          y += velocity * step;
        }
        el.style.transform = `translateY(${y}px) rotate(${Math.max(-.8, Math.min(.8, velocity / 1200))}deg)`;
        if (Math.abs(y) > .15 || Math.abs(velocity) > .3) raf = requestAnimationFrame(tick);
        else el.style.transform = 'none';
      };
      el.style.transform = `translateY(${y}px)`; raf = requestAnimationFrame(tick);
    };
    animate(); media.addEventListener('change', animate);
    return () => { cancelAnimationFrame(raf); media.removeEventListener('change', animate); };
  }, [photo.id, closing]);
  useEffect(() => { if (!closing) closeButton.current?.focus({ preventScroll: true }); }, [photo.id, closing]);
  return <article ref={sign} className={`lg-sign ${closing ? 'is-closing' : ''}`} aria-labelledby="lg-photo-title" aria-live="polite">
    <span className="lg-rope lg-rope-left" aria-hidden="true"/><span className="lg-rope lg-rope-right" aria-hidden="true"/>
    <button ref={closeButton} type="button" aria-label="Close photograph" onClick={close}><X size={20}/></button>
    <div className="lg-sign-copy" role="region" aria-label="Photograph description" tabIndex={0}>{fallback && <div className="lg-sign-image"><PrintImage photo={photo}/></div>}
      <h3 id="lg-photo-title">{photo.title}</h3><p>{photo.description}</p>
      <small>{photo.groupId === 'to-sort' ? 'Photo association and description to confirm' : !photo.image ? 'Photograph to come' : leadershipContinents.find(group => group.id === photo.groupId)?.title}</small>
    </div>
  </article>;
}

export function LeadershipGlobe() {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof createLeadershipGlobe>>(null);
  const returnFocus = useRef<HTMLElement | null>(null), closeTimer = useRef(0);
  const [selected, setSelected] = useState<LeadershipPhoto | null>(null);
  const [journey] = useState(createLeadershipJourney);
  const [closing, setClosing] = useState(false);
  const [station, setStation] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false), [ready, setReady] = useState(false), [dragging, setDragging] = useState(false);
  function open(photo: LeadershipPhoto, trigger: HTMLElement | null) {
    clearTimeout(closeTimer.current); returnFocus.current = trigger;
    journey.request(photo.placementId ?? photo.groupId);
    setClosing(false); setSelected(photo); controller.current?.inspect(photo.id);
  }
  function close(restore = true) {
    controller.current?.inspect(null); setClosing(true); clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setSelected(null); setClosing(false);
      if (restore) returnFocus.current?.focus({ preventScroll: true });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300);
  }
  useEffect(() => {
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import('./leadershipGlobeScene').then(({ createLeadershipGlobe }) => {
        if (!alive) return;
        controller.current = createLeadershipGlobe(host.current!, id => {
          const photo = leadershipPhotos.find(photo => photo.id === id); if (photo) open(photo, host.current);
        }, () => { if (alive) setFallback(true); }, journey);
        setReady(true);
      }).catch(() => { if (alive) { setFallback(true); setReady(true); } });
    }, { rootMargin: '200px' });
    observer.observe(host.current!);
    return () => { alive = false; clearTimeout(closeTimer.current); observer.disconnect(); controller.current?.dispose(); controller.current = null; };
  }, []);
  useEffect(() => {
    if (!station) return;
    const dismiss = (event: PointerEvent | FocusEvent) => {
      if (!(event.target as Element | null)?.closest('.lg-trail button')) setStation(null);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setStation(null); };
    document.addEventListener('pointerdown', dismiss); document.addEventListener('focusin', dismiss); document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss); document.removeEventListener('focusin', dismiss); document.removeEventListener('keydown', escape);
    };
  }, [station]);
  return <div className={`leadership-globe ${selected && !closing ? 'is-active' : ''} ${fallback ? 'has-fallback' : ''}`} onKeyDown={event => { if (event.key === 'Escape' && selected) { event.preventDefault(); close(); } }}>
    <header className="lg-heading"><h2>My Leadership<br/><em>Journey</em></h2><p>A world of people.<br/>Moments that stay with me.</p></header>
    <div className="lg-stage"><div ref={host} className={`lg-canvas ${dragging ? 'is-dragging' : ''}`} role="group" aria-label="Rotatable leadership globe" aria-describedby="lg-instructions lg-keyboard-instructions" tabIndex={0}
      onKeyDown={event => { if (['Home', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); if (selected) close(false); controller.current?.key(event.key, event.shiftKey); } }}
      onPointerDown={event => { if (event.isPrimary && event.button === 0) { if (selected) close(false); controller.current?.start(event.pointerId, event.clientX, event.clientY); event.currentTarget.setPointerCapture(event.pointerId); } }}
      onPointerMove={event => { if (controller.current?.move(event.pointerId, event.clientX, event.clientY)) setDragging(true); }}
      onPointerUp={event => { controller.current?.end(event.pointerId, event.clientX, event.clientY); setDragging(false); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
      onPointerCancel={event => { controller.current?.end(event.pointerId, event.clientX, event.clientY, true); setDragging(false); }}
      onLostPointerCapture={event => { controller.current?.end(event.pointerId, event.clientX, event.clientY, true); setDragging(false); }}>
      {!ready && <p className="lg-loading" role="status">Bringing the world into view…</p>}
    </div></div>
    <LeadershipTrail journey={journey} selected={station} ready={ready} navigate={id => { if (selected) close(false); setStation(id); journey.request(id, true); controller.current?.rotate(id); }}/>
    <div className="lg-bottom"><p id="lg-instructions">Drag to rotate, click to inspect!</p><span id="lg-keyboard-instructions" className="sr-only">Arrow keys to explore. Home to reset. Escape to close.</span></div>
    <aside className={`lg-photo-access ${fallback ? 'lg-browser' : ''}`} aria-label="Leadership photographs">
      <h3>People & moments</h3>{fallback && <p>The 3D globe is unavailable. Explore every photograph and story here.</p>}
      {leadershipPhotos.map(photo => <button type="button" key={photo.id} data-photo-id={photo.id} aria-expanded={selected?.id === photo.id && !closing} onClick={event => open(photo, event.currentTarget)} onFocus={event => { if (event.currentTarget.matches(':focus-visible')) controller.current?.preview(photo.id); }}><span className="lg-thumbnail"><PrintImage photo={photo}/></span><span>{photo.title}{!photo.image && <small>Photo to come</small>}</span></button>)}
    </aside>
    {selected && <PhotoSign photo={selected} closing={closing} fallback={fallback} close={() => close()}/>}
  </div>;
}
