import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LeadershipJourney } from './leadershipJourney';
import { leadershipContinents } from './leadershipGlobeContent';
import { leadershipSun } from './leadershipSun';

const modulo = (n: number, length: number) => ((n % length) + length) % length;
const shortest = (from: number, to: number, length: number) => modulo(to - from + length / 2, length) - length / 2;

/** The two left-edge portals are one seam in a closed, measured route. */
export function LeadershipTrail({ journey, selected, ready, navigate }: {
  journey: LeadershipJourney; selected: string | null; ready: boolean; navigate: (id: string) => void;
}) {
  const [aircraft, setAircraft] = useState<HTMLDivElement | null>(null);
  const nav = useRef<HTMLElement>(null), destinationRef = useRef(journey.get().destination), reflow = useRef<() => void>(() => {});
  useEffect(() => {
    if (!aircraft || !ready) return;
    let alive = true, dispose: (() => void) | undefined;
    import('./leadershipPlane').then(({ createJourneyPlane }) => {
      if (!alive) return;
      dispose = createJourneyPlane(aircraft);
    }).catch(error => {
      if (alive) { aircraft.dataset.planeError = String(error); console.error('Leadership plane could not be drawn', error); }
    });
    return () => { alive = false; dispose?.(); delete aircraft.dataset.planeError; };
  }, [aircraft, ready]);
  useEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => reflow.current()); });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  useLayoutEffect(() => {
    const el = nav.current!, path = el.querySelector<SVGPathElement>('.lg-route')!;
    const planes = [...el.querySelectorAll<HTMLDivElement>('.lg-plane')];
    const bodies = planes.map(plane => plane.querySelector<HTMLDivElement>('.lg-plane-body')!);
    const shadows = planes.map(plane => plane.querySelector<HTMLDivElement>('.lg-plane-shadow')!);
    const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('button')];
    const nodes = [...el.querySelectorAll<SVGCircleElement>('.lg-station-ring')];
    const cores = [...el.querySelectorAll<SVGCircleElement>('.lg-station-core')];
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let length = 0, distance = 0, target = 0, velocity = 0, angle = 180, angularVelocity = 0, altitude = 0;
    let frame = 0, previous = 0, width = 0, height = 0, initialized = false, visible = false, takeoff = 0;
    let renderedDistance: number | null = null;
    let parkedPaint = '';
    const data = (name: string, value: string) => { if (el.dataset[name] !== value) el.dataset[name] = value; };
    let stations: number[] = [], direction = 1;
    let shared = journey.get(), seenSequence = -1, originDistance = 0;
    let parkedStation = shared.destination;
    function wake() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick); }
    function choose() {
      if (!length) return;
      const index = Math.max(0, leadershipContinents.findIndex(group => group.id === destinationRef.current));
      if (shared.linked) {
        if (seenSequence < 0 && shared.phase === 'parked' && shared.sequence === 0) distance = stations[index];
        if (seenSequence !== shared.sequence) { originDistance = distance; seenSequence = shared.sequence; }
        const delta = shortest(originDistance, stations[index], length);
        target = originDistance + delta;
        if (Math.abs(delta) > .5) direction = Math.sign(delta);
        data('destination', shared.destination);
        data('travel', delta < 0 ? 'backward' : 'forward');
        wake(); return;
      }
      const delta = shortest(distance, stations[index], length);
      if (Math.abs(velocity) < .3) takeoff = performance.now();
      target = distance + delta;
      el.dataset.destination = destinationRef.current;
      el.dataset.travel = delta < 0 ? 'backward' : 'forward';
      if (Math.abs(delta) > .5) direction = Math.sign(delta);
      if (media.matches) { distance = target; velocity = angularVelocity = 0; }
      wake();
    }
    function paint() {
      const d = modulo(distance, length), p = path.getPointAtLength(d);
      const before = path.getPointAtLength(Math.max(0, d - 1)), after = path.getPointAtLength(Math.min(length, d + 1));
      const heading = Math.atan2((after.y - before.y) * direction, (after.x - before.x) * direction) * 180 / Math.PI + 90;
      return { d, p, heading };
    }
    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden || !length) { previous = 0; return; }
      const dt = Math.min((now - (previous || now - 16)) / 1000, .04); previous = now;
      let moving: boolean;
      if (shared.linked) {
        // Use the globe's exact elapsed-time sample, never a second integrator.
        distance = originDistance + (target - originDistance) * shared.distance;
        velocity = (target - originDistance) * shared.speed;
        moving = shared.phase !== 'parked';
        altitude = shared.altitude;
      } else {
        const spool = Math.min(1, Math.max(0, (now - takeoff) / 1100));
        const acceleration = spool * spool * (3 - 2 * spool);
        // Critically damped translation keeps velocity continuous when retargeted.
        if (!media.matches) for (let i = 0; i < 4; i++) {
          const step = dt / 4;
          velocity += ((target - distance) * 9 * acceleration - velocity * 6) * step;
          const maxSpeed = Math.min(125, length * .18);
          velocity = Math.max(-maxSpeed, Math.min(maxSpeed, velocity));
          distance += velocity * step;
        }
        moving = Math.abs(target - distance) > .12 || Math.abs(velocity) > .3;
        if (!moving || media.matches) { distance = target; velocity = 0; }
        if (Math.abs(velocity) > 2) direction = Math.sign(velocity);
        const desiredAltitude = moving ? Math.min(1, Math.abs(velocity) / Math.min(125, length * .18)) : 0;
        altitude = media.matches ? 0 : altitude + (desiredAltitude - altitude) * (1 - Math.exp(-dt * 2.8));
        if (!moving && altitude < .002) altitude = 0;
      }
      data('flightElapsed', shared.elapsed.toFixed(5));
      data('flightDuration', shared.duration.toFixed(5));
      data('flightSequence', `${shared.sequence}`);
      data('flightPhase', shared.phase);
      data('linked', `${shared.linked}`);
      // The ground clock keeps publishing, but a parked aircraft's SVG samples,
      // transforms and blur need repainting only on layout or lighting changes.
      const parkedKey = shared.linked && !moving ? `${distance},${width},${height},${Math.floor(Date.now() / 1000)}` : '';
      if (parkedKey && parkedKey === parkedPaint) { previous = 0; return; }
      parkedPaint = parkedKey;
      const lift = altitude;
      const { d, p, heading } = paint();
      if (renderedDistance !== null && Math.abs(d - renderedDistance) > length / 2) {
        angle = -angle; angularVelocity = -angularVelocity;
      }
      renderedDistance = d;
      const turn = shortest(angle, heading, 360);
      if (shared.linked || media.matches || !initialized) { angle += turn; angularVelocity = 0; }
      else for (let i = 0; i < 4; i++) {
        const step = dt / 4;
        angularVelocity += (shortest(angle, heading, 360) * 20 - angularVelocity * 8.95) * step;
        angle += angularVelocity * step;
      }
      planes[0].style.transform = `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%)`;
      // A mirrored copy is the other half of the same aircraft at the seam.
      // Both are clipped by the section's left edge, with no hidden travel gap.
      const atStart = d < length / 2, endpointDistance = atStart ? d : length - d;
      const copyY = p.y + (atStart ? height : -height);
      planes[1].style.visibility = endpointDistance < 65 ? 'visible' : 'hidden';
      planes[1].style.transform = `translate3d(${-p.x}px,${copyY}px,0) translate(-50%,-50%)`;
      for (let i = 0; i < planes.length; i++) {
        const heading = i === 0 ? angle : -angle;
        bodies[i].style.transform = `translateY(${-lift * 7}px) rotate(${heading}deg) scale(${1 + lift * .13})`;
        const sun = leadershipSun(), offset = 3 + lift * 24;
        shadows[i].style.transform = `translate(${-sun.x * offset}px,${sun.y * offset}px) rotate(${heading}deg) scale(${1 - lift * .06})`;
        shadows[i].style.filter = `brightness(0) blur(${1.3 + lift * 4.5}px)`;
        shadows[i].style.opacity = `${.42 - lift * .16}`;
      }
      initialized = true;
      data('progress', (d / length).toFixed(5));
      data('speed', velocity.toFixed(2));
      data('flying', moving ? 'true' : 'false');
      data('altitude', altitude.toFixed(4));
      // Linked samples already paint synchronously when the globe publishes.
      // A second RAF repaints the same sample and repeats SVG path queries.
      if (!shared.linked && (moving || altitude > 0 || Math.abs(turn) > .15 || Math.abs(angularVelocity) > .3)) wake();
      else previous = 0;
    }
    function layout() {
      const oldLength = length, fraction = oldLength ? modulo(distance, oldLength) / oldLength : 0;
      const parked = Math.abs(target - distance) < .15 && Math.abs(velocity) < .3;
      width = el.clientWidth; height = el.clientHeight;
      if (!width || !height) return;
      // Resolve viewport units into a pixel target so the aircraft's own
      // 900ms transition also eases direct window resizes.
      el.style.setProperty('--lg-plane-size', `${Math.max(42, Math.min(84, Math.sqrt(width * height) * .19))}px`);
      const x = (n: number) => +(width * n).toFixed(2), y = (n: number) => +(height * n).toFixed(2);
      const curves = [
        `C${x(.12)} 0 ${x(.22)} ${y(.025)} ${x(.22)} ${y(.12)}`,
        `C${x(.22)} ${y(.24)} ${x(.44)} ${y(.25)} ${x(.44)} ${y(.37)}`,
        `C${x(.44)} ${y(.49)} ${x(.18)} ${y(.51)} ${x(.18)} ${y(.63)}`,
        `C${x(.18)} ${y(.75)} ${x(.28)} ${y(.75)} ${x(.28)} ${y(.86)}`,
        `C${x(.28)} ${y(.98)} ${x(.12)} ${height} 0 ${height}`,
      ];
      path.setAttribute('d', `M0 0 ${curves.join(' ')}`);
      length = path.getTotalLength();
      const stops = [[.22, .12], [.44, .37], [.18, .63], [.28, .86]];
      stations = stops.map(([sx, sy], index) => {
        const px = x(sx), py = y(sy);
        for (const node of [nodes[index], cores[index]]) { node.setAttribute('cx', `${px}`); node.setAttribute('cy', `${py}`); }
        buttons[index].style.transform = `translate(${px - 22}px,${py - 22}px)`;
        measure.setAttribute('d', `M0 0 ${curves.slice(0, index + 1).join(' ')}`);
        return measure.getTotalLength();
      });
      if (!oldLength || (parked && (!shared.linked || shared.phase === 'parked'))) {
        const id = shared.linked && oldLength ? parkedStation : destinationRef.current;
        distance = stations[Math.max(0, leadershipContinents.findIndex(group => group.id === id))]; velocity = 0;
        if (shared.linked) originDistance = distance;
      } else { distance = fraction * length; velocity *= length / oldLength; if (shared.linked) originDistance *= length / oldLength; }
      renderedDistance = modulo(distance, length);
      choose();
      const rect = el.getBoundingClientRect();
      el.dataset.routeLength = length.toFixed(2); el.dataset.routeWidth = `${width}`;
      // Avoid retaining a stale first frame after a resize while offscreen.
      if (!visible) { visible = rect.bottom > 0 && rect.top < innerHeight; wake(); }
    }
    const unsubscribe = journey.subscribe(state => {
      shared = state; data('linked', `${state.linked}`); data('flightLocked', `${state.locked}`);
      if (state.phase === 'parked' && (state.distance === 1 || state.sequence === 0)) parkedStation = state.destination;
      destinationRef.current = state.destination; choose();
      // Publish and paint both aircraft within the same browser frame, including
      // retargets. A second RAF here would leave the trail one sample behind.
      if (state.linked && visible && !document.hidden && length) {
        cancelAnimationFrame(frame); frame = 0; tick(performance.now());
      }
    });
    reflow.current = layout;
    const resize = new ResizeObserver(layout); resize.observe(el);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; previous = 0; wake(); }); observer.observe(el);
    const resume = () => { previous = 0; choose(); };
    media.addEventListener('change', resume); document.addEventListener('visibilitychange', resume);
    const sunlightTimer = window.setInterval(wake, 60000);
    return () => {
      clearInterval(sunlightTimer);
      cancelAnimationFrame(frame); resize.disconnect(); observer.disconnect(); unsubscribe(); reflow.current = () => {};
      media.removeEventListener('change', resume); document.removeEventListener('visibilitychange', resume);
    };
  }, [journey]);
  return <nav ref={nav} className="lg-trail" aria-label="Leadership continents">
    <svg fill="none" aria-hidden="true"><path className="lg-route"/>
      {leadershipContinents.map(group => <g key={group.id} className={selected === group.id ? 'is-current' : ''}>
        <circle className="lg-station-ring" r="6.5"/><circle className="lg-station-core" r="2.5"/>
      </g>)}
    </svg>
    {leadershipContinents.map(group => <button key={group.id} type="button" aria-pressed={selected === group.id} onClick={() => navigate(group.id)}><span className="lg-station-label">{group.title}</span></button>)}
    <div ref={setAircraft} className="lg-aircraft" aria-hidden="true">{[false, true].map(copy => <div key={String(copy)} className={`lg-plane${copy ? ' lg-plane-copy' : ''}`}><div className="lg-plane-shadow"/><div className="lg-plane-body"/></div>)}</div>
  </nav>;
}
