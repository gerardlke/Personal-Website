import { cardTiltStep, cardTiltTarget, MAX_CARD_TILT } from './cardTilt';
import * as THREE from 'three';
import { createJourneyPlaneModel } from './leadershipPlane';
import { flightDuration, groundStop, landingDistance, sampleJourney, type LeadershipJourney } from './leadershipJourney';
import { createGlobeMaterial } from './leadershipGlobeMaterial';
import { leadershipPhotos } from './leadershipPhotos';
import { createFlightPath } from './leadershipFlightPath';
import { leadershipSun } from './leadershipSun';
import { createPlaneSpeechBubble } from './leadershipSpeechBubble';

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



const PIN_OUT_MS = 460;
const PHOTO_EXPAND_DELAY_MS = 220;
const PHOTO_EXPAND_MS = 740;
const PHOTO_RETURN_MS = 640;
const PIN_IN_DELAY_MS = 460;
const PIN_IN_MS = 780;

export function createLeadershipGlobe(
  host: HTMLDivElement,
  onPhoto: (id: string) => void,
  onFailure: () => void,
  journey: LeadershipJourney,
  onExpanded: (id: string) => void,
) {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
  catch { onFailure(); return null; }
  // Match native resolution on 1x screens; don't render 2.25x invisible pixels.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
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
  let lightingSecond = -1, lightingChanged = false, renderDirty = true;
  let drawing = false;
  const data = (name: string, value: string) => { if (host.dataset[name] !== value) host.dataset[name] = value; };
  let yaw = 0, pitch = -.09, vx = 0, vy = 0;
  let target: { yaw: number; pitch: number; fromYaw: number; fromPitch: number; start: number } | null = null;
  let inspection = false, framing = 0, framingFrom = 0, framingStart = 0;
  let inspectedPhoto: string | null = null;
  let layout = { radius: 1, activeRadius: 1, restingX: 0, restingY: 0, activeX: 0, activeY: 0, overviewYaw: 0 };
  let layoutFrom = layout, layoutStart = -Infinity, layoutReady = false;
  function sampledLayout(now = performance.now()) {
    const progress = reduced.matches ? 1 : Math.min(1, (now - layoutStart) / 720);
    const ease = smoother(progress);
    return Object.fromEntries(Object.entries(layout).map(([key, value]) => [key, THREE.MathUtils.lerp(layoutFrom[key as keyof typeof layout], value, ease)])) as typeof layout;
  }
  let viewportWidth = 1, viewportHeight = 1;
  host.dataset.reveal = '1.0000';
  const section = host.closest<HTMLElement>('.leadership-globe')!;
  const trail = section.querySelector<HTMLElement>('.lg-trail')!;
  let down: { id: number; x: number; y: number; lastX: number; lastY: number; time: number; moved: boolean } | null = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Align the geometry's duplicated UV seam with the map's back meridian.
  // Retain the original UVs so triangles never interpolate across u=0/1.
  const geo = new THREE.SphereGeometry(1, 320, 224).rotateY(-Math.PI / 2);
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
  const samples = 50000;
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
  scene.add(new THREE.HemisphereLight('#f4fcff', '#66849a', 1.25));
  const sun = new THREE.DirectionalLight('#fff8e9', 3.6); sun.position.set(-4.5, 1.8, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -2; sun.shadow.camera.right = 2; sun.shadow.camera.top = 2; sun.shadow.camera.bottom = -2; sun.shadow.normalBias = .008; sun.shadow.bias = -.0002; sun.shadow.radius = 5; scene.add(sun);
  const photos: THREE.Object3D[] = [];
  type PhotoCardRig = {
    id: string;
    continentId: string;
    lon: number;
    lat: number;
    width: number;
    height: number;
    card: THREE.Group;
    pinGroup: THREE.Group;
    restPos: THREE.Vector3;
    restQuat: THREE.Quaternion;
    pinLocalPos: THREE.Vector3;
    paperGeo: THREE.PlaneGeometry;
    paperCurved: Float32Array;
    paperFlat: Float32Array;
    faceGeo: THREE.PlaneGeometry;
    faceCurved: Float32Array;
    faceFlat: Float32Array;
    phase: 'resting' | 'opening' | 'open' | 'closing';
    phaseStart: number;
    lastFlatten: number;
    closeStartPos: THREE.Vector3;
    closeStartQuat: THREE.Quaternion;
    closeStartScale: number;
    closeStartFlatten: number;
    pinStartWorldPos: THREE.Vector3;
    pinStartWorldQuat: THREE.Quaternion;
    pinOutDir: THREE.Vector3;
  };
  const photoRigs = new Map<string, PhotoCardRig>();
  // Scale in globe units before curving the paper so it stays on the surface.
  const printScale = 1.25;
  const faceOffset = .014 * printScale;
  function buildPrintGeometries(width: number, height: number, card: THREE.Group, offsetY = 0) {
    const geometry = new THREE.PlaneGeometry(width, height, 16, 12);
    geometry.translate(0, offsetY, 0);
    const positions = geometry.attributes.position;
    const flat = new Float32Array(positions.array as Float32Array);
    const inverse = card.quaternion.clone().invert(), p = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyQuaternion(card.quaternion).add(card.position).normalize();
      // A smooth paper shell clears the highest relief, without inheriting the
      // mountain noise or pushing planar corners far beyond the globe's limb.
      p.multiplyScalar(1.053).sub(card.position).applyQuaternion(inverse);
      positions.setXYZ(i, p.x, p.y, p.z);
    }
    const curved = new Float32Array(positions.array as Float32Array);
    geometry.computeVertexNormals();
    return { geometry, curved, flat };
  }
  function applyCardFlatten(rig: PhotoCardRig, flatten: number) {
    if (Math.abs(flatten - rig.lastFlatten) < 0.0005) return;
    rig.lastFlatten = flatten;
    const morph = (geo: THREE.PlaneGeometry, curved: Float32Array, flat: Float32Array) => {
      const arr = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i++) arr[i] = curved[i] + (flat[i] - curved[i]) * flatten;
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    };
    morph(rig.paperGeo, rig.paperCurved, rig.paperFlat);
    morph(rig.faceGeo, rig.faceCurved, rig.faceFlat);
  }
  const loader = new THREE.TextureLoader();
  for (const continent of journeyContinents) {
    const entries = leadershipPhotos.filter(p => (p.placementId ?? p.groupId) === continent.id);
    const offsets = [[-.32, .36], [.30, .08], [-.23, -.35], [.36, -.48], [-.43, -.02], [.10, .61]];
    // Leave a clear landing area below the tall championship print.
    if (continent.id === 'catholic-high') {
      offsets[1] = [.34, .30];
      offsets[2] = [-.33, -.35];
    }
    entries.forEach((photo, i) => {
      const [dx, dy] = offsets[i % offsets.length];
      const card = new THREE.Group();
      card.position.copy(point(continent.lon + dx, continent.lat + dy, 1.065));
      const normal = card.position.clone().normalize();
      const north = new THREE.Vector3(0, 1, 0).addScaledVector(normal, -normal.y).normalize();
      const east = north.clone().cross(normal).normalize();
      card.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, north, normal));
      const width = (photo.image ? .39 : .25) * printScale, height = width / photo.aspectRatio;
      const paperWidth = width + .025 * printScale, paperHeight = height + .065 * printScale;
      const paperBuilt = buildPrintGeometries(paperWidth, paperHeight, card);
      const paper = new THREE.Mesh(paperBuilt.geometry, new THREE.MeshStandardMaterial({ color: '#fffcf6', emissive: '#fffaf2', emissiveIntensity: .31, roughness: .95, side: THREE.DoubleSide }));
      paper.castShadow = true; paper.receiveShadow = true; paper.userData.photoId = photo.id; card.add(paper); photos.push(paper);
      const faceBuilt = buildPrintGeometries(width, height, card, faceOffset);
      const face = new THREE.Mesh(faceBuilt.geometry, new THREE.MeshStandardMaterial({ color: photo.image ? '#e0ddd1' : '#c6cbb6', roughness: .87 }));
      face.position.z = .005; face.userData.photoId = photo.id; card.add(face); photos.push(face);
      if (photo.image) loader.load(photo.image, texture => {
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
      const pinLocalPos = new THREE.Vector3(0, height / 2 + faceOffset, 1.065)
        .setLength(1.053);
      pinLocalPos.z -= 1.065;
      const pinGroup = new THREE.Group();
      pinGroup.position.copy(pinLocalPos);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(.019, 20, 16), new THREE.MeshStandardMaterial({ color: '#954b36', roughness: .26, metalness: .25 }));
      pin.position.set(0, 0, .035); pin.scale.z = .75; pin.castShadow = true; pinGroup.add(pin);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .03, 8), new THREE.MeshStandardMaterial({ color: '#888b78', metalness: .8, roughness: .3 }));
      stem.rotation.x = Math.PI / 2; stem.position.set(0, 0, .017); pinGroup.add(stem);
      card.add(pinGroup); world.add(card);
      photoRigs.set(photo.id, {
        id: photo.id,
        continentId: continent.id,
        lon: continent.lon + dx,
        lat: continent.lat + dy,
        width: paperWidth,
        height: paperHeight,
        card,
        pinGroup,
        restPos: card.position.clone(),
        restQuat: card.quaternion.clone(),
        pinLocalPos,
        paperGeo: paperBuilt.geometry,
        paperCurved: paperBuilt.curved,
        paperFlat: paperBuilt.flat,
        faceGeo: faceBuilt.geometry,
        faceCurved: faceBuilt.curved,
        faceFlat: faceBuilt.flat,
        phase: 'resting',
        phaseStart: 0,
        lastFlatten: 0,
        closeStartPos: new THREE.Vector3(),
        closeStartQuat: new THREE.Quaternion(),
        closeStartScale: 1,
        closeStartFlatten: 0,
        pinStartWorldPos: new THREE.Vector3(),
        pinStartWorldQuat: new THREE.Quaternion(),
        pinOutDir: new THREE.Vector3(0.35, 1, 0.35).normalize(),
      });
    });
  }
  // A real mesh shares the globe's depth buffer and sun; never screen-cull it
  // by longitude. The opaque globe naturally occludes the far-side aircraft.
  const aircraft = createJourneyPlaneModel(); aircraft.scale.setScalar(.058 * 1.5 * 1.6); world.add(aircraft);
  const speechBubble = createPlaneSpeechBubble(); scene.add(speechBubble.group);
  // Local object transforms are authored once; only the world and aircraft move.
  world.traverse(object => { object.updateMatrix(); object.matrixAutoUpdate = false; });
  world.matrixAutoUpdate = aircraft.matrixAutoUpdate = speechBubble.group.matrixAutoUpdate = true;
  const landingObstacles = [...photoRigs.values()].map(rig => ({
    center: rig.restPos, inverse: rig.restQuat.clone().invert(),
    width: rig.width, height: rig.height,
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
  let departureRadius = surfaceRadius(origin) + .026, arrivalRadius = departureRadius;
  let flightRadius = departureRadius, bank = 0;
  let departureSpeed = 0, currentSpeed = 0;
  let lockedContinent: string | null = null, unlockTurn = 0;
  let inspectionContinent: string | null = null;
  const flightPosition = new THREE.Vector3(), flightNormal = origin.clone(), heading = new THREE.Vector3(), right = new THREE.Vector3();
  heading.set(0, 1, 0).addScaledVector(origin, -origin.y).normalize();
  let route: ReturnType<typeof createFlightPath> | null = null, arc = 0, facingInitialized = false;
  const ahead = new THREE.Vector3(), behind = new THREE.Vector3();
  function planFlight(id: string, lock = false, immediate = false) {
    const next = landings.find(land => land.id === id);
    if (!next || (!lock && !immediate && lockedContinent)) return;
    if (lock) { lockedContinent = id; unlockTurn = 0; wake(); }
    if (landing === next) {
      if ((lock || immediate) && pending) {
        active = true; pending = false; waitRemaining = 0;
        if (reduced.matches) elapsed = flightDuration(baseDuration);
        wake();
      }
      return;
    }
    origin.copy(flightNormal);
    departureRadius = flightRadius;
    landing = next;
    destination = next.candidates[Math.floor(Math.random() * next.candidates.length)].clone();
    arrivalRadius = surfaceRadius(destination) + .026;
    const nose = facingInitialized ? new THREE.Vector3(0, 1, 0).applyQuaternion(aircraft.quaternion) : heading;
    route = createFlightPath(origin, destination, nose); arc = route.length;
    departureSpeed = active ? currentSpeed / arc : 0;
    if (active && currentSpeed > 0.05) {
      // Match total flight duration so midair turns continue at the plane's exact current cruise speed.
      const targetDur = arc / (0.85 * Math.max(0.22, currentSpeed));
      baseDuration = Math.max(12, (targetDur - 1.1) / 0.345);
    } else {
      baseDuration = Math.max(20, 14 + arc * 12);
    }
    elapsed = 0; sequence++;
    startAltitude = previousAltitude; parkedProgress = 0;
    // Explicit station requests and photo inspection flights leave immediately
    // rather than waiting out the automatic ground stop.
    pending = !active && !lock && !immediate;
    if (lock || immediate) active = true;
    if (active) waitRemaining = 0;
    if (reduced.matches) { active = true; pending = false; elapsed = flightDuration(baseDuration); }
    wake();
  }
  const disconnectJourney = journey.connect(planFlight);
  function updateFlight(dt: number) {
    if (!reduced.matches) {
      if (!active) {
        const waiting = Math.min(waitRemaining, dt); waitRemaining -= waiting; dt -= waiting;
        if (waitRemaining <= 0 && landings.length > 1 && (pending || (!lockedContinent && !inspectionContinent))) {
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
    const sample = active ? sampleJourney(elapsed, baseDuration, Math.min(.16, arc * landingDistance * Math.tan(Math.PI / 45) / .19), departureSpeed) : { progress: parkedProgress, distance: parkedProgress, phase: 'parked' as const, altitude: 0, speed: 0, pitch: 0 };
    currentSpeed = arc * sample.speed;
    flightNormal.copy(origin);
    if (active && route) {
      route.at(sample.distance, flightNormal);
      route.at(Math.min(1, sample.distance + .001), ahead);
      route.at(Math.max(0, sample.distance - .001), behind);
      heading.copy(ahead).sub(behind);
      heading.addScaledVector(flightNormal, -heading.dot(flightNormal)).normalize();
    }
    const lift = active ? sample.progress <= .4 ? startAltitude + (1 - startAltitude) * sample.altitude : sample.altitude : 0;
    const altitude = .19 * lift;
    // Cruise follows a smooth reference sphere, not individual coast/moss bumps.
    // Blend endpoint ground levels only near the runways, preserving retarget height.
    const departureBlend = smoother(Math.min(1, sample.distance / .22));
    const arrivalBlend = smoother(Math.max(0, (sample.distance - .65) / .35));
    const groundRadius = THREE.MathUtils.lerp(THREE.MathUtils.lerp(departureRadius - .19 * startAltitude, 1.071, departureBlend), arrivalRadius, arrivalBlend);
    flightRadius = active ? groundRadius + altitude : flightRadius;
    flightPosition.copy(flightNormal).multiplyScalar(flightRadius);
    if (heading.lengthSq() < .5) heading.set(0, 1, 0).addScaledVector(flightNormal, -flightNormal.y).normalize();
    right.crossVectors(heading, flightNormal).normalize();
    aircraft.position.copy(flightPosition);
    // Heading is the path tangent, never a separately lagging yaw animation.
    // Roll can ease independently without producing sideways translation.
    const facing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, heading, flightNormal));
    facing.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sample.pitch));
    let desiredBank = 0;
    if (active && route) {
      route.at(Math.min(1, sample.distance + .006), ahead);
      const nextHeading = ahead.sub(flightNormal).normalize();
      desiredBank = THREE.MathUtils.clamp(-right.dot(nextHeading) * arc * sample.speed * 90, -.45, .45);
    }
    bank += (desiredBank - bank) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 5));
    if (!active && Math.abs(bank) < .00001) bank = 0;
    facing.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), bank));
    aircraft.quaternion.copy(facing);
    facingInitialized = true;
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
    data('flight', state.phase);
    data('flightLocked', `${state.locked}`);
    data('flightPitch', sample.pitch.toFixed(5));
    data('flightDestination', state.destination);
    data('flightProgress', sample.progress.toFixed(5));
    data('flightDistance', sample.distance.toFixed(5));
    data('flightAltitude', (state.altitude * .19).toFixed(5));
    data('flightSpeed', (arc * state.speed).toFixed(5));
    data('flightElapsed', elapsed.toFixed(5));
    data('flightDuration', state.duration.toFixed(5));
    data('flightWait', waitRemaining.toFixed(5));
    data('flightGroundDuration', groundDuration.toFixed(5));
    data('flightSequence', `${sequence}`);
    data('flightScale', `${aircraft.scale.x}`);
    data('flightPosition', flightPosition.toArray().map(n => n.toFixed(5)).join(','));
    data('flightHeading', aircraft.quaternion.toArray().map(n => n.toFixed(6)).join(','));
  }
  const renderedWorld = new THREE.Matrix4(), renderedAircraft = new THREE.Matrix4();
  const renderedProjection = new THREE.Matrix4(), renderedBubble = new THREE.Matrix4();
  const aircraftMatrixWorld = new THREE.Matrix4();
  let renderedBubbleVisible = false, currentViewRadius = 400;
  let currentCenterX = 0, currentCenterY = 0;
  let measuredHeaderBottom = 140, measuredTrailRight = 220;
  const planeWorldNormal = new THREE.Vector3();

  const tmpCardPos = new THREE.Vector3(), tmpCardQuat = new THREE.Quaternion();
  const tmpPinRestPos = new THREE.Vector3(), tmpPinPos = new THREE.Vector3();
  const tmpPinNormal = new THREE.Vector3(), tmpPinControl = new THREE.Vector3(), tmpPinOff = new THREE.Vector3();
  const tmpPinSpin = new THREE.Quaternion(), tmpIdentityQuat = new THREE.Quaternion();
  const tmpUp = new THREE.Vector3(0, 1, 0), tmpAxisX = new THREE.Vector3(1, 0, 0), tmpAxisZ = new THREE.Vector3(0, 0, 1);

  const expandedPosition = new THREE.Vector3();
  let captionId: string | null = null;
  const tilt = new THREE.Vector2(), tiltGoal = new THREE.Vector2(), tiltAxis = new THREE.Vector3();
  let tiltMoving = false, tiltChanged = false;
  function photoLayout(rig: PhotoCardRig) {
    const w = viewportWidth, h = viewportHeight;
    const compact = w < 600;
    const left = measuredTrailRight + (compact ? 10 : 18);
    const top = measuredHeaderBottom + (compact ? -4 : 6);
    const bottom = h - 16;
    const room = compact ? Math.max(50, layout.activeX - layout.activeRadius * 1.08 - 6 - left) : w - left - 18;
    const availableH = Math.max(100, bottom - top);
    const aspect = rig.width / rig.height;
    // Size from the clear space before the globe. Allow the pair to extend over it.
    const span = compact ? w - 60 : Math.max(230, layout.activeX - layout.activeRadius * 1.06 - 16 - left);
    const baseWidth = h < 520 && !compact ? (w - left - 52) / 2 : span;
    const progress = THREE.MathUtils.smoothstep(w, 320, 1440);
    // Preserve the 320px layout and grow to 130% of the former 280px cap.
    const commentW = THREE.MathUtils.lerp(208, 364, progress);
    const gap = 18;
    const beside = !compact && room >= Math.min(baseWidth * 1.2, availableH * aspect, 195) + gap + commentW;
    const maxH = beside ? availableH : Math.max(80, availableH - 125);
    const fitWidth = Math.min(1.2 * Math.min(480, baseWidth), beside ? room - gap - commentW : room, maxH * aspect);
    const photoW = fitWidth * 1.08 * THREE.MathUtils.lerp(.90, .7225, progress);
    const photoH = photoW / aspect;
    const cx = left + (beside ? photoW : room) / 2;
    const cy = compact ? layout.activeY : top + (maxH - photoH) * .35 + photoH / 2;
    const commentX = beside ? left + photoW + gap : (compact ? w / 2 : cx) - commentW / 2;
    const commentY = compact ? cy + Math.max(photoH / 2, layout.activeRadius * 1.08) + 12
      : beside ? cy : cy + photoH / 2 + 10;
    return { cx, cy, photoW, photoH, commentX, commentY, commentW, shift: beside ? -50 : 0, bottom };
  }

  type PrintLayout = ReturnType<typeof photoLayout>;
  let currentPrint: PrintLayout | undefined, targetPrint: PrintLayout | undefined;
  let printChanged = false;
  function computeExpandedPhoto(rig: PhotoCardRig, now: number) {
    if (!targetPrint) targetPrint = photoLayout(rig);
    if (currentPrint !== targetPrint) {
      // Reuse the scene clock. Retarget from the last drawn pose on continuous resize.
      const remaining = reduced.matches ? 0 : Math.max(0, 1 - (now - layoutStart) / 350);
      if (!currentPrint || !remaining || rig.phase === 'opening') currentPrint = targetPrint;
      else {
        const previous = currentPrint;
        currentPrint = { ...targetPrint };
        for (const key of Object.keys(currentPrint) as (keyof PrintLayout)[]) {
          currentPrint[key] = THREE.MathUtils.lerp(previous[key], targetPrint[key], 1 - remaining ** 2);
        }
        // The labels can move faster than the interpolated print during a resize.
        if (viewportWidth >= 600) {
          const shift = Math.max(0, measuredTrailRight + 18 - (currentPrint.cx - currentPrint.photoW / 2));
          currentPrint.cx += shift;
          currentPrint.commentX += shift;
        } else {
          currentPrint.cx = Math.max(currentPrint.cx, measuredTrailRight + 10 + currentPrint.photoW / 2);
        }
      }
      const { cx, cy, photoW, commentX, commentY, commentW, bottom } = currentPrint;
      const style = section.style;
      style.setProperty('--lg-note-x', commentX + 'px');
      style.setProperty('--lg-note-y', commentY + 'px');
      style.setProperty('--lg-note-width', commentW + 'px');
      style.setProperty('--lg-note-shift', currentPrint.shift + '%');
      style.setProperty('--lg-print-x', (cx - photoW / 2) + 'px');
      style.setProperty('--lg-print-y', (cy - currentPrint.photoH / 2) + 'px');
      style.setProperty('--lg-print-width', photoW + 'px');
      style.setProperty('--lg-print-height', currentPrint.photoH + 'px');
      style.setProperty('--lg-note-height', Math.max(110, (bottom - commentY) * (1 - currentPrint.shift / 50)) + 'px');
      style.setProperty('--lg-ink-width', photoW * .9 + 'px');
      style.setProperty('--lg-ink-height', photoW * .042 * printScale / rig.width + 'px');
      printChanged = true;
      renderDirty = true;
    }
    const {cx, cy, photoW} = currentPrint;
    expandedPosition.set((cx - currentCenterX) / currentViewRadius, (currentCenterY - cy) / currentViewRadius, 2.6);
    return photoW / currentViewRadius / rig.width;
  }

  // Orthographic projection of the bottom paper margin. Tilt and the brief erase
  // need a moving transform. No DOM measurements or extra animation loop.
  let inkTransform = '';
  function alignInk(rig: PhotoCardRig) {
    const m = rig.card.matrix.elements;
    const y = -rig.height / 2 + .02325 * printScale;
    const xPx = currentCenterX + (m[12] + m[4] * y) * currentViewRadius;
    const yPx = currentCenterY - (m[13] + m[5] * y) * currentViewRadius;
    const scale = currentPrint!.photoW / currentViewRadius / rig.width;
    const transform = `matrix(${m[0]/scale},${-m[1]/scale},${-m[4]/scale},${m[5]/scale},${xPx.toFixed(2)},${yPx.toFixed(2)})`;
    if (transform !== inkTransform) {
      inkTransform = transform;
      section.style.setProperty('--lg-ink-transform', transform);
    }
  }

  function restoreRigToGlobe(rig: PhotoCardRig) {
    if (rig.card.parent !== world) world.add(rig.card);
    if (rig.pinGroup.parent !== rig.card) rig.card.add(rig.pinGroup);
    rig.card.position.copy(rig.restPos);
    rig.card.quaternion.copy(rig.restQuat);
    rig.card.scale.set(1, 1, 1);
    rig.pinGroup.visible = true;
    rig.pinGroup.position.copy(rig.pinLocalPos);
    rig.pinGroup.quaternion.identity();
    rig.pinGroup.scale.set(1, 1, 1);
    applyCardFlatten(rig, 0);
    rig.card.updateMatrix();
    rig.pinGroup.updateMatrix();
    rig.card.matrixAutoUpdate = false;
    rig.pinGroup.matrixAutoUpdate = false;
    rig.phase = 'resting';
  }

  function startCardOpen(rig: PhotoCardRig, now: number) {
    world.updateMatrix();
    const worldRestPos = rig.restPos.clone().applyMatrix4(world.matrix);
    const worldRestQuat = world.quaternion.clone().multiply(rig.restQuat);
    const worldPinPos = rig.pinLocalPos.clone().applyQuaternion(rig.restQuat).add(rig.restPos).applyMatrix4(world.matrix);
    if (rig.card.parent !== scene) scene.add(rig.card);
    if (rig.pinGroup.parent !== scene) scene.add(rig.pinGroup);
    rig.card.matrixAutoUpdate = true;
    rig.pinGroup.matrixAutoUpdate = true;
    rig.card.position.copy(worldRestPos);
    rig.card.quaternion.copy(worldRestQuat);
    rig.card.scale.set(1, 1, 1);
    rig.pinGroup.visible = true;
    rig.pinGroup.position.copy(worldPinPos);
    rig.pinGroup.quaternion.copy(worldRestQuat);
    rig.pinGroup.scale.set(1, 1, 1);
    rig.pinStartWorldPos.copy(worldPinPos);
    rig.pinStartWorldQuat.copy(worldRestQuat);
    // Slight side bias away from globe center so the pin arcs cleanly off the top.
    const sideSign = worldPinPos.x >= 0 ? 1 : -1;
    rig.pinOutDir.set(sideSign * 0.28, 1.0, 0.32).normalize();
    rig.phase = 'opening';
    rig.phaseStart = now;
  }

  function startCardClose(rig: PhotoCardRig, now: number) {
    if (rig.phase === 'resting' || rig.phase === 'closing') return;
    rig.closeStartPos.copy(rig.card.position);
    rig.closeStartQuat.copy(rig.card.quaternion);
    rig.closeStartScale = rig.card.scale.x;
    rig.closeStartFlatten = rig.lastFlatten;
    rig.phase = 'closing';
    rig.phaseStart = now;
  }

  function updatePhotoRigs(now: number, dt: number) {
    tiltChanged = tiltMoving;
    if (tiltMoving) {
      tilt.lerp(tiltGoal, reduced.matches ? 1 : cardTiltStep(dt || 1/60));
      tiltMoving = tilt.distanceToSquared(tiltGoal) > 1e-6;
      if (!tiltMoving) tilt.copy(tiltGoal);
    }
    let anyAnimating = false;
    let activePhase = 'resting';
    for (const rig of photoRigs.values()) {
      if (rig.phase === 'resting') continue;
      const worldRestPos = tmpCardPos.copy(rig.restPos).applyMatrix4(world.matrix);
      const worldRestQuat = tmpCardQuat.copy(world.quaternion).multiply(rig.restQuat);
      tmpPinRestPos.copy(rig.pinLocalPos).applyQuaternion(rig.restQuat).add(rig.restPos).applyMatrix4(world.matrix);
      tmpPinNormal.set(0, 0, 1).applyQuaternion(worldRestQuat).normalize();
      if (rig.phase === 'opening') {
        const targetScale = computeExpandedPhoto(rig, now);
        const elapsed = now - rig.phaseStart;
        if (reduced.matches) {
          rig.pinGroup.visible = false;
          rig.card.position.copy(expandedPosition);
          rig.card.quaternion.copy(tmpIdentityQuat);
          rig.card.scale.setScalar(targetScale);
          applyCardFlatten(rig, 1);
          rig.phase = 'open';
          activePhase = 'open';
          rig.card.updateMatrix();
          alignInk(rig);
          captionId = rig.id;
          onExpanded(rig.id);
          continue;
        }
        // Phase 1: pin pulls out along surface normal then launches offscreen.
        const pinT = THREE.MathUtils.clamp(elapsed / PIN_OUT_MS, 0, 1);
        if (pinT < 1) {
          rig.pinGroup.visible = true;
          const pull = Math.min(1, pinT / 0.26);
          const launch = Math.max(0, (pinT - 0.22) / 0.78);
          const launchEase = launch * launch * (1.2 + 0.8 * launch);
          const offTop = camera.top + 0.75;
          const rise = Math.max(1.8, offTop - tmpPinRestPos.y + 0.45);
          tmpPinPos.copy(tmpPinRestPos)
            .addScaledVector(tmpPinNormal, 0.14 * smoother(pull))
            .addScaledVector(rig.pinOutDir, rise * launchEase);
          rig.pinGroup.position.copy(tmpPinPos);
          tmpPinSpin.setFromAxisAngle(tmpAxisX, -launchEase * 2.4).multiply(
            new THREE.Quaternion().setFromAxisAngle(tmpAxisZ, launchEase * 1.9),
          );
          rig.pinGroup.quaternion.copy(worldRestQuat).multiply(tmpPinSpin);
          rig.pinGroup.updateMatrix();
        } else {
          rig.pinGroup.visible = false;
        }

        // Phase 2: photo detaches, uncurls flat, and expands straight to the user's view.
        const liftT = THREE.MathUtils.clamp((elapsed - PHOTO_EXPAND_DELAY_MS) / PHOTO_EXPAND_MS, 0, 1);
        const liftEase = 1 - Math.pow(1 - liftT, 3.6);
        const arcZ = Math.sin(liftT * Math.PI) * 0.42;
        rig.card.position.lerpVectors(worldRestPos, expandedPosition, liftEase);
        rig.card.position.z += arcZ;
        rig.card.quaternion.slerpQuaternions(worldRestQuat, tmpIdentityQuat, liftEase);
        rig.card.scale.setScalar(THREE.MathUtils.lerp(1, targetScale, liftEase));
        applyCardFlatten(rig, smoother(liftT));
        rig.card.updateMatrix();

        if (pinT >= 1 && liftT >= 1) {
          rig.phase = 'open';
          activePhase = 'open';
        } else {
          anyAnimating = true;
          activePhase = 'opening';
        }
      } else if (rig.phase === 'open') {
        const targetScale = computeExpandedPhoto(rig, now);
        rig.pinGroup.visible = false;
        rig.card.position.copy(expandedPosition);
        const strength = tilt.length();
        if (strength) {
          tiltAxis.set(-tilt.y, -tilt.x, 0).normalize();
          rig.card.quaternion.setFromAxisAngle(tiltAxis, THREE.MathUtils.degToRad(strength * MAX_CARD_TILT));
          rig.card.position.x += tilt.x * 4 / currentViewRadius;
          rig.card.position.y -= tilt.y * 4 / currentViewRadius;
        } else rig.card.quaternion.identity();
        rig.card.scale.setScalar(targetScale);
        applyCardFlatten(rig, 1);
        rig.card.updateMatrix();
        activePhase = 'open';
      } else if (rig.phase === 'closing') {
        const elapsed = now - rig.phaseStart;
        if (reduced.matches) {
          restoreRigToGlobe(rig);
          continue;
        }
        // Reverse Phase 1: photo floats back to its position on the globe and re-curls.
        const retT = THREE.MathUtils.clamp(elapsed / PHOTO_RETURN_MS, 0, 1);
        const retEase = smoother(retT);
        const arcZ = Math.sin(retT * Math.PI) * 0.34;
        rig.card.position.lerpVectors(rig.closeStartPos, worldRestPos, retEase);
        rig.card.position.z += arcZ;
        rig.card.quaternion.slerpQuaternions(rig.closeStartQuat, worldRestQuat, retEase);
        rig.card.scale.setScalar(THREE.MathUtils.lerp(rig.closeStartScale, 1, retEase));
        applyCardFlatten(rig, rig.closeStartFlatten * (1 - retEase));
        rig.card.updateMatrix();

        if (captionId === rig.id && elapsed < 260) alignInk(rig);

        // Reverse Phase 2: pin flies back in with a soft, slower landing and pins the photo on.
        const pinT = THREE.MathUtils.clamp((elapsed - PIN_IN_DELAY_MS) / PIN_IN_MS, 0, 1);
        if (pinT > 0) {
          rig.pinGroup.visible = true;
          // Soft ease-out quartic deceleration so the pin lands gently and slowly.
          const landEase = 1 - Math.pow(1 - pinT, 4);
          const offTop = camera.top + 0.65;
          tmpPinOff.copy(tmpPinRestPos).addScaledVector(rig.pinOutDir, Math.max(1.6, offTop - tmpPinRestPos.y + 0.35));
          // Hover point directly above the pin-hole along the surface normal so final seating is straight in.
          tmpPinControl.copy(tmpPinRestPos).addScaledVector(tmpPinNormal, 0.22).addScaledVector(tmpUp, 0.14);
          const inv = 1 - landEase;
          tmpPinPos.set(
            inv * inv * tmpPinOff.x + 2 * inv * landEase * tmpPinControl.x + landEase * landEase * tmpPinRestPos.x,
            inv * inv * tmpPinOff.y + 2 * inv * landEase * tmpPinControl.y + landEase * landEase * tmpPinRestPos.y,
            inv * inv * tmpPinOff.z + 2 * inv * landEase * tmpPinControl.z + landEase * landEase * tmpPinRestPos.z,
          );
          rig.pinGroup.position.copy(tmpPinPos);
          // Unwind in-flight tilt smoothly before final touchdown.
          const tiltLeft = Math.pow(1 - Math.min(1, pinT / 0.78), 2.2);
          tmpPinSpin.setFromAxisAngle(tmpAxisX, -tiltLeft * 1.1).multiply(
            new THREE.Quaternion().setFromAxisAngle(tmpAxisZ, tiltLeft * 0.8),
          );
          rig.pinGroup.quaternion.copy(worldRestQuat).multiply(tmpPinSpin);
          rig.pinGroup.updateMatrix();
        } else {
          rig.pinGroup.visible = false;
        }

        if (retT >= 1 && pinT >= 1) {
          restoreRigToGlobe(rig);
        } else {
          anyAnimating = true;
          if (activePhase === 'resting') activePhase = 'closing';
        }
      }
      if (rig.phase === 'open') {
        if (tiltChanged || printChanged || captionId !== rig.id) alignInk(rig);
        printChanged = false;
        if (captionId !== rig.id) {
          captionId = rig.id;
          onExpanded(rig.id);
        }
      }
    }
    data('photoPhase', activePhase);
    return anyAnimating || (inspection && currentPrint !== targetPrint);
  }
  const IDLE_BUBBLE_MS = 15000;
  let hasVisitedSection = false, idleBubbleTimer = 0;
  function clearIdleBubbleTimer() { clearTimeout(idleBubbleTimer); idleBubbleTimer = 0; }
  function showSpeechBubble() {
    clearIdleBubbleTimer();
    speechBubble.show(reduced.matches);
    wake();
  }
  function scheduleIdleBubble() {
    clearIdleBubbleTimer();
    if (disposed || !visible || document.hidden || inspection || speechBubble.isActive()) return;
    idleBubbleTimer = window.setTimeout(() => {
      idleBubbleTimer = 0;
      if (!disposed && visible && !document.hidden && !inspection) showSpeechBubble();
    }, IDLE_BUBBLE_MS);
  }
  function dismissSpeechBubble(instant = false) {
    if (speechBubble.isActive()) {
      speechBubble.hide(instant || reduced.matches);
      wake();
    }
    scheduleIdleBubble();
  }
  // Dismiss only on click/tap/key (or when scrolled out of view via IntersectionObserver).
  // Moving the mouse does not dismiss or reset the speech bubble.
  const onScreenInteract = () => { if (visible) dismissSpeechBubble(); };
  window.addEventListener('pointerdown', onScreenInteract, { passive: true });
  window.addEventListener('touchstart', onScreenInteract, { passive: true });
  window.addEventListener('keydown', onScreenInteract);
  function draw(now: number) {
    frame = 0;
    if (disposed || contextFailed || !visible || document.hidden) { last = 0; return; }
    // IntersectionObserver owns visibility; avoid a layout read on every frame.
    // The slow autonomous flight needs 30fps; retain full-rate direct input,
    // selection travel, photo/pin choreography, bubble pop animation and framing rather than redrawing dense terrain at idle 60fps.
    const hasActiveRig = tiltMoving || [...photoRigs.values()].some(rig => rig.phase === 'opening' || rig.phase === 'closing');
    if (last && now - last < 1000 / 30 && !down && !target && !hasActiveRig && !speechBubble.isAnimating() && Math.abs(framing - (inspection ? 1 : 0)) < .0001) {
      frame = requestAnimationFrame(draw); return;
    }
    drawing = true;
    const flightDt = (now - (last || now)) / 1000;
    const dt = Math.min(flightDt, .05); last = now;
    updateFlight(flightDt);
    // Sub-second sun motion is far below a pixel. Avoid invalidating an otherwise
    // unchanged scene/shadow map just to advance the flight's ground-stop clock.
    const second = Math.floor(Date.now() / 1000);
    lightingChanged = second !== lightingSecond;
    if (lightingChanged) {
      lightingSecond = second;
      const sunlight = leadershipSun(new Date(second * 1000));
      sun.position.set(sunlight.x * 5, sunlight.y * 5, 4);
      material.envMapRotation.z = Math.atan2(-4.5, 1.8) - sunlight.angle;
      host.dataset.sunDirection = `${sunlight.x.toFixed(5)},${sunlight.y.toFixed(5)}`;
    }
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
    const viewPitch = THREE.MathUtils.clamp(pitch - (viewportWidth < 600 ? framing * .55 : 0), -poleLimit, poleLimit);
    const viewYaw = yaw + sampledLayout(now).overviewYaw * (1 - framing);
    world.rotation.set(viewPitch, viewYaw, 0, 'XYZ');
    world.updateMatrix(); aircraft.updateMatrix();
    aircraftMatrixWorld.multiplyMatrices(world.matrix, aircraft.matrix);
    planeWorldNormal.copy(flightNormal).transformDirection(world.matrix).normalize();
    const rigsAnimating = updatePhotoRigs(now, dt);
    speechBubble.update(now, dt, aircraftMatrixWorld, planeWorldNormal, currentViewRadius, aircraft.scale.x, camera.left, camera.right, reduced.matches);
    const bubbleVisible = speechBubble.isVisible();
    data('speechBubble', bubbleVisible ? (speechBubble.isAnimating() ? 'animating' : 'visible') : 'hidden');
    data('speechBubbleSide', speechBubble.getSide() < 0 ? 'left' : 'right');
    data('rotation', `${yaw.toFixed(4)},${pitch.toFixed(4)}`);
    data('viewRotation', `${viewYaw.toFixed(4)},${viewPitch.toFixed(4)}`);
    data('framing', framing.toFixed(3));
    const bubbleChanged = bubbleVisible !== renderedBubbleVisible || (bubbleVisible && !renderedBubble.equals(speechBubble.group.matrix));
    const objectsChanged = !renderedWorld.equals(world.matrix) || !renderedAircraft.equals(aircraft.matrix) || bubbleChanged || rigsAnimating;
    if (tiltChanged || renderDirty || lightingChanged || objectsChanged || !renderedProjection.equals(camera.projectionMatrix)) {
      renderer.shadowMap.needsUpdate = renderDirty || lightingChanged || objectsChanged;
      renderer.render(scene, camera);
      renderedWorld.copy(world.matrix); renderedAircraft.copy(aircraft.matrix);
      renderedBubbleVisible = bubbleVisible;
      if (bubbleVisible) renderedBubble.copy(speechBubble.group.matrix);
      renderedProjection.copy(camera.projectionMatrix); renderDirty = false;
    }
    drawing = false;
    if ((!reduced.matches && (active || pending || (!lockedContinent && !inspectionContinent) || waitRemaining > 0 || now - layoutStart < 720)) || tiltMoving || rigsAnimating || speechBubble.isAnimating() || target !== null || Math.abs(framing - nextFraming) > .0001 || (!down && !reduced.matches && (Math.abs(vx) + Math.abs(vy) > .002 || Math.abs(pitch) > poleRest + .0001))) frame = requestAnimationFrame(draw);
    else last = 0;
  }
  function wake() { renderDirty = true; if (!drawing && !frame && !disposed && !contextFailed && visible && !document.hidden) frame = requestAnimationFrame(draw); }
  // A parked/quiet scene needs only one lighting refresh per minute. Active
  // frames sample wall time directly; hidden time never becomes flight time.
  const sunlightTimer = window.setInterval(wake, 60000);
  function aim(nextYaw: number, nextPitch: number) { target = { yaw: nextYaw, pitch: THREE.MathUtils.clamp(nextPitch, -poleRest, poleRest), fromYaw: yaw, fromPitch: pitch, start: performance.now() }; vx = vy = 0; wake(); }
  function frameInspection(active: boolean) {
    inspection = active; framingFrom = framing; framingStart = performance.now(); host.dataset.state = active ? 'active' : 'inactive';
    if (active) { clearIdleBubbleTimer(); speechBubble.hide(reduced.matches); }
    else scheduleIdleBubble();
    wake();
  }
  function aimPhoto(id: string, active: boolean) {
    const rig = photoRigs.get(id); if (!rig) return;
    // Center the selected print in the visible left hemisphere, clear of the cut edge.
    const frameX = active ? layout.activeX : layout.restingX;
    const radius = active ? layout.activeRadius : layout.radius;
    const safeAngle = Math.asin(THREE.MathUtils.clamp((host.clientWidth - radius * .25 - 24 - frameX) / (radius * 1.053), -.90, .90));
    const angle = active ? Math.min(-.55, safeAngle) : -.12;
    const visibleAngle = Math.min(angle, safeAngle);
    aim(-rig.lon + visibleAngle - (active ? 0 : layout.overviewYaw), Math.atan2(Math.sin(rig.lat), Math.cos(rig.lat) * Math.cos(visibleAngle)));
  }
  function planLayout() {
    const w = host.clientWidth, h = host.clientHeight;
    const compact = w < 600;
    section.toggleAttribute('data-compact-trail', compact);
    const visibleHeight = Math.min(h, innerHeight);
    const headerBottom = section.querySelector('.lg-heading')!.getBoundingClientRect().bottom - section.getBoundingClientRect().top + 20;
    measuredHeaderBottom = headerBottom;
    targetPrint = undefined;
    const base = compact ? Math.min(visibleHeight * .35, w * .72) : Math.min(visibleHeight * .445, w * .325);
    let radius = Math.min(base * 1.2 * 1.1, visibleHeight / 2.16);
    const labels = [...trail.querySelectorAll<HTMLElement>('.lg-station-label')];
    const labelRight = Math.max(...labels.map(label => label.getBoundingClientRect().right));
    // Reserve the selected scale even while the label is still growing from the left.
    const hostLeft = host.getBoundingClientRect().left;
    measuredTrailRight = Math.max(compact ? 0 : trail.clientWidth, ...labels.map(label =>
      label.getBoundingClientRect().left - hostLeft + label.offsetWidth * 1.1));
    // Reserve labels (including their selected scale), then cap visible width
    // at 70% when width allows. Land, paper and pins share the clearance.
    const reservedLeft = Math.max(w * (compact ? .40 : .30), labelRight + 24);
    const sectionRect = section.getBoundingClientRect();
    const tagline = section.querySelector('.lg-tagline')!.getBoundingClientRect();
    const reveal = section.querySelector<HTMLElement>('.lg-tagline-reveal')!;
    // Offset metrics ignore the words' reveal transforms, keeping the globe
    // still while the lettering pops out from behind its wall.
    const wordRight = reveal.getBoundingClientRect().left - sectionRect.left + Math.max(
      ...[...reveal.querySelectorAll<HTMLElement>('.lg-tagline-word')].map(word => word.offsetLeft + word.offsetWidth),
    );
    const centerX = (r: number) => {
      const original = Math.max(reservedLeft + r * 1.12, compact ? w - r * .30 : w - r * (w >= 1200 ? 1.045 : .92));
      if (w < 1200) return original;
      const close = Math.max(reservedLeft + r * 1.12, wordRight + 44 + r * 1.02);
      // Height eventually limits the type and globe. On panoramic windows,
      // distribute the remaining room evenly around the globe instead.
      const balance = THREE.MathUtils.smoothstep(w / visibleHeight, 2.1, 2.8);
      const balanced = Math.max(close, (wordRight + w) / 2);
      return THREE.MathUtils.lerp(Math.min(original, close), balanced, balance);
    };
    const originalY = compact ? Math.min(visibleHeight * .59, visibleHeight - radius * 1.1) : visibleHeight * .50;
    // Test the actual upper-left silhouette against the tagline. Keep the
    // original size/position whenever the two already have room beside each other.
    const clearY = (r: number) => {
      const dx = Math.max(0, centerX(r) - (tagline.right - sectionRect.left + 8));
      const silhouette = r * 1.02;
      return dx >= silhouette ? originalY : Math.max(originalY, tagline.bottom - sectionRect.top + 8 + Math.sqrt(silhouette ** 2 - dx ** 2));
    };
    let restingY = clearY(radius);
    if (restingY > originalY && restingY + radius * 1.08 > visibleHeight - 28) {
      let low = 1, high = radius;
      for (let i = 0; i < 24; i++) {
        const candidate = (low + high) / 2;
        if (clearY(candidate) + candidate * 1.08 <= visibleHeight - 28) low = candidate;
        else high = candidate;
      }
      radius = low; restingY = clearY(radius);
    }
    const minimumX = reservedLeft + radius * 1.12;
    const restingX = centerX(radius);
    const signLeft = compact ? Math.min(w - 132, Math.max(labelRight + 12, w * .53)) : Math.max(labelRight + 28, trail.clientWidth + 24);
    const signWidth = compact ? Math.max(118, w - signLeft - 14) : Math.min(360, Math.max(240, w * .25));
    // 30% of the diameter is hidden at wide sizes. Narrow layouts reserve
    // actual story width before choosing how much farther right to frame it.
    // Keep the path, paper and globe on one axis. Reserve a separate row for the note.
    const rowHeight = Math.max(110, visibleHeight - headerBottom - 165);
    const activeRadius = compact ? Math.min(w * .32, rowHeight / 2.16) : radius;
    const activeX = compact ? w + activeRadius * .43 : Math.max(minimumX, w - radius * .40, signLeft + signWidth + 24 + radius * 1.06);
    const activeY = compact ? headerBottom + rowHeight / 2 : restingY;
    if (compact) {
      section.style.setProperty('--lg-row-center', activeY + 'px');
      section.style.setProperty('--lg-row-height', Math.min(rowHeight, Math.max(180, activeRadius * 2)) + 'px');
    }
    const needsReaim = Math.abs(layout.radius - radius) > .5 || Math.abs(layout.activeX - activeX) > .5;
    // Present a useful continent face inside a narrow exposed slice, without
    // changing the visitor's logical longitude or the plane destination.
    const overviewYaw = Math.min(0, Math.asin(THREE.MathUtils.clamp((w - radius * .12 - restingX) / (radius * 1.065), -.87, .87)));
    const nextLayout = { radius, activeRadius, restingX, restingY, activeX, activeY, overviewYaw };
    if (Object.entries(nextLayout).some(([key, value]) => value !== layout[key as keyof typeof layout])) {
      layoutFrom = layoutReady ? sampledLayout() : nextLayout;
      layoutStart = performance.now(); layoutReady = true; layout = nextLayout;
    }
    if (needsReaim && inspection && inspectedPhoto) aimPhoto(inspectedPhoto, true);
    host.dataset.hiddenFraction = ((activeX + activeRadius - w) / (2 * activeRadius)).toFixed(3);
    updateFraming(); wake();
  }
  function updateFraming() {
    const w = viewportWidth, h = viewportHeight;
    const currentLayout = sampledLayout();
    const { radius, restingX, restingY, activeX, activeY } = currentLayout;
    const centerX = THREE.MathUtils.lerp(restingX, activeX, framing);
    const viewRadius = THREE.MathUtils.lerp(radius, currentLayout.activeRadius, framing);
    currentViewRadius = viewRadius;
    const centerY = THREE.MathUtils.lerp(restingY, activeY, framing);
    currentCenterX = centerX;
    currentCenterY = centerY;
    camera.left = -centerX / viewRadius; camera.right = (w - centerX) / viewRadius;
    camera.top = centerY / viewRadius; camera.bottom = (centerY - h) / viewRadius;
    camera.updateProjectionMatrix();
    data('globeBounds', `${centerX.toFixed(1)},${centerY.toFixed(1)},${viewRadius.toFixed(1)}`);
  }
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    viewportWidth = w; viewportHeight = h;
    renderer.setSize(w, h);
    planLayout();
  }); resize.observe(host);
  const trailResize = new ResizeObserver(planLayout); trailResize.observe(trail);
  trail.querySelectorAll('.lg-station-label').forEach(label => trailResize.observe(label));
  // Fluid headings keep changing after the viewport event; reserve their
  // measured clearance throughout that transition, including at trail caps.
  trailResize.observe(section.querySelector('.lg-heading')!);
  document.fonts.ready.then(() => { if (!disposed) { speechBubble.refreshText(); planLayout(); } });
  const observer = new IntersectionObserver(([entry]) => {
    const wasVisible = visible;
    visible = entry.isIntersecting;
    last = 0;
    if (!visible) {
      vx = vy = 0; down = null;
      clearIdleBubbleTimer();
      if (speechBubble.isVisible()) speechBubble.hide(true);
    } else if (!wasVisible) {
      if (!hasVisitedSection) {
        hasVisitedSection = true;
        if (!inspection && !document.hidden) showSpeechBubble();
      } else {
        scheduleIdleBubble();
      }
    }
    wake();
  }); observer.observe(host);
  const visibility = () => {
    vx = vy = 0; down = null; last = 0;
    if (document.hidden) clearIdleBubbleTimer();
    else if (visible && !speechBubble.isActive()) scheduleIdleBubble();
    wake();
  };
  document.addEventListener('visibilitychange', visibility); window.addEventListener('blur', visibility);
  const contextLost = (event: Event) => { event.preventDefault(); contextFailed = true; cancelAnimationFrame(frame); frame = 0; disconnectJourney(); onFailure(); };
  const motionChanged = () => {
    if (reduced.matches) {
      tiltGoal.set(0, 0);
      tiltMoving = true;
    }
    vx = vy = 0; last = 0; if (reduced.matches && (active || pending)) { active = true; pending = false; elapsed = flightDuration(baseDuration); } wake(); }; reduced.addEventListener('change', motionChanged);
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  const raycaster = new THREE.Raycaster();
  function releaseFlightLock(turn: number) {
    if (!lockedContinent) return;
    unlockTurn += Math.abs(turn);
    if (unlockTurn >= .035) { lockedContinent = null; unlockTurn = 0; }
  }
  return {
    rotate(id: string) { const c = journeyContinents.find(c => c.id === id); if (c) aim(-c.lon, c.lat); },
    tilt(x?: number, y?: number) {
      if (!currentPrint || !inspectedPhoto || reduced.matches) return;
      if (x === undefined || y === undefined) tiltGoal.set(0, 0);
      else {
        const point = cardTiltTarget(x, y, currentPrint.photoW, currentPrint.photoH);
        tiltGoal.set(point.x, point.y);
      }
      tiltMoving = true;
      if (!frame) wake();
    },
    inspect(id: string | null) {
      tilt.set(0, 0);
      tiltGoal.set(0, 0);
      tiltMoving = false;
      const now = performance.now();
      const prevId = inspectedPhoto;
      inspectedPhoto = id;
      if (id) {
        captionId = null;
        currentPrint = targetPrint = undefined;
      }
      if (prevId && prevId !== id) {
        const prevRig = photoRigs.get(prevId);
        if (prevRig) startCardClose(prevRig, now);
      }
      if (id) {
        const rig = photoRigs.get(id);
        if (rig) {
          inspectionContinent = rig.continentId;
          planFlight(rig.continentId, false, true);
          startCardOpen(rig, now);
        }
        frameInspection(true);
        aimPhoto(id, true);
      } else {
        inspectionContinent = null;
        for (const rig of photoRigs.values()) {
          if (rig.phase === 'opening' || rig.phase === 'open') startCardClose(rig, now);
        }
        frameInspection(false);
      }
    },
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
      disposed = true; clearIdleBubbleTimer(); disconnectJourney(); cancelAnimationFrame(frame); clearInterval(sunlightTimer); resize.disconnect(); trailResize.disconnect(); observer.disconnect();
      section.removeAttribute('data-compact-trail');
      section.style.removeProperty('--lg-row-center');
      section.style.removeProperty('--lg-row-height');
      for (const name of ['--lg-note-x', '--lg-note-y', '--lg-note-width', '--lg-note-height', '--lg-note-shift', '--lg-print-x', '--lg-print-y', '--lg-print-width', '--lg-print-height', '--lg-ink-width', '--lg-ink-height', '--lg-ink-transform']) section.style.removeProperty(name);
      window.removeEventListener('pointerdown', onScreenInteract); window.removeEventListener('touchstart', onScreenInteract);
      window.removeEventListener('keydown', onScreenInteract);
      document.removeEventListener('visibilitychange', visibility); window.removeEventListener('blur', visibility);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      scene.remove(speechBubble.group); speechBubble.dispose();
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach(material => material.dispose()); } });
      reduced.removeEventListener('change', motionChanged);
      moss.dispose(); surface.dispose(); textures.forEach(texture => texture.dispose()); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
