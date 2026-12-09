/** Flat annular panels and rope: geometric artwork with an open water centre. */
export function PoolBuoy({ kind }: { kind: string }) {
  const colors = kind === 'rainbow' ? ['#c44337', '#dc771b', '#d9b03b', '#4d8758', '#437d9d', '#796198'] : kind === 'red' ? ['#ce4334', '#f4f1e8', '#ce4334', '#f4f1e8', '#ce4334', '#f4f1e8', '#ce4334', '#f4f1e8'] : Array(4).fill('#df721f');
  const point = (r: number, angle: number) => `${50 + r * Math.cos(angle)},${50 + r * Math.sin(angle)}`;
  return <svg className="pool-buoy" viewBox="0 0 100 100" aria-hidden="true">
    <circle className="pool-rope" cx="50" cy="50" r="46" fill="none"/>
    {colors.map((color, i) => {
      const start = i * Math.PI * 2 / colors.length - Math.PI / 4, end = (i + 1) * Math.PI * 2 / colors.length - Math.PI / 4;
      return <path key={i} fill={color} d={`M${point(42, start)} A42,42 0 0 1 ${point(42, end)} L${point(26, end)} A26,26 0 0 0 ${point(26, start)} Z`}/>;
    })}
    {[45, 135, 225, 315].map(angle => <rect key={angle} x="46" y="5" width="8" height="18" rx="2" fill={kind === 'orange' ? '#df721f' : '#f4f1e8'} transform={`rotate(${angle} 50 50)`}/>)}
  </svg>;
}
