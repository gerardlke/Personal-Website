import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { asset } from './assets';
import type { LeadershipPhoto } from './leadershipGlobeContent';
import { leadershipPhotos } from './leadershipPhotos';
import type { createLeadershipGlobe } from './leadershipGlobeScene';
import { createLeadershipJourney } from './leadershipJourney';
import { LeadershipTrail } from './LeadershipTrail';
import { PhotoLettering } from './PhotoLettering';
import './LeadershipGlobe.css';

function PrintImage({ photo }: { photo: LeadershipPhoto }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo.image]);
  return photo.image && !failed
    ? <img src={photo.image} alt={photo.alt ?? photo.title} draggable={false} onError={() => setFailed(true)}/>
    : <span className="lg-empty-print">{failed ? 'Image unavailable. Story still available.' : 'Photograph to come'}</span>;
}

function bounce(el: Element, peak: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.getAnimations().filter(a => a.id === 'photo-feedback').forEach(a => a.cancel());
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + peak + ')' },
    { transform: 'scale(.97)' }, { transform: 'scale(1)' }],
    { id: 'photo-feedback', duration: 360, easing: 'ease-out' });
}

function PhotoComment({ photo, closing, fallback, close, tilt }: {
  tilt?: NonNullable<ReturnType<typeof createLeadershipGlobe>>['tilt'];
  photo: LeadershipPhoto; closing: boolean; fallback: boolean; close: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const key = 'leadership-like:' + photo.id;
  const [liked, setLiked] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });
  const date = photo.takenOn ? new Date(photo.takenOn + 'T00:00:00Z') : null;
  useEffect(() => { closeButton.current?.focus({ preventScroll: true }); }, []);
  const lettering = <PhotoLettering title={photo.title} closing={closing}/>;
  const print = <button ref={closeButton} type="button" className={fallback ? 'lg-sign-image' : 'lg-print-hit'}
    aria-label="Close photograph" onClick={close}
    onPointerMove={event => {
      if (event.pointerType === 'mouse') tilt?.(event.nativeEvent.offsetX, event.nativeEvent.offsetY);
    }}
    onPointerLeave={() => tilt?.()}>
    {fallback && <><PrintImage photo={photo}/>{lettering}</>}
  </button>;
  return <div className={`lg-sign-layer${closing ? ' is-closing' : ''}${fallback ? ' is-fallback' : ''}`}>
    {!fallback && <>{print}<div className="lg-ink">{lettering}</div></>}
    <article className="lg-sign" aria-labelledby="lg-photo-title" aria-live="polite">
      {fallback && print}
      <div className="lg-comment-pop">
      <div className="lg-comment" onClick={event => bounce(event.currentTarget, 1.035)}>
        <img className="lg-avatar" src={asset('assets/gerard-440.jpg')} alt="" draggable={false}/>
        <div className="lg-comment-head">
          <h3 id="lg-photo-title">{photo.title}</h3>
          {date && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === photo.takenOn &&
            <time dateTime={photo.takenOn}>
              {date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
            </time>}
        </div>
        <button type="button" className="lg-like" aria-label={'Like ' + photo.title} aria-pressed={liked}
          onClick={event => {
            event.stopPropagation();
            setLiked(!liked);
            try {
              if (liked) localStorage.removeItem(key);
              else localStorage.setItem(key, '1');
            } catch { /* Private browsing can disable storage. Keep the current reaction. */ }
            bounce(event.currentTarget.firstElementChild!, liked ? .8 : 1.48);
          }}><Heart size={17} fill={liked ? 'currentColor' : 'none'} strokeWidth={1.8}/>
          <small aria-live="polite">{liked ? '1 like' : '0 likes'}</small>
        </button>
        <p tabIndex={0} role="region" aria-label="Photograph description">{photo.description}</p>
      </div>
      </div>
    </article>
  </div>;
}

export function LeadershipGlobe() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof createLeadershipGlobe>>(null);
  const pendingPhoto = useRef<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null), closeTimer = useRef(0);
  const taglineTimer = useRef(0), hasRevealedTagline = useRef(false);
  const [selected, setSelected] = useState<LeadershipPhoto | null>(null);
  const [journey] = useState(createLeadershipJourney);
  const [closing, setClosing] = useState(false);
  const [tagline, setTagline] = useState<{ mode: 'initial' | 'enter' | 'exit'; cycle: number }>({ mode: 'initial', cycle: 0 });
  const [station, setStation] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false), [ready, setReady] = useState(false), [dragging, setDragging] = useState(false);
  function triggerTagline(mode: 'enter' | 'exit', delay = 0) {
    clearTimeout(taglineTimer.current);
    const run = () => setTagline(prev => ({ mode, cycle: prev.cycle + 1 }));
    if (delay <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    else taglineTimer.current = window.setTimeout(run, delay);
  }
  function open(photo: LeadershipPhoto, trigger: HTMLElement | null) {
    clearTimeout(closeTimer.current); returnFocus.current = trigger;
    const wasSelected = selected !== null && !closing;
    journey.request(photo.placementId ?? photo.groupId);
    setExpandedId(null); setClosing(false); setSelected(photo);
    if (controller.current) controller.current.inspect(photo.id);
    else pendingPhoto.current = photo.id;
    if (!wasSelected && hasRevealedTagline.current) triggerTagline('exit', 160);
  }
  function close(restore = true) {
    pendingPhoto.current = null;
    controller.current?.inspect(null); setClosing(true); clearTimeout(closeTimer.current);
    hasRevealedTagline.current = true;
    triggerTagline('enter', 0);
    closeTimer.current = window.setTimeout(() => {
      setSelected(null); setClosing(false);
      if (restore) returnFocus.current?.focus({ preventScroll: true });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
  }
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const revealObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || hasRevealedTagline.current) return;
      hasRevealedTagline.current = true;
      revealObserver.disconnect();
      triggerTagline('enter', 120);
    }, { threshold: 0.25 });
    revealObserver.observe(el);
    return () => { revealObserver.disconnect(); clearTimeout(taglineTimer.current); };
  }, []);
  useEffect(() => {
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import('./leadershipGlobeScene').then(({ createLeadershipGlobe }) => {
        if (!alive) return;
        controller.current = createLeadershipGlobe(host.current!, id => {
          const photo = leadershipPhotos.find(photo => photo.id === id); if (photo) open(photo, host.current);
        }, () => { if (alive) setFallback(true); }, journey, setExpandedId);
        // Keyboard access is available before the lazy scene has finished loading.
        if (pendingPhoto.current) controller.current?.inspect(pendingPhoto.current);
        pendingPhoto.current = null;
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
  return <div ref={sectionRef} className={`leadership-globe ${selected && !closing ? 'is-active' : ''} ${fallback ? 'has-fallback' : ''}`} onKeyDown={event => { if (event.key === 'Escape' && selected) { event.preventDefault(); close(); } }}>
    <header className="lg-heading">
      <h2>My Leadership<br/><em>Journey</em></h2>
      <div className={`lg-tagline-reveal is-${tagline.mode}`} data-tagline-state={tagline.mode}>
        <span key={`wall-${tagline.mode}-${tagline.cycle}`} className="lg-tagline-wall" aria-hidden="true" />
        <p className="lg-tagline">
          <span className="lg-tagline-line"><span key={`w0-${tagline.mode}-${tagline.cycle}`} className="lg-tagline-word">People.</span></span>
          <span className="lg-tagline-line"><span key={`w1-${tagline.mode}-${tagline.cycle}`} className="lg-tagline-word">Process.</span></span>
          <span className="lg-tagline-line"><span key={`w2-${tagline.mode}-${tagline.cycle}`} className="lg-tagline-word">Product.</span></span>
        </p>
      </div>
    </header>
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
    <p id="lg-instructions" className="sr-only">Drag to rotate, click to inspect!</p><span id="lg-keyboard-instructions" className="sr-only">Arrow keys to explore. Home to reset. Escape to close.</span>
    <aside className={`lg-photo-access ${fallback ? 'lg-browser' : ''}`} aria-label="Leadership photographs">
      <h3>People & moments</h3>{fallback && <p>The 3D globe is unavailable. Explore every photograph and story here.</p>}
      {leadershipPhotos.map(photo => <button type="button" key={photo.id} data-photo-id={photo.id} aria-expanded={selected?.id === photo.id && !closing} onClick={event => open(photo, event.currentTarget)} onFocus={event => { if (event.currentTarget.matches(':focus-visible')) controller.current?.preview(photo.id); }}><span className="lg-thumbnail"><PrintImage photo={photo}/></span><span>{photo.title}{!photo.image && <small>Photo to come</small>}</span></button>)}
    </aside>
    {selected && (fallback || expandedId === selected.id) &&
      <PhotoComment key={selected.id} photo={selected} closing={closing} fallback={fallback} tilt={controller.current?.tilt} close={() => close()}/>}
  </div>;
}
