import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface ArchNodeDef {
  id: string;
  label: string;
  sub: string;
  /** Normalized home position in [0, 1] inside the graph canvas. */
  hx: number;
  hy: number;
  tone: 'deep' | 'green' | 'muted' | 'paper';
}

interface ArchEdgeDef {
  from: string;
  to: string;
  label?: string;
  bidirectional?: boolean;
  dashed?: boolean;
}

/** Faithful interactive node graph of Project Onion's architecture (from public/assets/projects/onion-architecture.png). */
const ONION_NODES: ArchNodeDef[] = [
  { id: 'client', label: 'Browser / Client', sub: 'HTTP / REST', hx: 0.14, hy: 0.16, tone: 'paper' },
  { id: 'frontend', label: 'Frontend', sub: 'Vercel · React + R3F', hx: 0.16, hy: 0.48, tone: 'green' },
  { id: 'auth', label: 'JWT Auth', sub: 'bcrypt · python-jose', hx: 0.14, hy: 0.82, tone: 'muted' },
  { id: 'backend', label: 'Backend API', sub: 'Azure · FastAPI · Python 3.12', hx: 0.50, hy: 0.42, tone: 'deep' },
  { id: 'startup', label: 'Startup Lifespan', sub: 'pgvector · seed DB · warm', hx: 0.50, hy: 0.12, tone: 'paper' },
  { id: 'ml', label: 'ML Models', sub: 'Local HF · Groq API', hx: 0.50, hy: 0.84, tone: 'green' },
  { id: 'database', label: 'Database', sub: 'Supabase · PostgreSQL + pgvector', hx: 0.85, hy: 0.48, tone: 'deep' },
];

const ONION_EDGES: ArchEdgeDef[] = [
  { from: 'client', to: 'frontend' },
  { from: 'frontend', to: 'backend', label: 'API', bidirectional: true },
  { from: 'auth', to: 'backend', dashed: true },
  { from: 'startup', to: 'backend', dashed: true },
  { from: 'backend', to: 'database', label: 'SQL', bidirectional: true },
  { from: 'backend', to: 'ml', label: 'Embed / LLM', bidirectional: true },
];

type NodePhys = { dx: number; dy: number; vx: number; vy: number };

export function ArchitectureGraph({ projectId }: { projectId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const physRef = useRef<Record<string, NodePhys>>({});
  const dragRef = useRef<{ id: string; startX: number; startY: number; baseDx: number; baseDy: number } | null>(null);
  const rafRef = useRef(0);
  const [offsets, setOffsets] = useState<Record<string, { dx: number; dy: number }>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 960, h: 420 });

  const nodes = projectId === 'onion' ? ONION_NODES : [];
  const edges = projectId === 'onion' ? ONION_EDGES : [];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // Initialize zero offsets
    const init: Record<string, NodePhys> = {};
    for (const n of nodes) init[n.id] = { dx: 0, dy: 0, vx: 0, vy: 0 };
    physRef.current = init;
    setOffsets({});
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [projectId]);

  const startSpringLoop = () => {
    if (rafRef.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      let active = false;
      const next: Record<string, { dx: number; dy: number }> = {};
      const dragged = dragRef.current?.id;

      for (const n of nodes) {
        const p = physRef.current[n.id] || (physRef.current[n.id] = { dx: 0, dy: 0, vx: 0, vy: 0 });
        if (n.id === dragged) {
          next[n.id] = { dx: p.dx, dy: p.dy };
          active = true;
          continue;
        }
        // Damped spring returning cleanly to fixed home position with subtle elastic bounce
        const k = 165;
        const c = 15.5;
        const ax = -k * p.dx - c * p.vx;
        const ay = -k * p.dy - c * p.vy;
        p.vx += ax * dt;
        p.vy += ay * dt;
        p.dx += p.vx * dt;
        p.dy += p.vy * dt;

        if (Math.hypot(p.dx, p.dy) > 0.15 || Math.hypot(p.vx, p.vy) > 0.5) {
          active = true;
        } else {
          p.dx = 0;
          p.dy = 0;
          p.vx = 0;
          p.vy = 0;
        }
        next[n.id] = { dx: p.dx, dy: p.dy };
      }

      setOffsets(next);
      if (active) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = 0;
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  if (!nodes.length) return null;

  const posOf = (node: ArchNodeDef) => {
    const off = offsets[node.id] ?? { dx: 0, dy: 0 };
    return {
      x: node.hx * size.w + off.dx,
      y: node.hy * size.h + off.dy,
    };
  };

  const nodeMap = Object.fromEntries(nodes.map(n => [n.id, n]));

  const onNodePointerDown = (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = physRef.current[id] || (physRef.current[id] = { dx: 0, dy: 0, vx: 0, vy: 0 });
    p.vx = 0;
    p.vy = 0;
    dragRef.current = { id, startX: event.clientX, startY: event.clientY, baseDx: p.dx, baseDy: p.dy };
    setDraggingId(id);
    startSpringLoop();
  };

  const onNodePointerMove = (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
    const active = dragRef.current;
    if (!active || active.id !== id) return;
    const rawX = active.baseDx + (event.clientX - active.startX);
    const rawY = active.baseDy + (event.clientY - active.startY);
    // Elastic rubber-band tether so nodes can be playfully pulled around without breaking the graph
    const maxPull = 72;
    const dist = Math.hypot(rawX, rawY);
    const scale = dist > 0 ? (maxPull * Math.tanh(dist / maxPull)) / dist : 1;
    const p = physRef.current[id];
    p.dx = rawX * scale;
    p.dy = rawY * scale;
    setOffsets(prev => ({ ...prev, [id]: { dx: p.dx, dy: p.dy } }));
  };

  const onNodePointerUp = (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
    if (!dragRef.current || dragRef.current.id !== id) return;
    dragRef.current = null;
    setDraggingId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    startSpringLoop();
  };

  return (
    <section className="showcase-arch-section" aria-label="System architecture">
      <div className="showcase-arch-head">
        <h3>Architecture</h3>
      </div>
      <div ref={containerRef} className="arch-graph-canvas">
        <svg className="arch-graph-edges" width={size.w} height={size.h} aria-hidden="true">
          {edges.map((edge, idx) => {
            const a = posOf(nodeMap[edge.from]);
            const b = posOf(nodeMap[edge.to]);
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            // Subtle organic curve that flexes naturally when either endpoint is dragged
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const cx = mx - dy * 0.06;
            const cy = my + dx * 0.06;
            // Point on the quadratic Bezier at t = 0.5
            const midX = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
            const midY = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
            // Offset label perpendicular to the edge so it sits cleanly beside the line without blocking it
            let nx = -dy / len;
            let ny = dx / len;
            if (Math.abs(dx) >= Math.abs(dy)) {
              // Prefer above horizontal edges
              if (ny > 0) {
                nx = -nx;
                ny = -ny;
              }
            } else {
              // Prefer to the right of vertical edges
              if (nx < 0) {
                nx = -nx;
                ny = -ny;
              }
            }
            const labelOffset = Math.abs(dx) >= Math.abs(dy) ? 13 : 42;
            const lx = midX + nx * labelOffset;
            const ly = midY + ny * labelOffset;
            return (
              <g key={idx}>
                <path
                  d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                  className={`arch-edge-line ${edge.dashed ? 'is-dashed' : ''}`}
                />
                {edge.label && (
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="arch-edge-label"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {nodes.map(node => {
          const pos = posOf(node);
          const isDragged = draggingId === node.id;
          return (
            <div
              key={node.id}
              className={`arch-node arch-node-${node.tone} ${isDragged ? 'is-dragging' : ''}`}
              data-draggable="true"
              style={{
                transform: `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%)`,
              }}
              onPointerDown={e => onNodePointerDown(e, node.id)}
              onPointerMove={e => onNodePointerMove(e, node.id)}
              onPointerUp={e => onNodePointerUp(e, node.id)}
              onPointerCancel={e => onNodePointerUp(e, node.id)}
            >
              <strong>{node.label}</strong>
              <span>{node.sub}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
