import * as THREE from 'three';

export type BubbleSide = -1 | 1;

export interface PlaneSpeechBubble {
  group: THREE.Group;
  show: (instant?: boolean) => void;
  hide: (instant?: boolean) => void;
  /** True while the bubble is shown, popping in, or switching sides (false as soon as hide() is called). */
  isActive: () => boolean;
  isVisible: () => boolean;
  isAnimating: () => boolean;
  getSide: () => BubbleSide;
  /** Advance pop-up/pop-down/side-switch spring, track cockpit, dodge overlaps, and flip sides if globe-blocked. */
  update: (
    now: number,
    dt: number,
    aircraftMatrixWorld: THREE.Matrix4,
    planeWorldNormal: THREE.Vector3,
    viewRadius: number,
    aircraftScale: number,
    cameraLeft: number,
    cameraRight: number,
    reducedMotion: boolean,
  ) => boolean;
  refreshText: () => void;
  dispose: () => void;
}

const POP_IN_MS = 420;
const POP_OUT_MS = 240;
const SWITCH_COOLDOWN_MS = 450;
// Baseline aircraft scale in leadershipGlobeScene.ts (0.058 * 1.5 * 1.6)
const BASE_AIRCRAFT_SCALE = 0.058 * 1.5 * 1.6;
// Effective globe + terrain/print occlusion radius for side-blocking checks.
const GLOBE_OCCLUDE_R = 1.055;

// Exact cockpit and silhouette sample points in leadershipPlane.ts local space.
const LOCAL_COCKPIT = new THREE.Vector3(0, 0.39, 0.267);
const LOCAL_PLANE_SAMPLES = [
  new THREE.Vector3(0, 0.80, 0.10),     // nose
  new THREE.Vector3(0, -0.79, 0.14),    // tail
  new THREE.Vector3(0, -0.59, 0.34),    // tail fin top
  new THREE.Vector3(-0.90, -0.18, 0.05),// left wingtip
  new THREE.Vector3(0.90, -0.18, 0.05), // right wingtip
  new THREE.Vector3(-0.48, 0.06, 0.06), // left mid-wing
  new THREE.Vector3(0.48, 0.06, 0.06),  // right mid-wing
  new THREE.Vector3(-0.34, -0.62, 0.05),// left stabilizer
  new THREE.Vector3(0.34, -0.62, 0.05), // right stabilizer
  new THREE.Vector3(0, 0.05, 0.18),     // fuselage center
];

const BUBBLE_CENTER_X = 0.165;
const BUBBLE_CENTER_Y = 0.118;
const BUBBLE_RX = 0.215;
const BUBBLE_RY = 0.112;

function samplePopIn(t: number, side: BubbleSide) {
  if (t >= 1) return { sx: 1, sy: 1, sz: 1, rotZ: 0 };
  if (t <= 0) return { sx: 0.001, sy: 0.001, sz: 0.001, rotZ: side * 0.18 };
  const decay = Math.exp(-6.2 * t);
  const base = 1 - decay * Math.cos(t * Math.PI * 2.55);
  const squash = decay * Math.sin(t * Math.PI * 3.1) * 0.14;
  return {
    sx: Math.max(0.001, base + squash),
    sy: Math.max(0.001, base - squash * 0.85),
    sz: Math.max(0.001, base),
    rotZ: side * 0.16 * decay * Math.cos(t * Math.PI * 2.1),
  };
}

function samplePopOut(t: number, side: BubbleSide) {
  if (t >= 1) return { sx: 0.001, sy: 0.001, sz: 0.001, rotZ: side * 0.2 };
  if (t <= 0) return { sx: 1, sy: 1, sz: 1, rotZ: 0 };
  if (t < 0.24) {
    const p = Math.sin((t / 0.24) * Math.PI * 0.5);
    return { sx: 1 + 0.09 * p, sy: 1 - 0.06 * p, sz: 1 + 0.05 * p, rotZ: -side * 0.04 * p };
  }
  const u = (t - 0.24) / 0.76;
  const shrink = 1 - u * u * (2.4 - 1.4 * u);
  const s = Math.max(0.001, shrink * 1.04);
  return { sx: s * (1 + 0.08 * (1 - u)), sy: s * (1 - 0.06 * (1 - u)), sz: s, rotZ: side * 0.2 * u * u };
}

/**
 * Smooth comic-style oval speech bubble with fully rounded elliptical edges
 * and a crisp, curved swooping pointer tail terminating at a sharp point at (0, 0).
 * side = -1 places the oval to the left (tail bottom-right);
 * side = +1 places the oval to the right (tail bottom-left).
 */
function createBubbleShape(side: BubbleSide) {
  const shape = new THREE.Shape();
  const centerX = side * BUBBLE_CENTER_X;
  const centerY = BUBBLE_CENTER_Y;
  const rx = BUBBLE_RX;
  const ry = BUBBLE_RY;
  const steps = 64;

  if (side === -1) {
    const thetaStart = -0.78;
    const thetaEnd = -1.12;
    const sweep = Math.PI * 2 + thetaEnd - thetaStart;
    for (let i = 0; i <= steps; i++) {
      const a = thetaStart + (sweep * i) / steps;
      const x = centerX + rx * Math.cos(a);
      const y = centerY + ry * Math.sin(a);
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.lineTo(0.0, 0.0);
    const startX = centerX + rx * Math.cos(thetaStart);
    const startY = centerY + ry * Math.sin(thetaStart);
    shape.lineTo(startX, startY);
  } else {
    // Exact horizontal mirror with counter-clockwise winding so extruded normals face outward.
    const aStart = -Math.PI + 1.12;
    const aEnd = -Math.PI + 0.78;
    const sweep = Math.PI * 2 + aEnd - aStart;
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (sweep * i) / steps;
      const x = centerX + rx * Math.cos(a);
      const y = centerY + ry * Math.sin(a);
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.lineTo(0.0, 0.0);
    const startX = centerX + rx * Math.cos(aStart);
    const startY = centerY + ry * Math.sin(aStart);
    shape.lineTo(startX, startY);
  }

  shape.closePath();
  return shape;
}

function drawBubbleText(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '400 84px "DM Sans", system-ui, -apple-system, sans-serif';

  const lines = ['Drag to rotate,', 'click to inspect!'];
  const lineHeight = 96;
  const startY = height / 2 - (lineHeight * (lines.length - 1)) / 2;

  ctx.fillStyle = '#1b221d';
  lines.forEach((line, i) => ctx.fillText(line, width / 2, startY + i * lineHeight));
}

function isPointBlockedByGlobe(x: number, y: number, z: number) {
  const r2 = x * x + y * y;
  if (r2 >= GLOBE_OCCLUDE_R * GLOBE_OCCLUDE_R) return false;
  const frontZ = Math.sqrt(GLOBE_OCCLUDE_R * GLOBE_OCCLUDE_R - r2);
  return z < frontZ - 0.025;
}

export function createPlaneSpeechBubble(): PlaneSpeechBubble {
  const group = new THREE.Group();
  group.visible = false;

  const depth = 0.022;
  const bevelThickness = 0.018;
  const bevelSize = 0.007;
  const extrudeOptions: THREE.ExtrudeGeometryOptions = {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 8,
    curveSegments: 24,
    steps: 1,
  };

  const leftGeometry = new THREE.ExtrudeGeometry(createBubbleShape(-1), extrudeOptions);
  leftGeometry.translate(0, 0, -depth / 2);
  leftGeometry.computeVertexNormals();

  const rightGeometry = new THREE.ExtrudeGeometry(createBubbleShape(1), extrudeOptions);
  rightGeometry.translate(0, 0, -depth / 2);
  rightGeometry.computeVertexNormals();

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    emissive: new THREE.Color('#eef2f6'),
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.16,
    sheen: 0.25,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color('#ffffff'),
  });

  const bodyMesh = new THREE.Mesh(leftGeometry, bodyMaterial);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = false;
  group.add(bodyMesh);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 768;
  labelCanvas.height = 384;
  drawBubbleText(labelCanvas);

  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = 8;

  const labelGeometry = new THREE.PlaneGeometry(BUBBLE_RX * 1.78, BUBBLE_RY * 1.72);
  const labelMaterial = new THREE.MeshBasicMaterial({
    map: labelTexture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const labelMesh = new THREE.Mesh(labelGeometry, labelMaterial);
  labelMesh.position.set(-BUBBLE_CENTER_X, BUBBLE_CENTER_Y, depth / 2 + bevelThickness + 0.003);
  group.add(labelMesh);

  const baseHalfW = BUBBLE_RX + bevelSize;
  const baseHalfH = BUBBLE_RY + bevelSize;

  let side: BubbleSide = -1;
  let pendingSide: BubbleSide | null = null;
  let needsSpawnSideChoice = false;
  let lastSwitchDone = -Infinity;

  let targetVisible = false;
  let state: 'hidden' | 'entering' | 'shown' | 'exiting' = 'hidden';
  let animStart = 0;
  let dodgeX = 0;
  let dodgeY = 0;
  let dodging = false;

  const cockpitWorld = new THREE.Vector3();
  const sampleWorld = new THREE.Vector3();
  const anchor = new THREE.Vector3();

  function applySide(nextSide: BubbleSide) {
    side = nextSide;
    bodyMesh.geometry = side === -1 ? leftGeometry : rightGeometry;
    labelMesh.position.x = side * BUBBLE_CENTER_X;
  }

  /**
   * Evaluate whether placing the bubble on `candidateSide` is blocked by the globe
   * or clipped by the viewport horizontal bounds.
   */
  function evaluateSide(
    candidateSide: BubbleSide,
    baseAnchor: THREE.Vector3,
    standOff: number,
    sizeFactor: number,
    cameraLeft: number,
    cameraRight: number,
  ) {
    const cx = baseAnchor.x + candidateSide * (standOff + BUBBLE_CENTER_X * sizeFactor);
    const cy = baseAnchor.y + standOff + BUBBLE_CENTER_Y * sizeFactor;
    const cz = baseAnchor.z;
    const spanX = BUBBLE_RX * 0.78 * sizeFactor;
    const halfW = baseHalfW * sizeFactor;

    const globeBlocked =
      isPointBlockedByGlobe(cx, cy, cz) ||
      isPointBlockedByGlobe(cx - candidateSide * spanX, cy, cz) ||
      isPointBlockedByGlobe(cx + candidateSide * spanX, cy, cz);

    const viewportBlocked =
      cx - halfW < cameraLeft + 0.02 || cx + halfW > cameraRight - 0.02;

    return { globeBlocked, viewportBlocked, blocked: globeBlocked || viewportBlocked };
  }

  return {
    group,
    show(instant = false) {
      if (targetVisible && (state === 'entering' || state === 'shown')) return;
      targetVisible = true;
      pendingSide = null;
      needsSpawnSideChoice = true;
      dodgeX = 0;
      dodgeY = 0;
      dodging = false;
      if (instant) {
        state = 'shown';
        group.visible = true;
        group.scale.set(1, 1, 1);
        group.rotation.set(0, 0, 0);
        return;
      }
      state = 'entering';
      animStart = performance.now();
      group.visible = true;
    },
    hide(instant = false) {
      if (!targetVisible && (state === 'exiting' || state === 'hidden')) return;
      targetVisible = false;
      pendingSide = null;
      needsSpawnSideChoice = false;
      if (instant || state === 'hidden') {
        state = 'hidden';
        group.visible = false;
        group.scale.set(0.001, 0.001, 0.001);
        dodgeX = 0;
        dodgeY = 0;
        dodging = false;
        return;
      }
      state = 'exiting';
      animStart = performance.now();
    },
    isActive() {
      return targetVisible;
    },
    isVisible() {
      return state !== 'hidden';
    },
    isAnimating() {
      return state === 'entering' || state === 'exiting' || dodging || pendingSide !== null;
    },
    getSide() {
      return side;
    },
    update(now, dt, aircraftMatrixWorld, planeWorldNormal, viewRadius, aircraftScale, cameraLeft, cameraRight, reducedMotion) {
      if (state === 'hidden') {
        group.visible = false;
        dodging = false;
        return false;
      }

      const sizeFactor = aircraftScale / BASE_AIRCRAFT_SCALE;

      // World-space cockpit position lifted radially along the globe normal so the bubble
      // clears front curvature and naturally slides behind the globe's depth buffer.
      cockpitWorld.copy(LOCAL_COCKPIT).applyMatrix4(aircraftMatrixWorld);
      anchor.copy(cockpitWorld).addScaledVector(planeWorldNormal, 0.095 * sizeFactor);

      // Keep >=5px clearance with 1.44x standoff from the cockpit (20% closer than 1.8x).
      const minGap = 5 / Math.max(120, viewRadius);
      const standOff = (minGap + 0.012 * sizeFactor) * 1.44;

      const leftEval = evaluateSide(-1, anchor, standOff, sizeFactor, cameraLeft, cameraRight);
      const rightEval = evaluateSide(1, anchor, standOff, sizeFactor, cameraLeft, cameraRight);

      // On fresh spawn, randomly pick left or right as long as that side isn't blocked.
      if (needsSpawnSideChoice) {
        needsSpawnSideChoice = false;
        if (!leftEval.blocked && !rightEval.blocked) {
          applySide(Math.random() < 0.5 ? -1 : 1);
        } else if (!leftEval.blocked) {
          applySide(-1);
        } else if (!rightEval.blocked) {
          applySide(1);
        } else if (!leftEval.globeBlocked && rightEval.globeBlocked) {
          applySide(-1);
        } else if (!rightEval.globeBlocked && leftEval.globeBlocked) {
          applySide(1);
        } else {
          applySide(Math.random() < 0.5 ? -1 : 1);
        }
      }

      // While shown, if the current side becomes blocked by the globe (or clipped) and
      // the opposite side is clear, pop down and pop back up on the opposite side.
      if (state === 'shown' && targetVisible && pendingSide === null && now - lastSwitchDone > SWITCH_COOLDOWN_MS) {
        const curEval = side === -1 ? leftEval : rightEval;
        const oppSide: BubbleSide = side === -1 ? 1 : -1;
        const oppEval = oppSide === -1 ? leftEval : rightEval;
        if (curEval.globeBlocked && !oppEval.globeBlocked && !oppEval.viewportBlocked) {
          if (reducedMotion) {
            applySide(oppSide);
            dodgeX = 0;
            dodgeY = 0;
            lastSwitchDone = now;
          } else {
            pendingSide = oppSide;
            state = 'exiting';
            animStart = now;
          }
        }
      }

      if (reducedMotion && (state === 'entering' || state === 'exiting')) {
        if (targetVisible) {
          if (pendingSide !== null) {
            applySide(pendingSide);
            pendingSide = null;
          }
          state = 'shown';
          group.visible = true;
          group.scale.setScalar(sizeFactor);
          group.rotation.set(0, 0, 0);
        } else {
          state = 'hidden';
          group.visible = false;
          group.scale.set(0.001, 0.001, 0.001);
          dodging = false;
          return true;
        }
      }

      const restAnchorX = anchor.x + side * standOff;
      const restAnchorY = anchor.y + standOff;

      // Check if any part of the rotated aircraft overlaps the resting oval (+ clearance margin).
      const dirX = side * 0.76;
      const dirY = 0.65;
      const restCx = restAnchorX + side * BUBBLE_CENTER_X * sizeFactor;
      const restCy = restAnchorY + BUBBLE_CENTER_Y * sizeFactor;
      const padX = baseHalfW * sizeFactor + minGap * 1.44;
      const padY = baseHalfH * sizeFactor + minGap * 1.44;
      let neededPush = 0;

      for (let i = 0; i < LOCAL_PLANE_SAMPLES.length; i++) {
        sampleWorld.copy(LOCAL_PLANE_SAMPLES[i]).applyMatrix4(aircraftMatrixWorld);
        const dx = sampleWorld.x - restCx;
        const dy = sampleWorld.y - restCy;
        if (Math.abs(dx) < padX && Math.abs(dy) < padY) {
          // Shifting bubble along (dirX, dirY) moves sample relative to center by (-t*dirX, -t*dirY).
          // For side=-1 (dirX<0), exit right edge (+padX): tx = (padX - dx) / (-dirX).
          // For side=+1 (dirX>0), exit left edge (-padX):  tx = (padX + dx) / dirX.
          const tx = (padX + side * dx) / Math.abs(dirX);
          const ty = (dy + padY) / dirY;
          const push = Math.min(Math.max(0, tx), Math.max(0, ty));
          if (push > neededPush) neededPush = push;
        }
      }

      const targetDodgeX = dirX * neededPush;
      const targetDodgeY = dirY * neededPush;
      const blend = reducedMotion ? 1 : 1 - Math.exp(-Math.max(dt, 0.008) * 14);
      dodgeX += (targetDodgeX - dodgeX) * blend;
      dodgeY += (targetDodgeY - dodgeY) * blend;
      if (Math.hypot(targetDodgeX - dodgeX, targetDodgeY - dodgeY) < 0.0006) {
        dodgeX = targetDodgeX;
        dodgeY = targetDodgeY;
        dodging = false;
      } else {
        dodging = true;
      }

      anchor.x = restAnchorX + dodgeX;
      anchor.y = restAnchorY + dodgeY;
      group.position.copy(anchor);

      if (state === 'entering') {
        const t = Math.min(1, (now - animStart) / POP_IN_MS);
        const pose = samplePopIn(t, side);
        group.scale.set(pose.sx * sizeFactor, pose.sy * sizeFactor, pose.sz * sizeFactor);
        group.rotation.set(0, 0, pose.rotZ);
        if (t >= 1) state = 'shown';
      } else if (state === 'exiting') {
        const t = Math.min(1, (now - animStart) / POP_OUT_MS);
        const pose = samplePopOut(t, side);
        group.scale.set(pose.sx * sizeFactor, pose.sy * sizeFactor, pose.sz * sizeFactor);
        group.rotation.set(0, 0, pose.rotZ);
        if (t >= 1) {
          if (pendingSide !== null && targetVisible) {
            applySide(pendingSide);
            pendingSide = null;
            dodgeX = 0;
            dodgeY = 0;
            dodging = false;
            lastSwitchDone = now;
            state = 'entering';
            animStart = now;
            group.scale.set(0.001, 0.001, 0.001);
          } else {
            state = 'hidden';
            group.visible = false;
            dodgeX = 0;
            dodgeY = 0;
            dodging = false;
          }
        }
      } else {
        group.scale.setScalar(sizeFactor);
        group.rotation.set(0, 0, 0);
      }

      group.updateMatrix();
      return true;
    },
    refreshText() {
      drawBubbleText(labelCanvas);
      labelTexture.needsUpdate = true;
    },
    dispose() {
      leftGeometry.dispose();
      rightGeometry.dispose();
      bodyMaterial.dispose();
      labelGeometry.dispose();
      labelMaterial.dispose();
      labelTexture.dispose();
    },
  };
}
