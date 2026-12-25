import * as THREE from 'three';

const DEFAULT_TURN_RADIUS = 0.44; // ~25° angular turning radius (~3× wingspan)

function solveSphericalDubins(
  origin: THREE.Vector3,
  destination: THREE.Vector3,
  forward: THREE.Vector3,
  turnSign: 1 | -1,
  rho: number,
) {
  const right = new THREE.Vector3().crossVectors(forward, origin).normalize();
  const sinR = Math.sin(rho), cosR = Math.cos(rho);
  const center = origin.clone().multiplyScalar(cosR).addScaledVector(right, turnSign * sinR).normalize();
  const u0 = origin.clone().multiplyScalar(sinR).addScaledVector(right, -turnSign * cosR).normalize();

  const A = u0.dot(destination);
  const B = forward.dot(destination);
  const K = Math.tan(rho) * center.dot(destination);
  const M = Math.hypot(A, B);
  if (M < 1e-8 || Math.abs(K) > M + 1e-6) return null;

  const base = Math.atan2(B, A);
  const delta = Math.acos(THREE.MathUtils.clamp(K / M, -1, 1));
  const candidates = [base + delta, base - delta];

  let best: {
    center: THREE.Vector3;
    u0: THREE.Vector3;
    rho: number;
    theta: number;
    turnLen: number;
    straightLen: number;
    exitPos: THREE.Vector3;
    exitTan: THREE.Vector3;
    totalLen: number;
  } | null = null;

  const testPt = new THREE.Vector3();
  for (const raw of candidates) {
    const theta = THREE.MathUtils.euclideanModulo(raw, Math.PI * 2);
    const cosT = Math.cos(theta), sinT = Math.sin(theta);
    const exitPos = center.clone().multiplyScalar(cosR)
      .addScaledVector(u0, sinR * cosT)
      .addScaledVector(forward, sinR * sinT)
      .normalize();
    const exitTan = u0.clone().multiplyScalar(-sinT).addScaledVector(forward, cosT).normalize();
    const straightLen = THREE.MathUtils.euclideanModulo(
      Math.atan2(destination.dot(exitTan), destination.dot(exitPos)),
      Math.PI * 2,
    );
    // Verify that advancing forward along the exiting great circle reaches destination.
    testPt.copy(exitPos).multiplyScalar(Math.cos(straightLen)).addScaledVector(exitTan, Math.sin(straightLen));
    if (testPt.distanceTo(destination) > 1e-3) continue;
    const turnLen = theta * sinR;
    const totalLen = turnLen + straightLen;
    if (!best || totalLen < best.totalLen) {
      best = { center, u0, rho, theta, turnLen, straightLen, exitPos, exitTan, totalLen };
    }
  }
  return best;
}

/**
 * Spherical Dubins-style flight path: departs smoothly along the retained nose
 * direction into a wide, constant-radius banking turn, then rolls out onto the
 * tangent great-circle route to the destination. Parameterized by exact arc length
 * so cruise speed stays steady through turns.
 */
export function createFlightPath(origin: THREE.Vector3, destination: THREE.Vector3, nose: THREE.Vector3) {
  const start = origin.clone().normalize();
  const dest = destination.clone().normalize();
  const directArc = start.angleTo(dest);

  if (directArc < 1e-4) {
    return {
      length: 1e-4,
      at(_fraction: number, out: THREE.Vector3) { return out.copy(dest); },
    };
  }

  const forward = nose.clone().addScaledVector(start, -nose.dot(start));
  if (forward.lengthSq() < 1e-6) {
    forward.copy(dest).addScaledVector(start, -dest.dot(start));
  }
  forward.normalize();

  // If already aligned with the great circle toward destination, fly straight.
  const directTangent = dest.clone().addScaledVector(start, -dest.dot(start));
  if (directTangent.lengthSq() > 1e-8) {
    directTangent.normalize();
    if (forward.dot(directTangent) > 0.9995) {
      return {
        length: directArc,
        at(fraction: number, out: THREE.Vector3) {
          const a = THREE.MathUtils.clamp(fraction, 0, 1) * directArc;
          return out.copy(start).multiplyScalar(Math.cos(a)).addScaledVector(directTangent, Math.sin(a)).normalize();
        },
      };
    }
  }

  const right = new THREE.Vector3().crossVectors(forward, start).normalize();
  const preferredSign: 1 | -1 = dest.dot(right) >= 0 ? 1 : -1;
  const altSign: 1 | -1 = preferredSign === 1 ? -1 : 1;

  // Prefer a wide airplane turning radius; only tighten if destination lies inside both circles.
  let solution =
    solveSphericalDubins(start, dest, forward, preferredSign, DEFAULT_TURN_RADIUS) ??
    solveSphericalDubins(start, dest, forward, altSign, DEFAULT_TURN_RADIUS);

  if (!solution) {
    const tightRadius = Math.max(0.20, Math.min(DEFAULT_TURN_RADIUS, directArc * 0.45));
    solution =
      solveSphericalDubins(start, dest, forward, preferredSign, tightRadius) ??
      solveSphericalDubins(start, dest, forward, altSign, tightRadius);
  }

  if (!solution) {
    // Ultimate fallback: direct great circle.
    const tan = directTangent.lengthSq() > 1e-8 ? directTangent.normalize() : forward;
    return {
      length: directArc,
      at(fraction: number, out: THREE.Vector3) {
        const a = THREE.MathUtils.clamp(fraction, 0, 1) * directArc;
        return out.copy(start).multiplyScalar(Math.cos(a)).addScaledVector(tan, Math.sin(a)).normalize();
      },
    };
  }

  const { center, u0, rho, turnLen, exitPos, exitTan, totalLen } = solution;
  const sinR = Math.sin(rho), cosR = Math.cos(rho);

  function at(fraction: number, out: THREE.Vector3) {
    const s = THREE.MathUtils.clamp(fraction, 0, 1) * totalLen;
    if (s <= turnLen && turnLen > 1e-9) {
      const theta = s / sinR;
      const cosT = Math.cos(theta), sinT = Math.sin(theta);
      return out.copy(center).multiplyScalar(cosR)
        .addScaledVector(u0, sinR * cosT)
        .addScaledVector(forward, sinR * sinT)
        .normalize();
    }
    const a = s - turnLen;
    return out.copy(exitPos).multiplyScalar(Math.cos(a)).addScaledVector(exitTan, Math.sin(a)).normalize();
  }

  return { at, length: totalLen };
}
