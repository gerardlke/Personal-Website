import * as THREE from 'three';
import { createJourneyPlaneModel } from './leadershipPlane';
import { flightDuration, groundStop, landingDistance, sampleJourney, type LeadershipJourney } from './leadershipJourney';
import { asset } from './assets';
import { createGlobeMaterial } from './leadershipGlobeMaterial';
import { leadershipPhotos } from './leadershipGlobeContent';

// Authored fictional geography; longitude/latitude are radians, not real locations.
export const journeyContinents = [
  { id: 'temasek', lon: 0, lat: .08, width: .78, height: .87, seed: 2 },
  { id: 'national-service', lon: 1.8, lat: .26, width: .70, height: .78, seed: 5 },
  { id: 'eunoia', lon: -1.85, lat: .18, width: .76, height: .83, seed: 8 },
  { id: 'catholic-high', lon: 3.05, lat: -.35, width: .64, height: .65, seed: 11 },
];
const wrap = (n: number) => THREE.MathUtils.euclideanModulo(n + Math.PI, Math.PI * 2) - Math.PI;
const point = (lon: number, lat: number, radius = 1) => new THREE.Vector3(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)).multiplyScalar(radius);
function terrain(lon: number, lat: number) {
  let land = -1;
  for (const c of journeyContinents) {
    const x = wrap(lon - c.lon) / c.width, y = (lat - c.lat) / c.height;
    const a = Math.atan2(y, x);
    const coast = .85 + .15 * Math.sin(a * 3 + c.seed) + .12 * Math.cos(a * 5 - c.seed) + .07 * Math.sin(a * 9 + c.seed) + .025 * Math.cos(a * 19 + c.seed);
    land = Math.max(land, coast - Math.hypot(x, y));
  }
  return land;
}

function surfaceRadius(direction: THREE.Vector3) {
  const t = terrain(Math.atan2(direction.x, direction.z), Math.asin(direction.y));
  const lift = THREE.MathUtils.smoothstep(t, -.012, .025) * .033;
  const relief = t > .025 ? .012 * (1 - Math.abs(noise3(direction.x * 24, direction.y * 24, direction.z * 24) * 2 - 1)) * THREE.MathUtils.smoothstep(t, .025, .18) : 0;
  const ice = THREE.MathUtils.smoothstep(Math.abs(direction.y), .969, .979) * .012;
  return 1 + Math.max(lift + relief, ice);
}

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const poleLimit = Math.PI / 2, poleRest = poleLimit - .12;
function resistPitch(current: number, delta: number) {
  const next = current + delta;
  if (Math.abs(next) <= poleRest || Math.sign(delta) !== Math.sign(next)) return THREE.MathUtils.clamp(next, -poleLimit, poleLimit);
  const band = poleLimit - poleRest, held = Math.max(0, Math.abs(current) - poleRest);
  const outward = Math.abs(next) - Math.max(Math.abs(current), poleRest);
  return Math.sign(next) * (poleLimit - (band - held) * Math.exp(-outward / band));
}
function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const u = smoother(x - ix), v = smoother(y - iy), w = smoother(z - iz);
  const hash = (a: number, b: number, c: number) => {
    let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const mix = THREE.MathUtils.lerp;
  return mix(mix(mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), u), mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u), v),
    mix(mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u), mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u), v), w);
}


export function createLeadershipGlobe(host: HTMLDivElement, onPhoto: (id: string) => void, onFailure: () => void, journey: LeadershipJourney) {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
  catch { onFailure(); return null; }
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.3, 1.3, 1.15, -1.15, .1, 20);
  camera.position.set(0, 0, 6);
  const world = new THREE.Group(); scene.add(world);
  const textures: THREE.Texture[] = [];
  let disposed = false, contextFailed = false, visible = false, frame = 0, last = 0;
  let yaw = 0, pitch = -.09, vx = 0, vy = 0;
  let target: { yaw: number; pitch: number; fromYaw: number; fromPitch: number; start: number } | null = null;
  let inspection = false, framing = 0, framingFrom = 0, framingStart = 0;
  let inspectedPhoto: string | null = null;
  let layout = { radius: 1, activeRadius: 1, restingX: 0, restingY: 0, activeX: 0, activeY: 0, overviewYaw: 0 };
  host.dataset.reveal = '1.0000';
  const section = host.closest<HTMLElement>('.leadership-globe')!;
  const trail = section.querySelector<HTMLElement>('.lg-trail')!;
  let down: { id: number; x: number; y: number; lastX: number; lastY: number; time: number; moved: boolean } | null = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Align the geometry's duplicated UV seam with the map's back meridian.
  // Retain the original UVs so triangles never interpolate across u=0/1.
  const geo = new THREE.SphereGeometry(1, 640, 448).rotateY(-Math.PI / 2);
  const positions = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.fromBufferAttribute(positions, i).normalize();
    v.multiplyScalar(surfaceRadius(v)); positions.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const surface = createGlobeMaterial(renderer, journeyContinents);
  const material = surface.material;
  const globe = new THREE.Mesh(geo, material);
  globe.castShadow = true; globe.receiveShadow = true; world.add(globe);
  // Real rounded moss cushions add parallax and a soft, irregular silhouette.
  // One instanced draw keeps the detail independent of raster texture size.
  const growth: THREE.Vector3[] = [];
  const samples = 150000;
  const growthRandom = (seed: number) => {
    let n = Math.imul(seed + 1, 1597334677);
    n = Math.imul(n ^ (n >>> 16), 2246822519);
    return ((n ^ (n >>> 13)) >>> 0) / 4294967295;
  };
  for (let i = 0; i < samples; i++) {
    const y = 1 - 2 * growthRandom(i * 2), lon = growthRandom(i * 2 + 1) * Math.PI * 2;
    if (Math.abs(y) > .968) continue;
    const lat = Math.asin(y);
    if (terrain(lon, lat) > .018) growth.push(point(lon, lat));
  }
  const mossGeometry = new THREE.SphereGeometry(1, 5, 3);
  const mossMaterial = new THREE.MeshStandardMaterial({ roughness: 1, color: 'white' });
  const moss = new THREE.InstancedMesh(mossGeometry, mossMaterial, growth.length);
  const cushion = new THREE.Object3D(), tint = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  growth.forEach((p, i) => {
    const clump = noise3(p.x * 85, p.y * 85, p.z * 85);
    const size = .0017 + clump * .0018;
    cushion.position.copy(p).multiplyScalar(surfaceRadius(p) + .0008);
    cushion.quaternion.setFromUnitVectors(up, p);
    cushion.rotateY(i * 2.39996); cushion.scale.set(size, size * .8, size);
    cushion.updateMatrix(); moss.setMatrixAt(i, cushion.matrix);
    tint.setRGB(.045 + clump * .075, .16 + clump * .14, .004 + clump * .009);
    moss.setColorAt(i, tint);
  });
  growth.length = 0;
  moss.instanceMatrix.needsUpdate = true;
  moss.receiveShadow = true; world.add(moss);
  scene.add(new THREE.HemisphereLight('#f4fcff', '#66849a', 1.5));
  const sun = new THREE.DirectionalLight('#fff8e9', 3.6); sun.position.set(-4.5, 1.8, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -2; sun.shadow.camera.right = 2; sun.shadow.camera.top = 2; sun.shadow.camera.bottom = -2; sun.shadow.normalBias = .008; sun.shadow.bias = -.0002; sun.shadow.radius = 5; scene.add(sun);
  const shadowSize = { value: new THREE.Vector2(1, 1) };
  const shadowMaterial = new THREE.ShadowMaterial({ opacity: .13 });
  shadowMaterial.onBeforeCompile = shader => {
    shader.uniforms.shadowSize = shadowSize;
    shader.fragmentShader = 'uniform vec2 shadowSize;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', `
      vec2 edge = min(gl_FragCoord.xy, shadowSize - gl_FragCoord.xy);
      gl_FragColor.a *= smoothstep(0.0, 220.0, min(edge.x, edge.y));
      #include <tonemapping_fragment>
    `);
  };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), shadowMaterial); shadow.position.z = -1.5; shadow.receiveShadow = true; scene.add(shadow);
  const photos: THREE.Object3D[] = [];
  const photoCards = new Map<string, THREE.Group>();
  function curvedPrint(width: number, height: number, card: THREE.Group) {
    const geometry = new THREE.PlaneGeometry(width, height, 16, 12), positions = geometry.attributes.position;
    const inverse = card.quaternion.clone().invert(), p = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyQuaternion(card.quaternion).add(card.position).normalize();
      // A smooth paper shell clears the highest relief, without inheriting the
      // mountain noise or pushing planar corners far beyond the globe's limb.
      p.multiplyScalar(1.053).sub(card.position).applyQuaternion(inverse);
      positions.setXYZ(i, p.x, p.y, p.z);
    }
    geometry.computeVertexNormals(); return geometry;
  }
  const loader = new THREE.TextureLoader();
  for (const continent of journeyContinents) {
    const entries = leadershipPhotos.filter(p => (p.placementId ?? p.groupId) === continent.id);
    entries.forEach((photo, i) => {
      const offsets = [[-.32, .36], [.30, .08], [-.23, -.35], [.36, -.48], [-.43, -.02], [.10, .61]];
      const [dx, dy] = offsets[i % offsets.length];
      const card = new THREE.Group();
      card.position.copy(point(continent.lon + dx, continent.lat + dy, 1.065));
      const normal = card.position.clone().normalize();
      const north = new THREE.Vector3(0, 1, 0).addScaledVector(normal, -normal.y).normalize();
      const east = north.clone().cross(normal).normalize();
      card.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, north, normal));
      const width = photo.image ? .39 : .25, height = width / photo.aspectRatio;
      card.userData.lon = continent.lon + dx; card.userData.lat = continent.lat + dy;
      card.userData.width = width + .025; card.userData.height = height + .065;
      const paper = new THREE.Mesh(curvedPrint(width + .025, height + .065, card), new THREE.MeshStandardMaterial({ color: '#faf4e3', roughness: .95, side: THREE.DoubleSide }));
      paper.castShadow = true; paper.receiveShadow = true; paper.userData.photoId = photo.id; card.add(paper); photos.push(paper);
      const face = new THREE.Mesh(curvedPrint(width, height, card), new THREE.MeshStandardMaterial({ color: photo.image ? '#e0ddd1' : '#c6cbb6', roughness: .87 }));
      face.position.set(0, .014, .005); face.userData.photoId = photo.id; card.add(face); photos.push(face);
      if (photo.image) loader.load(asset(photo.image), texture => {
        if (disposed) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; textures.push(texture); face.material.map = texture; face.material.color.set('white'); face.material.needsUpdate = true; wake();
      }, undefined, () => { if (!disposed) { face.material.color.set('#b2b8a0'); wake(); } });
      else {
        const label = document.createElement('canvas'); label.width = 512; label.height = Math.round(512 / photo.aspectRatio);
        const ink = label.getContext('2d')!; ink.fillStyle = '#dce0ce'; ink.fillRect(0, 0, label.width, label.height);
        ink.fillStyle = '#47523b'; ink.textAlign = 'center'; ink.font = '25px Georgia';
        ink.fillText('Photograph', 256, label.height / 2 - 5); ink.fillText('to come', 256, label.height / 2 + 29);
        const texture = new THREE.CanvasTexture(label); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture); face.material.map = texture; face.material.color.set('white');
      }
      const pin = new THREE.Mesh(new THREE.SphereGeometry(.019, 20, 16), new THREE.MeshStandardMaterial({ color: '#954b36', roughness: .26, metalness: .25 }));
      pin.position.set(0, height / 2 + .014, .035); pin.scale.z = .75; pin.castShadow = true; card.add(pin);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .03, 8), new THREE.MeshStandardMaterial({ color: '#888b78', metalness: .8, roughness: .3 }));
      stem.rotation.x = Math.PI / 2; stem.position.copy(pin.position); stem.position.z = .017; card.add(stem); world.add(card); photoCards.set(photo.id, card);
    });
  }
  // A real mesh shares the globe's depth buffer and sun; never screen-cull it
  // by longitude. The opaque globe naturally occludes the far-side aircraft.
  const aircraft = createJourneyPlaneModel(); aircraft.scale.setScalar(.058 * 1.5 * 1.6); world.add(aircraft);
  const landingObstacles = [...photoCards.values()].map(card => ({
    center: card.position, inverse: card.quaternion.clone().invert(),
    width: card.userData.width, height: card.userData.height,
  }));
  const landingLocal = new THREE.Vector3();
  const landings = journeyContinents.map(continent => {
    const candidates: THREE.Vector3[] = [];
    for (let i = 0; i < 600; i++) {
      const lon = continent.lon + (Math.random() * 2 - 1) * continent.width * .72;
      const lat = continent.lat + (Math.random() * 2 - 1) * continent.height * .72;
      const p = point(lon, lat);
      // Keep the whole wingspan inland and clear of the curved photographs.
      if (terrain(lon, lat) > .20 && landingObstacles.every(obstacle => {
        landingLocal.copy(p).multiplyScalar(1.053).sub(obstacle.center).applyQuaternion(obstacle.inverse);
        // Expand each print's actual local footprint by the enlarged aircraft,
        // retaining real gaps that a large circular exclusion would discard.
        return landingLocal.z < -.3 || Math.abs(landingLocal.x) > obstacle.width / 2 + .15 || Math.abs(landingLocal.y) > obstacle.height / 2 + .15;
      })) candidates.push(p);
    }
    // The search is bounded; never substitute a sea/photo landing if full.
    return { id: continent.id, candidates };
  }).filter(land => land.candidates.length);
  host.dataset.flightLandings = landings.map(land => land.id).join(',');
  let landing = landings[0];
  let origin = landing?.candidates[0].clone() ?? point(0, 0);
  let destination = origin.clone(), elapsed = 0, baseDuration = 32, active = false, pending = false;
  let groundDuration = groundStop(), waitRemaining = groundDuration, sequence = journey.get().sequence;
  let startAltitude = 0, previousAltitude = 0, parkedProgress = 0;
  let lockedContinent: string | null = null, unlockTurn = 0;
  const flightPosition = new THREE.Vector3(), flightNormal = origin.clone(), heading = new THREE.Vector3(), right = new THREE.Vector3();
  let axis = new THREE.Vector3(0, 1, 0), arc = 0;
  function planFlight(id: string, lock = false) {
    const next = landings.find(land => land.id === id);
    if (!next || (!lock && lockedContinent)) return;
    if (lock) { lockedContinent = id; unlockTurn = 0; wake(); }
    if (landing === next) return;
    origin.copy(flightNormal);
    landing = next;
    destination = next.candidates[Math.floor(Math.random() * next.candidates.length)].clone();
    axis.crossVectors(origin, destination);
    if (axis.lengthSq() < 1e-8) axis.crossVectors(origin, new THREE.Vector3(0, 1, 0));
    axis.normalize(); arc = origin.angleTo(destination);
    baseDuration = 24 + arc * 9; elapsed = 0; sequence++;
    startAltitude = previousAltitude; parkedProgress = 0;
    // A grounded click queues the common departure; a midair click reroutes
    // from the current spherical position and keeps the aircraft aloft.
    pending = !active; if (active) waitRemaining = 0;
    if (reduced.matches) { active = true; pending = false; elapsed = flightDuration(baseDuration); }
    wake();
  }
  const disconnectJourney = journey.connect(planFlight);
  function updateFlight(dt: number) {
    if (!reduced.matches) {
      if (!active) {
        const waiting = Math.min(waitRemaining, dt); waitRemaining -= waiting; dt -= waiting;
        if (waitRemaining <= 0 && landings.length > 1 && (pending || !lockedContinent)) {
          if (!pending) {
            const choices = landings.filter(land => land !== landing);
            // Both renderers receive the new origin and destination in this tick.
            planFlight(choices[Math.floor(Math.random() * choices.length)].id);
          }
          active = true; pending = false;
        }
      }
      if (active) elapsed = Math.min(flightDuration(baseDuration), elapsed + dt);
    }
    const sample = active ? sampleJourney(elapsed, baseDuration, Math.min(.16, arc * landingDistance * Math.tan(Math.PI / 45) / .19)) : { progress: parkedProgress, distance: parkedProgress, phase: 'parked' as const, altitude: 0, speed: 0, pitch: 0 };
    flightNormal.copy(origin);
    if (active) flightNormal.applyAxisAngle(axis, arc * sample.distance).normalize();
    const lift = active ? sample.phase === 'takeoff' ? startAltitude + (1 - startAltitude) * sample.altitude : sample.altitude : 0;
    const altitude = .19 * lift;
    flightPosition.copy(flightNormal).multiplyScalar(surfaceRadius(flightNormal) + .026 + altitude);
    heading.crossVectors(axis, flightNormal).normalize();
    if (heading.lengthSq() < .5) heading.set(0, 1, 0).addScaledVector(flightNormal, -flightNormal.y).normalize();
    right.crossVectors(heading, flightNormal).normalize();
    aircraft.position.copy(flightPosition);
    const facing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, heading, flightNormal));
    facing.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sample.pitch));
    aircraft.quaternion.slerp(facing, dt > 0 ? 1 - Math.exp(-6 * dt) : 1);
    previousAltitude = lift;
    if (active && elapsed >= flightDuration(baseDuration)) {
      origin.copy(destination); flightNormal.copy(destination); active = false; parkedProgress = 1;
      groundDuration = groundStop(); waitRemaining = groundDuration; previousAltitude = 0;
    }
    const state = { linked: true, locked: lockedContinent !== null, sequence, destination: landing?.id ?? 'temasek',
      phase: active ? sample.phase : 'parked' as const, elapsed, duration: flightDuration(baseDuration),
      progress: sample.progress, distance: sample.distance, speed: active ? sample.speed : 0,
      altitude: active ? lift : 0, waitRemaining, groundDuration };
    journey.publish(state);
    host.dataset.flight = state.phase;
    host.dataset.flightLocked = `${state.locked}`;
    host.dataset.flightPitch = sample.pitch.toFixed(5);
    host.dataset.flightDestination = state.destination;
    host.dataset.flightProgress = sample.progress.toFixed(5);
    host.dataset.flightDistance = sample.distance.toFixed(5);
    host.dataset.flightAltitude = (state.altitude * .19).toFixed(5);
    host.dataset.flightSpeed = (arc * state.speed).toFixed(5);
    host.dataset.flightElapsed = elapsed.toFixed(5);
    host.dataset.flightDuration = state.duration.toFixed(5);
    host.dataset.flightWait = waitRemaining.toFixed(5);
    host.dataset.flightGroundDuration = groundDuration.toFixed(5);
    host.dataset.flightSequence = `${sequence}`;
    host.dataset.flightScale = `${aircraft.scale.x}`;
    host.dataset.flightPosition = flightPosition.toArray().map(n => n.toFixed(5)).join(',');
  }
  function draw(now: number) {
    frame = 0;
    if (disposed || contextFailed || !visible || document.hidden) { last = 0; return; }
    // The slow autonomous flight needs 30fps; retain full-rate direct input,
    // selection travel and framing rather than redrawing dense terrain at idle 60fps.
    if (last && now - last < 1000 / 30 && !down && !target && Math.abs(framing - (inspection ? 1 : 0)) < .0001) {
      frame = requestAnimationFrame(draw); return;
    }
    const flightDt = (now - (last || now)) / 1000;
    const dt = Math.min(flightDt, .05); last = now;
    updateFlight(flightDt);
    if (target !== null) {
      const progress = reduced.matches ? 1 : Math.min(1, (now - target.start) / 1150), ease = smoother(progress);
      yaw = target.fromYaw + wrap(target.yaw - target.fromYaw) * ease;
      pitch = target.fromPitch + (target.pitch - target.fromPitch) * ease;
      if (progress === 1) { yaw = target.yaw; pitch = target.pitch; target = null; }
    } else if (!down && !reduced.matches) {
      yaw += vx * dt; vx *= Math.exp(-3.6 * dt);
      for (let i = 0; i < 4; i++) {
        const step = dt / 4, tension = pitch - THREE.MathUtils.clamp(pitch, -poleRest, poleRest);
        vy += (-100 * tension - (tension ? 20 : 3.6) * vy) * step;
        pitch = THREE.MathUtils.clamp(pitch + vy * step, -poleLimit, poleLimit);
        if (Math.abs(pitch) === poleLimit && Math.sign(vy) === Math.sign(pitch)) vy = 0;
      }
      if (Math.abs(vy) < .002 && Math.abs(pitch) > poleRest && Math.abs(pitch) - poleRest < .0002) { pitch = Math.sign(pitch) * poleRest; vy = 0; }
    }
    yaw = wrap(yaw);
    pitch = THREE.MathUtils.clamp(pitch, -poleLimit, poleLimit);
    if (reduced.matches && !down) pitch = THREE.MathUtils.clamp(pitch, -poleRest, poleRest);
    // Prints always remain in the scene. The opaque sphere alone occludes their backs.
    const nextFraming = inspection ? 1 : 0;
    const progress = reduced.matches ? 1 : Math.min(1, (now - framingStart) / 1150);
    framing = THREE.MathUtils.lerp(framingFrom, nextFraming, inspection ? smoother(progress) : progress ** 2);
    updateFraming();
    const viewPitch = THREE.MathUtils.clamp(pitch - (host.clientWidth < 600 ? framing * .55 : 0), -poleLimit, poleLimit);
    const viewYaw = yaw + layout.overviewYaw * (1 - framing);
    world.rotation.set(viewPitch, viewYaw, 0, 'XYZ');
    world.updateMatrixWorld(true);
    host.dataset.rotation = `${yaw.toFixed(4)},${pitch.toFixed(4)}`;
    host.dataset.viewRotation = `${viewYaw.toFixed(4)},${viewPitch.toFixed(4)}`;
    host.dataset.framing = framing.toFixed(3);
    renderer.render(scene, camera);
    if ((!reduced.matches && (active || pending || !lockedContinent || waitRemaining > 0)) || target !== null || Math.abs(framing - nextFraming) > .0001 || (!down && !reduced.matches && (Math.abs(vx) + Math.abs(vy) > .002 || Math.abs(pitch) > poleRest + .0001))) frame = requestAnimationFrame(draw);
    else last = 0;
  }
  function wake() { if (!frame && !disposed && !contextFailed && visible && !document.hidden) frame = requestAnimationFrame(draw); }
  function aim(nextYaw: number, nextPitch: number) { target = { yaw: nextYaw, pitch: THREE.MathUtils.clamp(nextPitch, -poleRest, poleRest), fromYaw: yaw, fromPitch: pitch, start: performance.now() }; vx = vy = 0; wake(); }
  function frameInspection(active: boolean) { inspection = active; framingFrom = framing; framingStart = performance.now(); host.dataset.state = active ? 'active' : 'inactive'; wake(); }
  function aimPhoto(id: string, active: boolean) {
    const card = photoCards.get(id); if (!card) return;
    // Center the selected print in the visible left hemisphere, clear of the cut edge.
    const frameX = active ? layout.activeX : layout.restingX;
    const radius = active ? layout.activeRadius : layout.radius;
    const safeAngle = Math.asin(THREE.MathUtils.clamp((host.clientWidth - radius * .25 - 24 - frameX) / (radius * 1.053), -.90, .90));
    const angle = active ? Math.min(-.55, safeAngle) : -.12;
    const visibleAngle = Math.min(angle, safeAngle);
    aim(-card.userData.lon + visibleAngle - (active ? 0 : layout.overviewYaw), Math.atan2(Math.sin(card.userData.lat), Math.cos(card.userData.lat) * Math.cos(visibleAngle)));
  }
  function planLayout() {
    const w = host.clientWidth, h = host.clientHeight;
    const compact = w < 600;
    const visibleHeight = Math.min(h, innerHeight);
    const base = compact ? Math.min(visibleHeight * .35, w * .72) : Math.min(visibleHeight * .445, w * .325);
    // Raise the old maximum by up to 1.1x, retaining the actual silhouette vertically.
    const radius = Math.min(base * 1.2 * 1.1, visibleHeight / 2.16);
    const labelRight = Math.max(...[...trail.querySelectorAll('.lg-station-label')].map(label => label.getBoundingClientRect().right));
    // Reserve labels (including their selected scale), then cap visible width
    // at 70% when width allows. Land, paper and pins share the clearance.
    const reservedLeft = Math.max(w * (compact ? .40 : .30), labelRight + 24);
    const minimumX = reservedLeft + radius * 1.12;
    const restingX = Math.max(minimumX, compact ? w - radius * .30 : w - radius * (w >= 1200 ? 1.045 : .92));
    let signLeft = compact ? Math.min(w - 132, Math.max(labelRight + 12, w * .53)) : Math.max(labelRight + 28, trail.clientWidth + 24);
    const signWidth = compact ? Math.max(118, w - signLeft - 14) : Math.min(360, Math.max(240, w * .25));
    // 30% of the diameter is hidden at wide sizes. Narrow layouts reserve
    // actual story width before choosing how much farther right to frame it.
    // Fit the entire lowered silhouette below the sign. Shrink only as much
    // as needed to keep >=40% of its diameter exposed beside the trail.
    const signBottom = visibleHeight * .53;
    const activeRadius = compact ? Math.min(radius, (visibleHeight - signBottom - 28) / 2.16, Math.max(1, w - reservedLeft) / .864) : radius;
    const activeX = compact ? w + activeRadius * .20 : Math.max(minimumX, w - radius * .40, signLeft + signWidth + 24 + radius * 1.06);
    const activeY = compact ? signBottom + 16 + activeRadius * 1.08 : visibleHeight * .50;
    if (!compact) signLeft = Math.max(signLeft, (Math.max(labelRight, trail.clientWidth) + activeX - radius * 1.06 - signWidth) / 2);
    section.style.setProperty('--lg-sign-left', `${signLeft}px`);
    section.style.setProperty('--lg-sign-width', `${signWidth}px`);
    section.style.setProperty('--lg-sign-top', compact ? '23%' : '39%');
    const needsReaim = Math.abs(layout.radius - radius) > .5 || Math.abs(layout.activeX - activeX) > .5;
    // Present a useful continent face inside a narrow exposed slice, without
    // changing the visitor's logical longitude or the plane destination.
    const overviewYaw = Math.min(0, Math.asin(THREE.MathUtils.clamp((w - radius * .12 - restingX) / (radius * 1.065), -.87, .87)));
    layout = { radius, activeRadius, restingX, restingY: compact ? Math.min(visibleHeight * .59, visibleHeight - radius * 1.1) : visibleHeight * .50, activeX, activeY, overviewYaw };
    if (needsReaim && inspection && inspectedPhoto) aimPhoto(inspectedPhoto, true);
    host.dataset.hiddenFraction = ((activeX + activeRadius - w) / (2 * activeRadius)).toFixed(3);
    updateFraming(); wake();
  }
  function updateFraming() {
    const w = host.clientWidth, h = host.clientHeight;
    const { radius, restingX, restingY, activeX, activeY } = layout;
    const centerX = THREE.MathUtils.lerp(restingX, activeX, framing);
    const viewRadius = THREE.MathUtils.lerp(radius, layout.activeRadius, framing);
    const centerY = THREE.MathUtils.lerp(restingY, activeY, framing);
    camera.left = -centerX / viewRadius; camera.right = (w - centerX) / viewRadius;
    camera.top = centerY / viewRadius; camera.bottom = (centerY - h) / viewRadius;
    camera.updateProjectionMatrix();
    host.dataset.globeBounds = `${centerX.toFixed(1)},${centerY.toFixed(1)},${viewRadius.toFixed(1)}`;
  }
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); renderer.getDrawingBufferSize(shadowSize.value);
    planLayout();
  }); resize.observe(host);
  const trailResize = new ResizeObserver(planLayout); trailResize.observe(trail);
  document.fonts.ready.then(() => { if (!disposed) planLayout(); });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (!visible) { vx = vy = 0; down = null; }
    wake();
  }); observer.observe(host);
  const visibility = () => { vx = vy = 0; down = null; last = 0; wake(); };
  document.addEventListener('visibilitychange', visibility); window.addEventListener('blur', visibility);
  const contextLost = (event: Event) => { event.preventDefault(); contextFailed = true; cancelAnimationFrame(frame); frame = 0; disconnectJourney(); onFailure(); };
  const motionChanged = () => { vx = vy = 0; last = 0; if (reduced.matches && (active || pending)) { active = true; pending = false; elapsed = flightDuration(baseDuration); } wake(); }; reduced.addEventListener('change', motionChanged);
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  const raycaster = new THREE.Raycaster();
  function releaseFlightLock(turn: number) {
    if (!lockedContinent) return;
    unlockTurn += Math.abs(turn);
    if (unlockTurn >= .035) { lockedContinent = null; unlockTurn = 0; }
  }
  return {
    rotate(id: string) { const c = journeyContinents.find(c => c.id === id); if (c) aim(-c.lon, c.lat); },
    inspect(id: string | null) { inspectedPhoto = id; frameInspection(id !== null); if (id) aimPhoto(id, true); },
    preview(id: string) { aimPhoto(id, false); },
    key(key: string, shift: boolean) {
      const step = shift ? .6 : .18; target = null; vx = vy = 0;
      if (key.startsWith('Arrow')) releaseFlightLock(step);
      if (key === 'Home') { yaw = 0; pitch = -.09; }
      if (key === 'ArrowLeft') yaw -= step; if (key === 'ArrowRight') yaw += step;
      if (key === 'ArrowUp') pitch = resistPitch(pitch, -step); if (key === 'ArrowDown') pitch = resistPitch(pitch, step); wake();
    },
    start(id: number, x: number, y: number) { unlockTurn = 0; target = null; vx = vy = 0; down = { id, x, y, lastX: x, lastY: y, time: performance.now(), moved: false }; },
    move(id: number, x: number, y: number) {
      if (!down || down.id !== id) return false;
      if (Math.hypot(x - down.x, y - down.y) > 5) down.moved = true;
      if (!down.moved) return false;
      const now = performance.now(), dt = Math.max((now - down.time) / 1000, .008), scale = 2.4 / host.clientHeight;
      const dx = (x - down.lastX) * scale, dy = (y - down.lastY) * scale;
      yaw += dx;
      const previousPitch = pitch; pitch = resistPitch(pitch, dy);
      releaseFlightLock(Math.hypot(dx, pitch - previousPitch));
      vx = THREE.MathUtils.clamp(dx / dt, -1.8, 1.8); vy = THREE.MathUtils.clamp((pitch - previousPitch) / dt, -1.8, 1.8);
      down.lastX = x; down.lastY = y; down.time = now; wake(); return true;
    },
    end(id: number, x: number, y: number, cancel = false) {
      if (!down || down.id !== id) return;
      const moved = down.moved; if (performance.now() - down.time > 100 || cancel) vx = vy = 0; down = null;
      if (!moved && !cancel) {
        const rect = host.getBoundingClientRect(); raycaster.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1), camera);
        const hits = raycaster.intersectObjects([globe, ...photos]); const id = hits[0]?.object.userData.photoId; if (id) onPhoto(id);
      } wake();
    },
    dispose() {
      disposed = true; disconnectJourney(); cancelAnimationFrame(frame); resize.disconnect(); trailResize.disconnect(); observer.disconnect();
      for (const name of ['--lg-sign-left', '--lg-sign-width', '--lg-sign-top']) section.style.removeProperty(name);
      document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', visibility);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach(material => material.dispose()); } });
      reduced.removeEventListener('change', motionChanged);
      moss.dispose(); surface.dispose(); textures.forEach(texture => texture.dispose()); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
