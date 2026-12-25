import { Component, Suspense, createContext, useContext, lazy, useEffect, useRef, useState, useMemo, useCallback, useLayoutEffect, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, RoundedBox, CameraControlsImpl } from '@react-three/drei';
import { BoxGeometry, Color, Float32BufferAttribute, Group, MathUtils, Matrix4, Vector3 } from 'three';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, RotateCcw, MousePointer2, ZoomIn, ZoomOut, Sun, Moon } from 'lucide-react';
import { SoftballContent } from './Experiences';
import { ContactDetails } from './ContactBusinessCard';
import { asset } from './assets';
import { bookPages, type SectionId } from './content';
import { track } from './analytics';
import './RoomScene.css';
import funFacts from '../fun-facts.json';
import { RoomLighting } from './RoomLighting';
import { RoomClock } from './RoomClock';
import { RoomCamera, type RoomView, type CameraLimits } from './RoomCamera';
import { PlushBed, RoomShelf } from './RoomFurnishings';
import { roomAlbums } from './roomAlbums';
import { ProjectsDeck } from './ProjectsDeck';
import { DetailedKeyboard } from './RoomKeyboard';
import { RoomBoard, prints, type BoardFocus } from './RoomBoard';
import { useRoomMagnet } from './useRoomMagnet';
import { RoomMaterials, useRoomMaterial } from './RoomMaterials';

import { DetailedChair, SoftballGear, KopiCup, InteractiveGlow } from './RoomProps';

const ResumePaper = lazy(() => import('./ResumePaper'));
type Item = SectionId | 'kopi' | 'travel';
type V3 = [number, number, number];
const CompactContent = createContext(false);
const FocusedSurface = createContext(false);
const items: { id: Item; label: string }[] = [{ id: 'projects', label: 'Monitor' }, { id: 'about', label: 'Book' }, { id: 'contact', label: 'Contact card' }, { id: 'leadership', label: 'Corkboard' }, { id: 'resume', label: 'Résumé' }, { id: 'softball', label: 'Softball' }, { id: 'kopi', label: 'Kopi' }, {id:'travel',label:'Travel albums'}];
const anchors = {
  monitor: [.1, 3.575, .04] as V3,
  board: [.1, 5.195, -.7] as V3,
  contact: [2.05, 2.575, 1.034] as V3,
  kopi: [2.5, 2.575, -.34] as V3,
  bookOpen: [-1.1, 2.335, 1.13] as V3,
};
const offset = (p: V3, x = 0, y = 0, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
const views: Record<Item, { target: V3; width: number }> = {
  travel: {target:[.1,6.8,.5],width:3.1},
  projects: { target: anchors.monitor, width: 2.565 },
  about: { target: anchors.bookOpen, width: 2.6 },
  contact: { target: anchors.contact, width: 1.4 },
  leadership: { target: anchors.board, width: 3.65 },
  resume: { target: [-1.65, 2.3, .9], width: 3.6 },
  softball: { target: [4.6, 3.8, .05], width: 5.25 },
  kopi: { target: [3.02, 2.8, -.25], width: 1.95 },
};
function Box({ p, s, color = '#e8e2d6', radius = .025, ...props }: { p: V3; s: V3; color?: string; radius?: number; rotation?: V3 }) {
  const material = useRoomMaterial(color);
  return <RoundedBox args={s} radius={radius} smoothness={2} position={p} castShadow receiveShadow {...props}><primitive object={material} attach="material" dispose={null}/></RoundedBox>;
}
function Sphere({ p, s, color }: { p: V3; s: V3; color: string }) {
  return <mesh position={p} scale={s} castShadow><sphereGeometry args={[1, 24, 16]}/><meshStandardMaterial color={color} roughness={.85}/></mesh>;
}

function Surface({ p, width, height, worldWidth, children, rotation, enabled = true, occlude = true, fixed = false }: { fixed?: boolean; occlude?: boolean; p: V3; width: number; height: number; worldWidth: number; children: ReactNode; enabled?: boolean; rotation?: V3 }) {
  const focused = useContext(FocusedSurface);
  const { size } = useThree();
  const plane = useRef<Group>(null!);
  const projection = useMemo(() => new Matrix4(), []);
  const previous = useMemo(() => ({ matrix: new Matrix4(), width: 0, height: 0, scale: 0 }), []);
  const content = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0, width: 0, stable: 0 });
  const corners = useMemo(() => Array.from({length:4}, () => new Vector3()), []);
  useLayoutEffect(() => {
    const wrapper = content.current?.closest<HTMLElement>('.room-html');
    if (wrapper) {
      wrapper.dataset.nativeReading = 'false';
    }
    last.current.stable = 0;
  }, [focused, enabled, width, height, fixed]);
  useFrame(({camera, size, invalidate}) => {
    if (fixed) {
      const el = content.current;
      if (!el || !plane.current) return;
      camera.updateMatrixWorld();
      plane.current.updateWorldMatrix(true, false);
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(plane.current.matrixWorld);
      // Map CSS pixels into clip coordinates, then viewport pixels. Flatten depth
      // here so painting and pointer hit testing share one perspective divide.
      const m = projection.elements;
      const sx = size.width / 2, sy = size.height / 2, scale = worldWidth / width;
      if (previous.width === size.width && previous.height === size.height &&
          previous.scale === scale && previous.matrix.equals(projection)) return;
      previous.width = size.width;
      previous.height = size.height;
      previous.scale = scale;
      previous.matrix.copy(projection);
      const column = (i: number, k: number) =>
        [sx * (m[i]+m[i+3]) * k, sy * (m[i+3]-m[i+1]) * k, 0, m[i+3]*k];
      const matrix = 'matrix3d(' + [...column(0,scale), ...column(4,-scale), 0,0,1,0, ...column(12,1)].join(',') + ') translate(-50%,-50%)';
      el.parentElement!.parentElement!.style.setProperty('--plane-matrix', matrix);
      return;
    }
    if (!focused || !enabled) return;
    const wrapper = content.current?.closest<HTMLElement>('.room-html');
    if (!wrapper || !plane.current) return;
    plane.current.updateWorldMatrix(true, false);
    const h = worldWidth * height / width;
    [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([x,y], i) => {
      corners[i].set(x * worldWidth / 2, y * h / 2, 0).applyMatrix4(plane.current.matrixWorld).project(camera);
      corners[i].x = (corners[i].x + 1) * size.width / 2;
      corners[i].y = (1 - corners[i].y) * size.height / 2;
    });
    const [tl,tr,bl,br] = corners, w = tr.x - tl.x;
    const parallel = Math.abs(tl.y-tr.y) < .5 && Math.abs(bl.y-br.y) < .5 && Math.abs(tl.x-bl.x) < .5 && w > 0 && bl.y > tl.y;
    const old = last.current;
    const still = Math.abs(old.x-tl.x) + Math.abs(old.y-tl.y) + Math.abs(old.width-w) < .02;
    old.stable = still ? old.stable + 1 : 0; old.x = tl.x; old.y = tl.y; old.width = w;
    const native = focused && enabled && parallel && old.stable > 3;
    if (focused && enabled && parallel && old.stable <= 3) invalidate();
    wrapper.dataset.nativeReading = String(native);
    if (native) {
      wrapper.style.setProperty('--reading-x', `${tl.x}px`);
      wrapper.style.setProperty('--reading-y', `${tl.y}px`);
      wrapper.style.setProperty('--reading-scale', String(w / width));
    }
  });
  // Rasterize a larger CSS layout, then project it onto the same physical plane.
  // CSS zoom (rather than transform:scale) increases the browser's paint density.
  // Keeping logical dimensions unchanged preserves line wraps and touch targets.
  const density = !fixed && focused && enabled ? Math.max(1, Math.min(3, Math.ceil(size.width / width), Math.floor(4096 / Math.max(width, height)))) : 1;
  const interactive = focused && enabled;
  return <group ref={plane} position={p} rotation={rotation}>
    <Html transform geometry={<planeGeometry args={[worldWidth, worldWidth * height / width]}/>}
      occlude={occlude ? 'blending' : undefined} pointerEvents={interactive ? 'auto' : 'none'}
      distanceFactor={worldWidth * 400 / (width * density)}
      wrapperClass={fixed ? 'room-html room-plane' : 'room-html'} zIndexRange={[1000,100]}
      style={{width:width*density,height:height*density,pointerEvents:interactive ? 'auto' : 'none'}}>
      <div ref={content} className="room-surface" data-render-density={density} inert={!interactive}
        style={{width,height,zoom:density}} onPointerDown={e=>e.stopPropagation()}>{children}</div>
    </Html>
  </group>;
}

/** Smooth interruptible movement for objects that unfold into reading surfaces. */
function MotionGroup({ position, rotation = [0, 0, 0], reduced, children, ...events }: { position: V3; rotation?: V3; reduced: boolean; children: ReactNode; onClick?: (e: ThreeEvent<MouseEvent>) => void; onPointerOver?: (e: ThreeEvent<PointerEvent>) => void; onPointerOut?: (e: ThreeEvent<PointerEvent>) => void }) {
  const group = useRef<Group>(null!);
  const initial = useRef({ position, rotation });
  const motion = useRef<{ start: V3; angle: V3; elapsed: number } | null>(null);
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    motion.current = { start: group.current.position.toArray() as V3, angle: [group.current.rotation.x, group.current.rotation.y, group.current.rotation.z], elapsed: 0 };
    invalidate();
  }, [...position, ...rotation, reduced, invalidate]);
  useFrame((_, dt) => {
    const m = motion.current; if (!m) return;
    m.elapsed += dt; const t = reduced ? 1 : Math.min(1, m.elapsed / .8);
    const ease = t * t * t * (t * (t * 6 - 15) + 10);
    group.current.position.set(...position.map((v, i) => MathUtils.lerp(m.start[i], v, ease)) as V3);
    group.current.rotation.set(...rotation.map((v, i) => MathUtils.lerp(m.angle[i], v, ease)) as V3);
    if (t < 1) invalidate(); else motion.current = null;
  });
  return <group ref={group} position={initial.current.position} rotation={initial.current.rotation} {...events}>{children}</group>;
}

/** The print, board and cords move as one object, including during an interrupted exit. */
function HangingSign({ active, reduced, kind }: { active: boolean; reduced: boolean; kind: 'softball' | 'kopi' }) {
  const group = useRef<Group>(null!);
  const motion = useRef({ from: 40, angle: 0, elapsed: 0 });
  const [mounted, setMounted] = useState(active);
  const { invalidate, size } = useThree();
  const sport = kind === 'softball';
  const narrow = size.width / size.height < .8;
  const width = sport ? 2.15 : .84;
  const [copyHeight, setCopyHeight] = useState(280);
  const scroll = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [copy, setCopy] = useState<HTMLDivElement | null>(null);
  const position: V3 = sport ? [5.82, 3.8, .05] : [3.38, 2.8, -.25];
  // Match print resolution to its projected size so narrow screens keep readable type.
  const printWidth = Math.round(Math.min(480, Math.max(150, size.width * width / (views[kind].width * 1.15))) * 2);
  const height = sport ? (narrow ? 6.2 : 2.5) : (copyHeight + 100) * width / printWidth;
  const printHeight = printWidth * height / width;
  const hiddenY = Math.max(height, views[kind].width / (size.width / size.height)) * .8 + height / 2;
  useLayoutEffect(() => {
    if (sport || !copy) return;
    const observer = new ResizeObserver(([entry]) => setCopyHeight(previous => Math.abs(previous - entry.contentRect.height) > 1 ? entry.contentRect.height : previous));
    observer.observe(copy);
    return () => observer.disconnect();
  }, [sport, copy, printWidth]);
  useLayoutEffect(() => {
    const from = active && !mounted ? Math.max(40, hiddenY * 3) : group.current.position.y;
    group.current.position.y = from;
    motion.current = { from, angle: group.current.rotation.z, elapsed: 0 };
    if (active) setMounted(true);
    invalidate();
  }, [active, reduced, invalidate]);
  useFrame((_, dt) => {
    const m = motion.current;
    m.elapsed += dt;
    // Half-speed entrance, with retraction at 1.5 times its previous speed.
    const elapsed = Math.max(0, m.elapsed - (active ? .15 : 0));
    const t = reduced ? 1 : Math.min(1, elapsed / (active ? 2.85 : .34 / 1.5));
    let y = 0, angle = 0;
    if (active && t < 1) {
      if (t < .25) y = MathUtils.lerp(m.from, 0, (t / .25) ** 2);
      else {
        const settle = (t - .25) / .75;
        const decay = (1 - settle) ** 2;
        // Sudden rope catch, two weighty vertical rebounds, and a diminishing pendulum swing.
        y = Math.min(height * .14, .3) * Math.sin(settle * Math.PI * 4) * decay;
        angle = .115 * Math.sin(settle * Math.PI * 5) * decay;
      }
    } else if (!active) {
      y = MathUtils.lerp(m.from, hiddenY, t ** .8);
      angle = m.angle * (1 - t) - .035 * Math.sin(t * Math.PI);
    }
    group.current.position.y = y;
    group.current.rotation.z = angle;
    group.current.rotation.x = reduced ? 0 : angle * .35;
    if (t < 1) invalidate();
    else if (!active && mounted) setMounted(false);
  });
  return <group position={position}><group ref={group} position={[0, 40, 0]}>
    {mounted && <>
      <Box p={[0, 0, -.035]} s={[width + .08, height + .08, .075]} color="#624a36" radius={.018}/>
      <Box p={[0, 0, .008]} s={[width, height, .018]} color="#f4efdf" radius={.005}/>
      {[-1, 1].map(side => <group key={side} position={[side * width * .36, height / 2 - .045, 0]}>
        <mesh position={[0, 6, -.015]}><cylinderGeometry args={[.009, .009, 12, 8]}/><meshStandardMaterial color="#74644a" roughness={1}/></mesh>
        <mesh position={[0, 0, .03]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.025, .008, 8, 16]}/><meshStandardMaterial color="#9b7947" metalness={.65} roughness={.4}/></mesh>
      </group>)}
      <Surface p={[0, 0, .021]} width={printWidth} height={printHeight} worldWidth={width} enabled={active}>
        <article ref={scroll} onScroll={e => { const el=e.currentTarget; setScrollProgress(el.scrollTop / Math.max(1,el.scrollHeight-el.clientHeight)); }} className="room-hanging-sign" data-sign={kind} aria-label={sport ? 'Softball story' : 'Kopi story'} tabIndex={active ? 0 : -1}>
          {sport ? <div style={{width: printWidth - 110}}><h2>A different kind of field.</h2><SoftballContent/></div> : <div ref={setCopy} className="room-kopi-bubble"><p>{funFacts.facts.kopi.text}</p>{funFacts.facts.kopi.note && <small>{funFacts.facts.kopi.note}</small>}</div>}
        </article>
        {sport && <input className="sign-scrollbar" type="range" aria-label="Scroll softball story" min={0} max={1} step={.001} value={scrollProgress} onChange={e=>{const el=scroll.current;if(el)el.scrollTop=Number(e.target.value)*(el.scrollHeight-el.clientHeight);}}/>}
      </Surface>
    </>}
  </group></group>;
}

function Book({ active, reduced, open, page, setPage, showCover }: { showCover: boolean; active: boolean; reduced: boolean; open: () => void; page: number; setPage: (page: number) => void }) {
  const compact = useContext(CompactContent);
  const cover = useRef<Group>(null!); const root = useRef<Group>(null!); const leaf = useRef<Group>(null!);
  const flip = useRef(0); const direction = useRef(1); const previous = useRef(page);
  const opening = useRef({ elapsed: 0, angle: 0, rotation: -Math.PI / 2, scale: .58, position: [-1.1, 2.335, 1.13] as V3 });
  const { invalidate } = useThree();
  useEffect(() => { if (previous.current !== page) { direction.current = page > previous.current ? 1 : -1; flip.current = Math.PI; previous.current = page; invalidate(); } }, [page, invalidate]);
  useLayoutEffect(() => {
    opening.current = { elapsed: 0, angle: cover.current.rotation.y, rotation: root.current.rotation.x, scale: root.current.scale.x, position: root.current.position.toArray() as V3 };
    invalidate();
  }, [active, invalidate]);
  useFrame((_, dt) => {
    const m = opening.current; m.elapsed += dt;
    const t = reduced ? 1 : Math.min(1, m.elapsed / .9);
    const ease = t * t * t * (t * (t * 6 - 15) + 10);
    cover.current.rotation.y = MathUtils.lerp(m.angle, active ? -Math.PI : 0, ease);
    root.current.rotation.x = -Math.PI / 2;
    root.current.scale.setScalar(.58);
    const target = active ? anchors.bookOpen : [-1.1, 2.335, 1.13];
    root.current.position.set(...target.map((v, i) => MathUtils.lerp(m.position[i], v, ease)) as V3);
    flip.current = reduced ? 0 : Math.max(0, flip.current - dt * 4);
    const turn = flip.current / Math.PI;
    const progress = 1 - turn;
    const eased = progress * progress * (3 - 2 * progress);
    leaf.current.rotation.y = -Math.PI * (direction.current > 0 ? eased : 1 - eased);
    leaf.current.visible = active && flip.current > .01;
    if (t < 1 || flip.current > 0) invalidate();
  });
  const chapter = bookPages[page];
  return <group ref={root} position={[-1.1, 2.335, 1.13]} scale={.58} rotation={[-Math.PI / 2, 0, 0]} onClick={e => { e.stopPropagation(); if (!active && e.delta < 6) open(); }}>
    <Box p={[.49, 0, 0]} s={[1.02, 1.3, .06]} color="#344a38"/>
    <Box p={[.49, 0, .065]} s={[.95, 1.23, .09]} color="#e9e1ca"/>
    <Box p={[.002,0,.061]} s={[.065,1.3,.17]} radius={.03} color="#273e30"/>
    <Box p={[.76,-.596,.112]} s={[.065,.205,.007]} radius={.003} color="#96472f"/>
    <group ref={cover} position={[0, 0, .13]}>
      <Box p={[.49, 0, 0]} s={[1.02, 1.3, .035]} color="#38523c"/>
      {showCover && <Surface p={[.49, 0, .024]} width={300} height={360} worldWidth={.9}><button className="book-cover" aria-label="Open Gerard’s book" onClick={open}><span>Notes from</span><strong>my life.</strong><small>Gerard Lum</small></button></Surface>}
      {active && !compact && <Surface occlude={false} p={[.49, 0, -.025]} rotation={[0, Math.PI, 0]} width={900} height={1110} worldWidth={.91}><div className="book-left"><span className="journal-eyebrow">The personal journal of Gerard Lum</span><h2>{chapter.title}</h2><p>{chapter.note}</p><small>{page + 1} / {bookPages.length}</small></div></Surface>}
    </group>
    {active && <Surface occlude={false} p={[.49, 0, .12]} width={900} height={1110} worldWidth={.91}><article className="book-page"><span className="journal-eyebrow">Chapter 0{page + 1}</span><h3>{chapter.heading}</h3><p>{chapter.text}</p><div className="book-pagination"><button aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft size={20}/></button><span>Turn the page</span><button aria-label="Next page" disabled={page === bookPages.length - 1} onClick={() => setPage(page + 1)}><ArrowRight size={20}/></button></div></article></Surface>}
    <group ref={leaf} position={[0, 0, .14]} visible={active && flip.current > .01}><Box p={[.48, 0, 0]} s={[.94, 1.22, .006]} radius={.002} color="#eee7d7"/></group>
  </group>;
}

function RoomArchitecture({onAlbum}:{onAlbum:(name:string)=>void}) {
  return <>
    {/* Architectural shell, open at the front like a small room diorama. */}
    <Box p={[-.5, -.1, 1.85]} s={[10.6, .18, 5.92]} color="#b8aa94"/>
    <Box p={[-.5, 3.95, -1.02]} s={[10.6, 8.1, .18]} color="#969895"/>
    
    <Box p={[0, .12, -.87]} s={[9.6, .16, .08]} color="#eee7d8"/>
    <RoomShelf onAlbum={onAlbum}/>
    <RoomClock/>
  </>;
}

// One mesh for the stack. Fine alternating edges share the green printed back.
function ContactStack({ mobile, active }: { mobile: boolean; active: boolean }) {
  const width = mobile ? 330 : 480, height = mobile ? 380 : 285;
  const worldWidth = .665, depth = .105;
  const geometry = useMemo(() => {
    const segments = 32;
    const box = new BoxGeometry(worldWidth, worldWidth * height / width, depth, 1, 1, segments);
    const positions = box.getAttribute('position');
    const colors = new Float32Array(positions.count * 3);
    const green = new Color('#38523c'), paper = new Color('#f4efdf'), edge = new Color('#bdbdac');
    for (let i = 0; i < positions.count; i++) {
      const layer = Math.round((positions.getZ(i) / depth + .5) * segments);
      const color = layer <= 2 || layer === segments ? green : layer % 2 ? paper : edge;
      color.toArray(colors, i * 3);
    }
    box.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return box;
  }, [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group position={offset(anchors.contact, 0, mobile ? .185 : 0)}>
    <mesh geometry={geometry} position={[0,0,-depth / 2 - .0005]} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.9}/>
    </mesh>
    <Surface fixed p={[0,0,0]} width={width} height={height} worldWidth={worldWidth} enabled={active}>
      <div className={mobile ? "room-contact-compact" : "room-contact-desktop"}><ContactDetails/></div>
    </Surface>
  </group>;
}

function DeskFurniture() {
  return <group position={[0, .765, 0]}>
    {/* Walnut desk, drawers, keyboard and mouse. */}
    <Box p={[.4, 1.45, .48]} s={[5, .16, 2.25]} color="#624a36"/>
    <Box p={[.4, 1.19, .42]} s={[4.85, .38, 1.95]} color="#73573f"/>
    {[-.82, 1.62].map(x => <group key={x}><Box p={[x, 1.19, 1.415]} s={[2.32, .31, .035]} color="#664c36"/><Box p={[x, 1.28, 1.44]} s={[.36, .025, .025]} color="#292a25" radius={.006}/></group>)}
    {[-1.94, 2.72].map(x => <Box key={x} p={[x, .2175, .42]} s={[.12, 1.965, 1.95]} color="#564232"/>)}
    <Box p={[.35, 1.55, .64]} s={[1.65, .035, .57]} color="#8c9c8b"/>
    <DetailedKeyboard/>
    <Sphere p={[1.04, 1.62, .66]} s={[.12, .055, .18]} color="#e4e3d4"/>
  </group>;
}

function Room({ close, dark, active, select, hover, reduced, page, setPage, mobile, album, onAlbum, boardFocus, onBoardFocus }: { close: () => void; dark: boolean; active: Item | null; select: (id: Item) => void; hover: (id: Item | null) => void; reduced: boolean; page: number; setPage: (page: number) => void; mobile: boolean; album: string; onAlbum:(name:string)=>void; boardFocus: BoardFocus | null; onBoardFocus:(focus: BoardFocus | null)=>void }) {
  const events = (id: Item) => ({ onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 6) select(id); }, onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (e.eventObject.parent) e.eventObject.parent.userData.hovered = true; hover(id); }, onPointerOut: (e: ThreeEvent<PointerEvent>) => { if (e.eventObject.parent) e.eventObject.parent.userData.hovered = false; hover(null); } });
  const screenWidth = mobile ? 430 : 900;
  return <FocusedSurface.Provider value={!!active}><CompactContent.Provider value={mobile && !!active}>
    <RoomLighting dark={dark} reduced={reduced}/>
    <RoomArchitecture onAlbum={onAlbum}/>
    <DeskFurniture/>
    {active==='travel' && <group position={[.1,6.8,.5]}>
      <Box p={[0,0,-.065]} s={[2.84,1.59,.055]} radius={.026} color="#374c40"/>
      {[-1,1].map(side=><Box key={side} p={[side*.683,0,-.017]} s={[1.356,1.49,.056]} radius={.015} color="#e2d5b9"/>)}
      <Surface fixed p={[0,0,.015]} width={760} height={410} worldWidth={2.7}>
        <div className="travel-album">
          <div className="album-index">
            <span>Gerard Lum</span><h2>{album}</h2>
            <div className="album-tabs" role="tablist" aria-label="Travel albums">
              {roomAlbums.map(a=><button key={a.name} role="tab" aria-selected={album===a.name} onClick={()=>onAlbum(a.name)}>{a.name}</button>)}
            </div>
          </div>
          <div className="album-photos" role="tabpanel" aria-label={album}>
            {roomAlbums.find(a=>a.name===album)?.photos.map(p=><img key={p.src} src={asset(p.src)} alt={p.alt}/>)}
            <p>Photographs to come</p>
          </div>
        </div>
      </Surface>
    </group>}
    {/* Monitor: live HTML is mounted on its actual glass surface. */}
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('projects')} position={[0, 0, 0]}>
      <Box p={[.1, 2.315, -.06]} s={[.67, .06, .4]} color="#373b36"/>
      <Box p={[.1, 2.895, -.09]} s={[.12, 1.2, .13]} color="#353a34"/>
      <Box p={offset(anchors.monitor, 0, 0, -.075)} s={[mobile ? 1.72 : 2.34, mobile ? 2 : 1.413, .13]} color="#292e29"/>
      <Box p={offset(anchors.monitor, 0, mobile ? -.966 : -.667, -.008)} s={[mobile ? 1.56 : 2.22,.034,.014]} radius={.006} color="#444a45"/>
      <Surface fixed p={anchors.monitor} width={screenWidth} height={mobile ? 500 : screenWidth * .565} worldWidth={mobile ? 1.6 : 2.214} enabled={active === 'projects'}>
        <div className="room-projects"><ProjectsDeck onExit={close} monitorActive={active === 'projects'}/></div>
      </Surface>
    </group></InteractiveGlow>
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('leadership')} position={anchors.board}>
      <Box p={[0,0,-.1]} s={[3.5,1.55,.12]} color="#876647"/>
      <Box p={[0,0,-.03]} s={[3.36,1.43,.025]} color="#ad8960"/>
      <Surface fixed p={[0,0,0]} width={950} height={410} worldWidth={3.25} enabled={active==='leadership'}><RoomBoard focus={boardFocus} onFocus={onBoardFocus}/></Surface>
    </group></InteractiveGlow>
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('about')}><Book active={active === 'about'} reduced={reduced} open={() => select('about')} page={page} setPage={setPage} showCover={true}/></group></InteractiveGlow>
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('contact')}>
      <Box p={[2.05, 2.335, .92]} s={[.78, .08, .3]} color="#624a36"/>
      <Box p={[2.05, 2.385, .89]} s={[.72, .08, .07]} color="#564232"/>
      <ContactStack mobile={mobile} active={active === 'contact'}/>
    </group></InteractiveGlow>
    <InteractiveGlow enabled={true} reduced={reduced}><MotionGroup reduced={reduced} {...events('resume')} position={[-1.65,2.325,.15]} rotation={[-Math.PI/2,0,0]}>
      <Box p={[0, 0, 0]} s={[.7,.97,.014]} color="#fffbed"/>
      <Surface p={[0,0,.012]} width={1300} height={1800} worldWidth={.66} enabled={active==='resume'}><Suspense fallback={<p>Opening paper...</p>}><ResumePaper focused={active==='resume'}/></Suspense></Surface>
    </MotionGroup></InteractiveGlow>
    <DetailedChair/>
    <PlushBed/>
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('softball')} position={[5.9, 2.265, -1.85]}>
      <group position={[-2.55, 1.335, 1.2]}><SoftballGear/></group>
    </group></InteractiveGlow>
    <HangingSign kind="softball" active={active === 'softball'} reduced={reduced}/>
    <HangingSign kind="kopi" active={active === 'kopi'} reduced={reduced}/>
    <InteractiveGlow enabled={true} reduced={reduced}><group {...events('kopi')} position={anchors.kopi}>
      <KopiCup/>

    </group></InteractiveGlow>
  </CompactContent.Provider></FocusedSurface.Provider>;
}

class RoomBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function RoomScene({ onFallback }: { onFallback: (id: SectionId | 'kopi', element: HTMLElement) => void }) {
  const control = useRef<CameraControlsImpl>(null);
  const [limits, setLimits] = useState<CameraLimits>({left:false,right:false,up:false,down:false,near:false,far:false});
  const updateLimits = useCallback((next: CameraLimits) => setLimits(old => Object.keys(next).every(k => old[k as keyof CameraLimits] === next[k as keyof CameraLimits]) ? old : next), []);
  const [boardFocus,setBoardFocus] = useState<BoardFocus | null>(null);
  const boardFocusRef = useRef(boardFocus); boardFocusRef.current = boardFocus;
  const [album,setAlbum] = useState('Greece');
  const [dark, setDark] = useState(() => new Date().getHours() >= 19 || new Date().getHours() < 7);
  useEffect(() => {
    let night = new Date().getHours() >= 19 || new Date().getHours() < 7;
    const update = () => {
      const next = new Date().getHours() >= 19 || new Date().getHours() < 7;
      if (next !== night) { night = next; setDark(next); }
    };
    const timer = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);
  const [active, setActive] = useState<Item | null>(null);
  const [hovered, setHovered] = useState<Item | null>(null);
  const [page, setPage] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLElement>(null);
  const magnet = useRoomMagnet(root);
  const nav = useRef<HTMLDivElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)'), size = matchMedia('(max-width: 640px)');
    const update = () => { setReduced(motion.matches); setMobile(size.matches); }; update();
    motion.addEventListener('change', update); size.addEventListener('change', update);
    // Fractional section edges can intersect by less than a pixel at Home.
    // Keep the mounted room/camera, but do not render an imperceptible sliver.
    let intersects = false;
    const syncVisibility = () => setVisible(intersects && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting && entry.intersectionRatio >= .005;
      syncVisibility();
    }, { threshold: [0, .005] });
    observer.observe(root.current!);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => { motion.removeEventListener('change', update); size.removeEventListener('change', update); observer.disconnect(); document.removeEventListener('visibilitychange', syncVisibility); };
  }, []);
  function select(id: Item) { setActive(id); setHovered(null); track(`open_${id}`); magnet.align(); }
  function close() { const previous = active; setActive(null); nav.current?.querySelector<HTMLButtonElement>(`[data-item="${previous}"]`)?.focus({ preventScroll: true }); }
  useEffect(() => {
    if (active) returnButton.current?.focus({ preventScroll: true });
    let frame = 0, attempts = 0;
    const focusContent = () => {
      if (document.activeElement !== returnButton.current) return;
      const selector = active === 'projects' ? '.project-window-content' : active === 'leadership' ? '.room-pinboard' : null;
      if (!selector) return;
      const element = root.current?.querySelector<HTMLElement>(selector);
      if (element?.checkVisibility({ visibilityProperty: true })) element.focus({ preventScroll: true });
      if (element !== document.activeElement && ++attempts < 240) frame = requestAnimationFrame(focusContent);
    };
    const timer = active === 'projects' || active === 'leadership'
      ? window.setTimeout(focusContent, reduced ? 0 : 1250) : undefined;
    const key = (e: KeyboardEvent) => {
      if (!active || !root.current?.contains(document.activeElement)) return;
      if (e.key === 'Escape') { e.preventDefault(); if(active==='leadership' && boardFocusRef.current) setBoardFocus(null); else close(); }
      if (active === 'about' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); setPage(p => Math.max(0, Math.min(2, p + (e.key === 'ArrowRight' ? 1 : -1)))); }
    };
    window.addEventListener('keydown', key); return () => { window.removeEventListener('keydown', key); clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [active, reduced]);
  const view = useMemo<RoomView | null>(() => {
    if (!active) return null;
    if (active === 'about') return {target: mobile ? offset(anchors.bookOpen,.284,.09) : offset(anchors.bookOpen,0,.09), width: mobile ? .7 : 1.35, height: .9, normal:[0,1,.001]};
    if (active === 'contact') return {...views.contact, target:offset(anchors.contact,0,mobile ? .185 : 0), normal:[.27,.17,1], minDistance:3.6, width: .784, height: mobile ? 1.015 : .56};
    if (active === 'projects') return {...views.projects, width:mobile ? 1.84 : views.projects.width, target: anchors.monitor, maxDistance: 2.1, height: mobile ? 2.24 : 1.71};
    if (active === 'leadership') return boardFocus ? {target:offset(anchors.board,(boardFocus.x-475)*3.25/950,-(boardFocus.y-205)*3.25/950),width:1.46,height:1.05,instant:boardFocus.instant} : {...views.leadership, target: anchors.board, height: 1.8};
    if (active === 'resume') return {target:[-1.65,2.337,.15], width: .86, height: 1.14, normal:[0,1,.001]};
    return views[active];
  }, [active, mobile, boardFocus]);
  const exitRoom = useCallback((direction: -1 | 1) => { setActive(null); magnet.release(direction); }, [magnet.release]);
  const resetCamera = () => { const c = control.current; if (!c) return; const distance = c.maxDistance / 1.375; void c.setLookAt(4.2, 7.1, distance, -.25, 3.5, .3, !reduced); void c.dollyTo(distance, !reduced); };
  const fallback = <div className="room-fallback"><h2>The room needs WebGL.</h2><p>You can still explore every story here.</p>{items.filter(item=>item.id!=='travel').map(item => <button key={item.id} onClick={e => onFallback(item.id as SectionId|'kopi', e.currentTarget)}>{item.label}</button>)}</div>;
  return <section ref={root} className={`room-shell ${active ? 'room-focused' : ''}`} id="desk" aria-label="Gerard’s interactive 3D room" data-lighting={dark ? 'dark' : 'light'} data-active={active || 'overview'} data-page={page + 1} data-visible={visible} data-magnet={magnet.mode}>
    <div className="room-stage" style={{ cursor: hovered ? 'pointer' : active ? 'auto' : 'grab' }} onPointerLeave={() => setHovered(null)}>

      <RoomBoundary fallback={fallback}><Canvas shadows dpr={[1, 1.5]} frameloop={visible ? 'demand' : 'never'} camera={{ position: [5.6, 4.2, 8.6], fov: 40, near: .05, far: 60 }} gl={{ antialias: true, alpha: true }} fallback={fallback} onCreated={() => setReady(true)}>
        <RoomCamera view={view} reduced={reduced} engaged={magnet.mode === 'engaged'} control={control} exit={exitRoom} limits={updateLimits}/>
        <RoomMaterials><Room close={close} dark={dark} active={active} select={select} hover={setHovered} reduced={reduced} page={page} setPage={setPage} mobile={mobile} boardFocus={boardFocus} onBoardFocus={setBoardFocus} album={album} onAlbum={name=>{setAlbum(name);select('travel')}}/></RoomMaterials>
      </Canvas></RoomBoundary>
      {!ready && <p className="room-loading" role="status">Setting the room up…</p>}
      {active === 'leadership' && boardFocus && <div className="room-board-actions polaroid-caption"><button aria-label="Show entire corkboard" onClick={()=>setBoardFocus(null)}>Entire board</button><div><span>Drag to explore / Scroll to pan / Esc for entire board</span><p>{prints[boardFocus.selected].alt}</p></div></div>}
      {active === 'resume' && <a className="room-resume-download" href={asset("resume.pdf")} download="Gerard-Lum-Resume.pdf">Download PDF</a>}
      <div className="room-topline"><span>Make yourself at home.</span>{active && <button ref={returnButton} onClick={close}><RotateCcw size={16}/> Back to the room <kbd>esc</kbd></button>}</div>
      {ready && <div className="room-camera" aria-label="Room camera controls" onClick={() => control.current?.update(1 / 60)}>
        <div className="room-camera-slot">
        <div className="room-camera-tools" inert={!!active} aria-hidden={!!active}>
        <button aria-label="Rotate left" disabled={limits.left} onClick={() => void control.current?.rotate(-.15, 0, !reduced)}><ArrowLeft size={16}/></button>
        <button aria-label="Rotate right" disabled={limits.right} onClick={() => void control.current?.rotate(.15, 0, !reduced)}><ArrowRight size={16}/></button>
        <button aria-label="Rotate up" disabled={limits.up} onClick={() => void control.current?.rotate(0, -.1, !reduced)}><ArrowUp size={16}/></button>
        <button aria-label="Rotate down" disabled={limits.down} onClick={() => void control.current?.rotate(0, .1, !reduced)}><ArrowDown size={16}/></button>
        <button aria-label="Zoom out" disabled={limits.far} onClick={() => { const c = control.current; if(c) void c.dollyTo(Math.min(c.maxDistance, c.distance * 1.15), !reduced); }}><ZoomOut size={16}/></button>
        <button aria-label="Zoom in" disabled={limits.near} onClick={() => { const c = control.current; if(c) void c.dollyTo(Math.max(c.minDistance, c.distance / 1.15), !reduced); }}><ZoomIn size={16}/></button>
        <button aria-label="Reset camera" onClick={resetCamera}><RotateCcw size={16}/></button>
        </div>
        <span className="room-camera-title" aria-live="polite">{items.find(item => item.id === active)?.label}</span>
        </div>
        <button className="room-light-toggle" role="switch" aria-checked={dark} aria-label="Dark room lighting" title={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={()=>setDark(value=>!value)}>{dark ? <Moon size={17}/> : <Sun size={17}/>}</button>
      </div>}

      {!active && <div className="room-guide"><MousePointer2 size={16}/><span aria-live="polite">{hovered ? `Explore ${items.find(i => i.id === hovered)?.label.toLowerCase()}` : 'Drag to rotate / Right-drag to pan / Scroll to zoom'}</span></div>}
    </div>
    <div className="room-navigation" ref={nav} aria-label="Explore room objects">{items.map(item => <button key={item.id} data-item={item.id} aria-pressed={active === item.id} onClick={() => select(item.id)}>{item.label}</button>)}</div>
  </section>;
}
