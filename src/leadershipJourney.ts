export type JourneyPhase = 'parked' | 'takeoff' | 'cruise' | 'landing';
export type JourneySnapshot = {
  linked: boolean; locked: boolean; sequence: number; destination: string; phase: JourneyPhase;
  elapsed: number; duration: number; progress: number; distance: number;
  speed: number; altitude: number; waitRemaining: number; groundDuration: number;
};

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const takeoffEnd = .2;
export const takeoffDuration = 1.1;
export const previousLandingDistance = 1 - smooth(.8);
export const landingDistance = previousLandingDistance * 2;
// Invert the original distance curve: landing now owns exactly twice its arc.
let low = .5, high = 1;
for (let i = 0; i < 50; i++) {
  const mid = (low + high) / 2;
  if (smooth(mid) < 1 - landingDistance) low = mid; else high = mid;
}
export const landingStart = (low + high) / 2;
export const cruiseRate = (u: number) => 2 + 1.6 * smooth(clamp((u - takeoffEnd) / .04)) * (1 - smooth(clamp((u - landingStart + .04) / .04)));

/** Capture a shallow glideslope, then progressively flare over the final 22%. */
export function landingAltitude(remaining: number) {
  const descent = 1 - clamp(remaining), capture = .12, flare = .22;
  let area: number;
  if (descent < capture) {
    const t = descent / capture; area = capture * (t ** 3 - .5 * t ** 4);
  } else if (descent < 1 - flare) area = capture / 2 + descent - capture;
  else {
    const t = (descent - (1 - flare)) / flare;
    area = capture / 2 + 1 - flare - capture + flare * (t - t ** 3 + .5 * t ** 4);
  }
  return clamp(1 - area / (1 - (capture + flare) / 2));
}

// Relative to the preceding profile: 2x takeoff/landing and 3x cruise
// (the preceding cruise clock was 1.2). Both renderers sample one timeline.
const steps = 2048, times = [0];
for (let i = 1; i <= steps; i++) times.push(times[i - 1] + (1 / cruiseRate((i - 1) / steps) + 1 / cruiseRate(i / steps)) / (2 * steps));
const takeoffTime = takeoffEnd / 2;
const midairLandingFrac = .30;
const midairArea = 1 - .5 * midairLandingFrac;
export const flightDuration = (baseDuration: number) => takeoffDuration + baseDuration * (times[steps] - takeoffTime);
export function sampleJourney(elapsed: number, baseDuration: number, approachHeight = .12, departureSpeed = 0) {
  const totalDur = flightDuration(baseDuration);
  if (departureSpeed > 0) {
    // Midair direction change: maintain steady flight speed throughout the wide turn
    // and cruise, then smoothly decelerate into the landing flare.
    const p = clamp(elapsed / Math.max(1e-6, totalDur));
    const cruiseEnd = 1 - midairLandingFrac;
    let distance: number, speedNorm: number;
    if (p <= cruiseEnd) {
      distance = p / midairArea;
      speedNorm = 1 / midairArea;
    } else {
      const q = (p - cruiseEnd) / midairLandingFrac;
      const tailIntegral = .5 * midairLandingFrac * (q + Math.sin(Math.PI * q) / Math.PI);
      distance = clamp((cruiseEnd + tailIntegral) / midairArea);
      speedNorm = (.5 * (1 + Math.cos(Math.PI * q))) / midairArea;
    }
    const speed = speedNorm / Math.max(1e-6, totalDur);
    const phase: JourneyPhase = p >= 1 ? 'parked' : p >= cruiseEnd ? 'landing' : 'cruise';
    const remaining = clamp((1 - distance) / landingDistance);
    const altitude = p >= cruiseEnd ? approachHeight * landingAltitude(remaining) : 1;
    const approach = clamp((p - cruiseEnd) / midairLandingFrac);
    const flare = clamp((.22 - remaining) / .22);
    const pitch = p >= cruiseEnd ? -.025 * smooth(clamp(approach / .12)) * (1 - smooth(flare)) + .07 * Math.sin(Math.PI * flare) : 0;
    return { progress: p, distance, phase, altitude, pitch, speed };
  }
  const time = Math.max(0, Math.min(times[steps], takeoffTime + (elapsed - takeoffDuration) / baseDuration));
  let a = 0, b = steps;
  while (b - a > 1) { const mid = (a + b) >>> 1; if (times[mid] <= time) a = mid; else b = mid; }
  let u = (a + (time - times[a]) / (times[b] - times[a])) / steps;
  let rate = cruiseRate(u) / baseDuration;
  if (elapsed < takeoffDuration) {
    // A fixed response window gets both planes aloft during the camera turn.
    // Hermite departure starts at rest and joins the cruise clock continuously.
    const t = clamp(elapsed / takeoffDuration), endSlope = 2 * takeoffDuration / baseDuration;
    u = takeoffEnd * (3 * t * t - 2 * t ** 3) + endSlope * (t ** 3 - t * t);
    rate = (takeoffEnd * (6 * t - 6 * t * t) + endSlope * (3 * t * t - 2 * t)) / takeoffDuration;
  }
  const phase: JourneyPhase = u >= 1 ? 'parked' : u < takeoffEnd ? 'takeoff' : u >= landingStart ? 'landing' : 'cruise';
  const distance = smooth(u), speed = 30 * u * u * (1 - u) ** 2 * rate;
  const remaining = clamp((1 - distance) / landingDistance);
  // Descend well before final approach, rather than dropping from cruise
  // height beside the runway. The scene supplies an arc-scaled glide height.
  const descentStart = smooth(.4), approachStart = 1 - landingDistance;
  const climb = clamp(distance / descentStart);
  const altitude = u <= .4 ? climb * (2 - climb)
    : u >= landingStart ? approachHeight * landingAltitude(remaining)
    : u > .4 ? 1 - (1 - approachHeight) * smooth(clamp((distance - descentStart) / (approachStart - descentStart))) : 1;
  const approach = clamp((u - landingStart) / (1 - landingStart));
  const flare = clamp((.22 - remaining) / .22);
  const pitch = u < takeoffEnd ? .08 * Math.sin(Math.PI * u / takeoffEnd)
    : u >= landingStart ? -.025 * smooth(clamp(approach / .12)) * (1 - smooth(flare)) + .07 * Math.sin(Math.PI * flare) : 0;
  return { progress: u, distance, phase, altitude, pitch,
    speed };
}

export const groundStop = (random = Math.random()) => 10 + clamp(random) * 10;

/** One instance per mounted section. No independent timers or React per-frame state. */
export function createLeadershipJourney() {
  let state: JourneySnapshot = { linked: false, locked: false, sequence: 0, destination: 'temasek', phase: 'parked',
    elapsed: 0, duration: 0, progress: 0, distance: 0, speed: 0, altitude: 0, waitRemaining: 0, groundDuration: 0 };
  const listeners = new Set<(state: JourneySnapshot) => void>();
  let request: ((id: string, lock: boolean) => void) | null = null;
  const channel = {
    get: () => state,
    publish(next: JourneySnapshot) { state = next; listeners.forEach(listener => listener(state)); },
    subscribe(listener: (state: JourneySnapshot) => void) { listeners.add(listener); listener(state); return () => { listeners.delete(listener); }; },
    request(id: string, lock = false) {
      if (request) request(id, lock);
      else channel.publish({ ...state, linked: false, locked: lock || state.locked, destination: id, sequence: state.sequence + 1 });
    },
    connect(handler: (id: string, lock: boolean) => void) {
      request = handler;
      return () => { if (request === handler) { request = null; channel.publish({ ...state, linked: false }); } };
    },
  };
  return channel;
}
export type LeadershipJourney = ReturnType<typeof createLeadershipJourney>;
