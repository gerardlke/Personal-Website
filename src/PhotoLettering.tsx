import { useLayoutEffect, useRef } from 'react';

// Single-line marker alphabet. Each move starts a separate pen stroke.
const letters: Record<string, [number, string]> = {
  a: [10,'M7 8C5 4 0 10 2 14Q4 17 7 8L8 15'],
  b: [10,'M1 1L2 15Q3 6 7 7C11 9 6 16 3 14'],
  c: [9,'M7 8C4 4 0 11 2 14Q4 16 8 13'],
  d: [10,'M7 8C3 4 0 12 2 14Q5 16 7 8L6 1L8 15'],
  e: [10.5,'M2 12C13 8 5 4 2 9Q0 17 8 14'],
  f: [7,'M6 2Q0 -1 3 16M0 9L6 8'],
  g: [10,'M7 8C3 4 0 11 2 14Q5 16 7 7C7 16 11 24 2 19'],
  h: [10,'M1 1L2 15C3 6 8 4 8 15'],
  i: [5,'M2 8L3 15M2 4L2 3.6'],
  j: [6,'M3 8Q7 24 -1 19M3 4L3 3.6'],
  k: [10,'M1 2L2 15M7 7L3 11L9 15'],
  l: [5,'M1 1Q1 9 3 15'],
  m: [15,'M1 7L2 15Q4 0 7 14Q10 0 13 15'],
  n: [10,'M1 7L2 15Q5 -1 8 15'],
  o: [10,'M6 7C1 5 0 15 5 15C10 15 8 7 5 7'],
  p: [10,'M1 7L3 20M2 11Q6 4 8 9Q9 14 3 14'],
  q: [10,'M7 8C2 4 -1 16 4 14L7 8L9 20'],
  r: [8,'M1 7L2 15Q2 7 7 7'],
  s: [8,'M6 7C0 7 1 10 5 11Q10 14 2 15'],
  t: [7,'M2 3Q2 13 5 15M0 8L6 7'],
  u: [10,'M1 7Q2 23 7 8L8 15'],
  v: [9,'M1 7L5 15L8 7'],
  w: [14,'M1 7Q4 24 6 8Q10 22 12 7'],
  x: [9,'M1 7L8 15M7 7L2 15'],
  y: [10,'M1 7Q4 21 7 7Q11 25 2 19'],
  z: [9,'M1 8L7 7L2 15L8 14'],
  A: [13,'M1 15Q5 -12 11 15M2 11L10 10'],
  B: [12,'M1 2L3 15M1 3C10 -2 12 6 4 8C14 6 13 15 3 15'],
  O: [14,'M8 2C0 -1 0 16 7 15C16 14 12 1 7 2'],
  P: [12,'M1 2L3 15M1 3C12 -3 14 9 3 9'],
  S: [12,'M9 3C3 -1 -3 6 6 8C15 10 10 17 2 14'],
  T: [12,'M0 3L11 2M5 3L7 15'],
  F: [11,'M2 15L1 3L10 2M2 9L8 8'],
  M: [15,'M2 15L1 3Q2 0 7 11Q11 -6 13 15'],
  '0': [12,'M6 2C0 1 0 16 6 15C12 14 10 1 5 2'],
  '1': [8,'M1 6L5 2Q4 8 5 15'],
  '2': [12,'M1 5C3 0 11 1 9 6Q8 9 1 15L10 14'],
  '3': [11,'M1 3Q14 -1 5 8C12 7 11 17 2 14'],
  '4': [12,'M6 2L1 11L10 10M8 5L8 15'],
  '5': [11,'M9 2L2 3L2 8C10 4 13 16 2 15'],
  '6': [12,'M8 2C2 3 -1 15 6 15C12 15 11 4 2 9'],
  '7': [11,'M1 3L10 2Q5 9 4 15'],
  '8': [12,'M6 8C-3 4 6 0 9 3C12 7 0 9 2 13C4 18 16 13 6 8'],
  '9': [12,'M9 7C10 0 1 1 2 7Q3 12 9 6Q10 11 6 15'],
  '!': [6,'M2 2L3 10M3 14L3 14.5'],
  '.': [5,'M2 14L2 14.5'],
  ' ': [6,''], "'": [4,'M2 3L1 5'], '-': [7,'M1 11L6 10'],
};

export function PhotoLettering({ title, closing, still = false, className = 'lg-lettering' }: { title: string; closing: boolean; still?: boolean; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const strokes = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = Array.from(svg.current!.querySelectorAll('path'));
    const duration = Math.min(1650, 76 * paths.length);
    // A shared timeline lets an interrupted inscription rewind from the actual pen position.
    strokes.current = paths.map((path, i) => path.animate([
      { strokeDashoffset: '1', opacity:0, offset: i / paths.length },
      { strokeDashoffset: '.98', opacity:1, offset: (i + .02) / paths.length },
      { strokeDashoffset: '0', opacity:1, offset: (i + 1) / paths.length },
      { strokeDashoffset: '0', opacity:1, offset: 1 },
    ], { duration, fill: 'both' }));
    return () => strokes.current.forEach(animation => animation.cancel());
  }, [title, still]);
  useLayoutEffect(() => {
    if (!closing) return;
    for (const stroke of strokes.current) {
      if (Number(stroke.currentTime) > 0) {
        stroke.playbackRate = -8;
        stroke.play();
      } else stroke.pause();
    }
  }, [closing]);

  let x = 2;
  const glyphs = Array.from(title, (letter, i) => {
    const glyph = letters[letter] ?? letters[letter.toLowerCase()];
    const left = x;
    x += glyph?.[0] ?? 10;
    const y = 2 + .72 * (Math.sin(i * 1.8) * .85 + Math.sin(i * .6));
    return <g key={i} transform={`translate(${left} ${y}) rotate(${Math.cos(i * 4) * 3.6 - 2.4}) skewX(4)`}>
      {glyph ? glyph[1].split('M').slice(1).map((d, j) =>
        <path key={j} d={'M' + d} pathLength={1} strokeDasharray="1" strokeDashoffset={still ? 0 : 1} opacity={still ? 1 : 0} />)
        : <text y="15" fontSize="14" fill="currentColor" stroke="none">{letter}</text>}
    </g>;
  });
  return <svg ref={svg} aria-hidden="true" className={className} viewBox={`0 0 ${x + 3} 25`}
    fill="none" stroke="currentColor" strokeWidth="2.65" strokeLinecap="round" strokeLinejoin="round">{glyphs}</svg>;
}
