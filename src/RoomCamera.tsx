import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { Box3, Vector3, PerspectiveCamera, Quaternion } from 'three';

// Expand every side of the original pan box by 25% about its centre.
const panBoundary = () => new Box3(new Vector3(-1.9375, 2.484375, -.5375), new Vector3(1.4375, 4.515625, .8375));
export type RoomView = { target: [number, number, number]; width: number; height?: number; minDistance?: number; maxDistance?: number; normal?: [number,number,number]; fitWidth?: boolean; instant?: boolean };
export type CameraLimits = { left: boolean; right: boolean; up: boolean; down: boolean; near: boolean; far: boolean };
export function RoomCamera({ view, reduced, engaged, control, exit, limits }: {
  view: RoomView | null; reduced: boolean; engaged: boolean;
  control: RefObject<CameraControlsImpl | null>;
  exit: (direction: -1 | 1) => void; limits: (value: CameraLimits) => void;
}) {
  const { size, gl, invalidate, camera } = useThree();
  const saved = useRef<{ position: Vector3; target: Vector3; base: number; fov: number } | null>(null);
  const flight = useRef<{ from: Vector3; to: Vector3; fromTarget: Vector3; toTarget: Vector3; fromFov: number; toFov: number; elapsed: number; overhead: boolean } | null>(null);
  useFrame((_, dt) => {
    const c = control.current, f = flight.current;
    if (!c || !f) return;
    f.elapsed += dt;
    const t = Math.min(1, f.elapsed / 1.15);
    const ease = t * t * t * (t * (t * 6 - 15) + 10);
    const p = f.from.clone().lerp(f.to, ease), target = f.fromTarget.clone().lerp(f.toTarget, ease);
    if (f.overhead) {
      // Share the monitor's timing/easing, but distribute the overhead rotation
      // across the whole flight instead of pivoting sharply near the paper.
      const from = f.from.clone().sub(f.fromTarget), to = f.to.clone().sub(f.toTarget);
      const distance = Math.exp(Math.log(from.length()) * (1 - ease) + Math.log(to.length()) * ease);
      const turn = new Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
      p.copy(from.applyQuaternion(new Quaternion().slerp(turn, ease)).multiplyScalar(distance).add(target));
    }
    if (camera instanceof PerspectiveCamera) { camera.fov = f.fromFov + (f.toFov - f.fromFov) * ease; camera.updateProjectionMatrix(); }
    const minimum = c.minDistance, polarMin = c.minPolarAngle, polarMax = c.maxPolarAngle;
    c.minPolarAngle = 0; c.maxPolarAngle = Math.PI;
    c.minDistance = .1;
    void c.setLookAt(p.x, p.y, p.z, target.x, target.y, target.z, false);
    c.minDistance = minimum; c.minPolarAngle = polarMin; c.maxPolarAngle = polarMax;
    if (t < 1) invalidate(); else {
      flight.current = null;
      if (!view) restoreOverview(c);
    }
  });
  const previousBase = useRef(0);
  const base = Math.max(18, 15 / (size.width / size.height));
  const restoreOverview = (c: CameraControlsImpl) => {
    c.minDistance = Math.max(17, 15 / (size.width / size.height)) * (.585 / 1.25);
    c.maxDistance = base * 1.375;
    c.minAzimuthAngle = -Math.PI * 48 / 180; c.maxAzimuthAngle = Math.PI * 48 / 180;
    c.minPolarAngle = Math.PI / 2 - Math.PI * 40 / 180;
    c.maxPolarAngle = Math.PI / 2 - Math.PI * 5 / 180;
    c.setBoundary(panBoundary());
  };
  const previousView = useRef<RoomView | null>(null);
  useEffect(() => {
    const c = control.current;
    if (!c) return;
    if (view && !previousView.current && !flight.current) saved.current = { position: c.getPosition(new Vector3(), false), target: c.getTarget(new Vector3(), false), base: previousBase.current || base, fov: camera instanceof PerspectiveCamera ? camera.fov : 40 };
    c.smoothTime = reduced ? 0 : .5;
    c.draggingSmoothTime = reduced ? 0 : .12;
    // Keep focus limits during BOTH legs of a flight. Restoring them early
    // clamps overhead/close-up poses before the first return frame.
    c.minDistance = .1; c.maxDistance = 100;
    c.minAzimuthAngle = -Infinity; c.maxAzimuthAngle = Infinity;
    c.minPolarAngle = 0; c.maxPolarAngle = Math.PI;
    c.setBoundary(undefined);
    const travel = (position: Vector3, target: Vector3, fov = 40) => {
      if (reduced || view?.instant) { if (camera instanceof PerspectiveCamera) { camera.fov = fov; camera.updateProjectionMatrix(); } flight.current = null; void c.setLookAt(position.x, position.y, position.z, target.x, target.y, target.z, false); }
      else { c.setBoundary(undefined); flight.current = { from: c.getPosition(new Vector3(), false), fromTarget: c.getTarget(new Vector3(), false), to: position, toTarget: target, fromFov: camera instanceof PerspectiveCamera ? camera.fov : 40, toFov: fov, elapsed: 0, overhead: (view?.normal?.[1] ?? 0) > .9 || (previousView.current?.normal?.[1] ?? 0) > .9 }; }
    };
    if (view) {
      const aspect = size.width / size.height;
      const distance = (view.fitWidth ? view.width / (2 * Math.tan(Math.PI / 9) * aspect) : Math.max(view.width / (2 * Math.tan(Math.PI / 9) * aspect), (view.height ?? view.width * .65) / (2 * Math.tan(Math.PI / 9)))) * 1.15;
      const [x, y, z] = view.target;
      const actualDistance = Math.max(view.minDistance ?? 0, Math.min(distance, view.maxDistance ?? Infinity));
      const fov = 2 * Math.atan(Math.tan(Math.PI / 9) * distance / actualDistance) * 180 / Math.PI;
      travel(new Vector3(...(view.normal ?? [0,0,1])).normalize().multiplyScalar(actualDistance).add(new Vector3(x,y,z)), new Vector3(x, y, z), fov);
    } else if (previousView.current && saved.current) {
      const { position, target, base: savedBase, fov } = saved.current;
      const distance = Math.max(c.minDistance, Math.min(c.maxDistance, position.distanceTo(target) * base / savedBase));
      travel(position.clone().sub(target).normalize().multiplyScalar(distance).add(target), target, fov);
    } else if (!previousBase.current) {
      void c.setLookAt(4.2, 7.1, base, -.25, 3.5, .3, false);
      void c.dollyTo(base, false);
    } else {
      void c.dollyTo(c.distance * base / previousBase.current, false);
    }
    if (!view && (!flight.current || reduced)) restoreOverview(c);
    previousView.current = view;
    previousBase.current = base;
    invalidate();
  }, [view, size.width, size.height, base, reduced, control, invalidate, camera]);
  useEffect(() => {
    const element = gl.domElement;
    let lastWheel = 0;
    const wheel = (e: WheelEvent) => {
      const c = control.current;
      if (!c || !engaged || view || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const now = performance.now(), fresh = now - lastWheel > 250;
      lastWheel = now;
      const delta = Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.height : 1)));
      if (fresh && ((delta > 0 && c.distance >= c.maxDistance - .02) || (delta < 0 && c.distance <= c.minDistance + .02))) { exit(delta > 0 ? 1 : -1); return; }
      void c.dollyTo(Math.max(c.minDistance, Math.min(c.maxDistance, c.distance * Math.exp(delta * .002))), !reduced);
      invalidate();
    };
    const context = (e: MouseEvent) => { if (engaged && !view) e.preventDefault(); };
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('contextmenu', context);
    return () => { element.removeEventListener('wheel', wheel); element.removeEventListener('contextmenu', context); };
  }, [gl, engaged, view, reduced, exit, control, invalidate, size.height]);
  const A = CameraControlsImpl.ACTION;
  return <CameraControls ref={control} domElement={gl.domElement} enabled={engaged && !view} mouseButtons={{ left: A.ROTATE, right: A.TRUCK, middle: A.NONE, wheel: A.NONE }} touches={{ one: A.TOUCH_ROTATE, two: A.TOUCH_DOLLY_TRUCK, three: A.NONE }} onStart={() => { flight.current = null; if (!view) restoreOverview(control.current!); }} onUpdate={() => {
    const c = control.current;
    if (!c || view) return;
    limits({ left: c.azimuthAngle <= c.minAzimuthAngle + .001, right: c.azimuthAngle >= c.maxAzimuthAngle - .001, up: c.polarAngle <= c.minPolarAngle + .001, down: c.polarAngle >= c.maxPolarAngle - .001, near: c.distance <= c.minDistance + .02, far: c.distance >= c.maxDistance - .02 });
  }}/>;
}
