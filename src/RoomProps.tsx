import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace, Vector2, Group, Mesh, MeshStandardMaterial, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function usePrint(kind: 'bat' | 'mesh' | 'kopi') {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
    const c = canvas.getContext('2d')!;
    c.fillStyle = kind === 'bat' ? '#17171c' : '#414a43'; c.fillRect(0, 0, 1024, 512);
    if (kind === 'bat') {
      for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? '#ba9b50' : '#7661a3'; c.lineWidth = 7; c.beginPath(); c.moveTo(i * 150, 0); c.lineTo(i * 150 + 210, 512); c.stroke(); }
      c.fillStyle = '#17171c'; c.fillRect(80, 115, 870, 280);
      c.fillStyle = '#cbb16b'; c.font = 'italic bold 112px Arial'; c.fillText('DeMARINI', 100, 235);
      c.fillStyle = '#b5a0d8'; c.font = 'bold 78px Arial'; c.fillText('FLIPPER OG', 150, 330);
      c.fillStyle = '#d8d2c3'; c.font = '24px Arial'; c.fillText('FLS-19   •   ASA   •   1050', 290, 380);
    } else if (kind === 'kopi') {
      c.clearRect(0, 0, 1024, 512);
      c.fillStyle = '#a52224'; c.fillRect(366, 72, 270, 300);
      c.fillStyle = '#fff1dc'; c.textAlign = 'center'; c.font = '112px serif';
      c.fillText('\u4e9a', 501, 202); c.fillText('\u5764', 501, 325);
      c.fillStyle = '#a52224'; c.font = 'bold 35px Georgia'; c.fillText('Ya Kun Kaya Toast', 512, 423);
      c.font = '25px Georgia'; c.fillText('Since 1944', 512, 461);
    } else {
      for (let y = 0; y < 512; y += 12) for (let x = 0; x < 1024; x += 12) { c.fillStyle = '#1c2723'; c.fillRect(x, y, 7, 8); c.fillStyle = '#748075'; c.fillRect(x + 8, y, 2, 11); }
    }
    const result = new CanvasTexture(canvas); result.colorSpace = SRGBColorSpace; result.anisotropy = 4; return result;
  }, [kind]);
  useEffect(() => () => texture.dispose(), [texture]); return texture;
}

/** Each interactive assembly owns its emissive materials; shared room materials stay untouched. */
export function InteractiveGlow({ children, enabled, reduced }: { children: ReactNode; enabled: boolean; reduced: boolean }) {
  const root = useRef<Group>(null!);
  const materials = useRef<MeshStandardMaterial[]>([]);
  useEffect(() => {
    const originals: { mesh: Mesh; original: Mesh['material'] }[] = [];
    root.current.traverse(object => {
      if (!(object instanceof Mesh) || Array.isArray(object.material) || !(object.material instanceof MeshStandardMaterial)) return;
      const original = object.material; const clone = original.clone();
      clone.emissive.set('#d8b971'); object.material = clone;
      originals.push({ mesh: object, original }); materials.current.push(clone);
    });
    return () => { originals.forEach(({ mesh, original }) => { mesh.material = original; }); materials.current.forEach(m => m.dispose()); materials.current = []; };
  }, [enabled]);
  useFrame(({ clock, invalidate }, dt) => {
    const strength = !enabled ? 0 : root.current.userData.hovered ? .18 : reduced ? .09 : .045 + .065 * (1 + Math.sin(clock.elapsedTime * Math.PI * 2 / 3)) / 2;
    materials.current.forEach(m => { m.emissiveIntensity += (strength - m.emissiveIntensity) * (reduced ? 1 : 1 - Math.exp(-10 * dt)); });
    if (enabled && !reduced) invalidate();
  });
  return <group ref={root} onPointerOver={() => { root.current.userData.hovered = true; }} onPointerOut={() => { root.current.userData.hovered = false; }}>{children}</group>;
}

function Part({ at, size, color = '#333d36', rotation = [0, 0, 0] }: { at: [number, number, number]; size: [number, number, number]; color?: string; rotation?: [number, number, number] }) {
  return <RoundedBox position={at} args={size} radius={Math.min(.07, ...size.map(v => v / 3))} smoothness={3} rotation={rotation} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.7}/></RoundedBox>;
}

export function DetailedChair() {
  const mesh = usePrint('mesh');
  const backs = useMemo(() => [[.99, 1.34, .13], [.82, 1.16, .045]].map(([w, h, d]) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 6, .02);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i);
      positions.setXYZ(i, x * (1 - .14 * (y / h + .5)), y, positions.getZ(i) + .09 * Math.cos(y / h * Math.PI) + .16 * x * x);
    }
    geometry.computeVertexNormals(); return geometry;
  }), []);
  useEffect(() => () => backs.forEach(g => g.dispose()), [backs]);
  return <group position={[.35, 0, 2.5]} scale={[1.5, 1.5, 1]} rotation={[0, -.18, 0]}>
    <Part at={[0, .94, 0]} size={[1.08, .2, .94]} color="#48534a"/>
    <Part at={[0, .79, .05]} size={[.55, .12, .6]}/>
    <group position={[0, 1.03, .38]} rotation={[.349, 0, 0]}>
      <mesh geometry={backs[0]} position={[0, .64, .05]} castShadow><meshStandardMaterial color="#333d36" roughness={.7}/></mesh>
      <mesh geometry={backs[1]} position={[0, .64, .13]} castShadow><meshStandardMaterial map={mesh} roughness={.95}/></mesh>
      <Part at={[0, .25, .18]} size={[.71, .16, .13]} color="#515d52"/>
      <Part at={[0, 1.35, .04]} size={[.16, .25, .08]}/>
      <Part at={[0, 1.5, .08]} size={[.65, .27, .18]} color="#48534a"/>
      <Part at={[0, .4, -.08]} size={[.14, .8, .13]}/>
    </group>
    {[-1, 1].map(n => <group key={n}><Part at={[n * .56, 1.21, .04]} size={[.15, .1, .64]}/><Part at={[n * .53, 1.03, .15]} size={[.07, .36, .1]} color="#737c73"/></group>)}
    <mesh position={[0, .51, 0]} castShadow><cylinderGeometry args={[.055, .08, .55, 24]}/><meshStandardMaterial color="#91988e" metalness={.8} roughness={.28}/></mesh>
    {Array.from({ length: 5 }, (_, i) => <group key={i} rotation={[0, i * Math.PI * 2 / 5, 0]}><Part at={[0, .22, .32]} size={[.1, .1, .72]}/>{[-1, 1].map(n => <mesh key={n} position={[n * .065, .105, .65]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[.105, .105, .055, 24]}/><meshStandardMaterial color="#252b27" roughness={.8}/></mesh>)}</group>)}
  </group>;
}

export function SoftballGear() {
  const print = usePrint('bat');
  const barrel = useMemo(() => {
    const g = new CylinderGeometry(.0745, .0745, .72, 48, 1, true);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i), u); }
    return g;
  }, []);
  useEffect(() => () => barrel.dispose(), [barrel]);
  const profile = useMemo(() => [[.055, -.96], [.055, -.91], [.027, -.89], [.027, -.43], [.032, -.36], [.04, -.2], [.068, .05], [.074, .23], [.074, .88], [.065, .93], [0, .94]].map(([x, y]) => new Vector2(x, y)), []);
  return <group>
    <Part at={[0, -.13, -.09]} size={[.52, .07, .55]} color="#624a36"/>
    <mesh position={[0, .075, .02]} castShadow><sphereGeometry args={[.17, 40, 28]}/><meshStandardMaterial color="#dce72d" roughness={.82}/></mesh>
    {[-1, 1].map(n => <group key={n}>{Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return <mesh key={i} position={[n * (.075 + .022 * Math.cos(2 * a)), .075 + .144 * Math.sin(a), .02 + .144 * Math.cos(a)]} rotation={[a, 0, n * .5]}><capsuleGeometry args={[.0035, .019, 3, 5]}/><meshStandardMaterial color="#aa3d30"/></mesh>; })}</group>)}
    <group position={[-.08, .62, .08]} scale={1.25}>
      {[-.62, .62].map(x => <group key={x}><Part at={[x, 0, -.34]} size={[.14, .24, .05]}/><Part at={[x, -.06, -.135]} size={[.1, .05, .43]}/><Part at={[x, -.015, .07]} size={[.1, .12, .045]}/></group>)}
      <group rotation={[0, 0, -Math.PI / 2]}>
        <mesh castShadow><latheGeometry args={[profile, 48]}/><meshStandardMaterial color="#242329" roughness={.38} metalness={.25}/></mesh>
        <mesh position={[0, .52, 0]} rotation={[0, Math.PI, 0]} geometry={barrel}><meshStandardMaterial map={print} roughness={.42}/></mesh>
        {Array.from({ length: 22 }, (_, i) => <mesh key={i} position={[0, -.88 + i * .021, 0]} rotation={[Math.PI / 2 + .09, 0, 0]}><torusGeometry args={[.029, .0035, 5, 20]}/><meshStandardMaterial color={i % 3 ? '#39383e' : '#67567d'} roughness={.95}/></mesh>)}
      </group>
    </group>
  </group>;
}

export function KopiCup() {
  const logo = usePrint('kopi');
  return <group scale={1.3}>
    <mesh position={[0, 0, .002]} rotation={[0, -Math.PI / 2, 0]}><cylinderGeometry args={[.142, .11, .39, 48, 1, true, 0, Math.PI]}/><meshStandardMaterial map={logo} transparent alphaTest={.05} roughness={.6} depthWrite={false}/></mesh>
    <mesh castShadow><cylinderGeometry args={[.135, .105, .4, 40]}/><meshStandardMaterial color="#b98038" roughness={.36}/></mesh>
    <mesh position={[0, .005, 0]}><cylinderGeometry args={[.145, .114, .43, 40, 1, true]}/><meshPhysicalMaterial color="#fff8e5" transparent opacity={.2} roughness={.12} depthWrite={false} side={2}/></mesh>
    <mesh position={[0, .225, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.145, .009, 10, 48]}/><meshPhysicalMaterial color="#f2e2c4" transparent opacity={.65} roughness={.16}/></mesh>
    {Array.from({ length: 9 }, (_, i) => <RoundedBox key={i} args={[.065, .045, .063]} radius={.008} smoothness={2} position={[Math.cos(i * 2.4) * .085, .205 + (i % 2) * .018, Math.sin(i * 2.4) * .085]} rotation={[i * .2, i, .15]}><meshPhysicalMaterial color="#ead7a2" transparent opacity={.75} roughness={.12} depthWrite={false}/></RoundedBox>)}
    <mesh position={[.067, .32, -.02]} rotation={[0, 0, -.3]} castShadow><cylinderGeometry args={[.012, .012, .4, 12]}/><meshStandardMaterial color="#ed3c35" roughness={.4}/></mesh>
  </group>;
}
