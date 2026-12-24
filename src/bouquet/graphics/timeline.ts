import * as THREE from 'three';
import { TOTAL_INSTANCES } from './bouquetGeometry';

export type PhaseId = 'gather' | 'petals' | 'bloom' | 'quote';

export interface PhaseInfo {
  id: PhaseId;
  label: string;
  startSec: number;
}

export const TOTAL_DURATION = 20.0;

export const PHASES: PhaseInfo[] = [
  { id: 'gather', label: 'gather', startSec: 0.0 },
  { id: 'petals', label: 'petals', startSec: 3.0 },
  { id: 'bloom', label: 'bloom', startSec: 5.5 },
  { id: 'quote', label: 'love', startSec: 18.5 },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function quintic(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

interface CameraKeyframe {
  time: number;
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // Act 1: gather (0 -> 4.0s) - wide establishing drift watching blush/lilac words swirl into the bouquet
  { time: 0.0, pos: new THREE.Vector3(0.0, 0.32, 9.6), target: new THREE.Vector3(0.0, 0.14, 0.0) },
  { time: 2.3, pos: new THREE.Vector3(-0.4, 0.38, 7.6), target: new THREE.Vector3(0.0, 0.18, 0.0) },
  { time: 4.0, pos: new THREE.Vector3(0.45, 0.44, 7.0), target: new THREE.Vector3(0.0, 0.18, 0.0) },

  // Act 2: floating petal halo awakens (4.0 -> 5.8s)
  { time: 5.8, pos: new THREE.Vector3(1.5, 0.60, 6.85), target: new THREE.Vector3(0.0, 0.18, 0.0) },

  // Act 3a: full-color bouquet bloom sweep (5.8 -> 9.8s)
  { time: 8.2, pos: new THREE.Vector3(0.32, 0.40, 6.85), target: new THREE.Vector3(0.0, 0.18, 0.0) },
  { time: 9.8, pos: new THREE.Vector3(-0.52, 0.46, 6.15), target: new THREE.Vector3(0.0, 0.22, 0.0) },

  // Act 3b: macro typography glide across blush roses, lilac peonies & white phalaenopsis orchids
  { time: 11.4, pos: new THREE.Vector3(-0.45, 0.65, 2.35), target: new THREE.Vector3(-0.08, 0.60, 0.25) },
  { time: 13.0, pos: new THREE.Vector3(0.42, 0.48, 2.25), target: new THREE.Vector3(0.12, 0.44, 0.25) },
  { time: 14.2, pos: new THREE.Vector3(-0.98, -0.58, 2.75), target: new THREE.Vector3(-0.62, -0.62, 0.18) },

  // Act 3c: regal 3/4 depth orbit showcasing the 2.5D curved dome & pleated organza wrap
  { time: 16.0, pos: new THREE.Vector3(2.35, 0.46, 6.75), target: new THREE.Vector3(0.0, 0.08, 0.0) },
  { time: 18.2, pos: new THREE.Vector3(-1.35, 0.30, 7.65), target: new THREE.Vector3(0.0, 0.02, 0.0) },

  // Act 4: hero bouquet settle lifted cleanly above the quote with generous breathing room
  { time: 20.0, pos: new THREE.Vector3(0.0, 0.12, 9.75), target: new THREE.Vector3(0.0, -0.58, 0.0) },
];

const posCurve = new THREE.CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => k.pos),
  false,
  'catmullrom',
  0.42
);

const targetCurve = new THREE.CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => k.target),
  false,
  'catmullrom',
  0.42
);

function timeToCurveU(elapsed: number): number {
  const t = clamp(elapsed, 0, TOTAL_DURATION);
  const n = CAMERA_KEYFRAMES.length;
  for (let i = 0; i < n - 1; i++) {
    const k0 = CAMERA_KEYFRAMES[i];
    const k1 = CAMERA_KEYFRAMES[i + 1];
    if (t <= k1.time) {
      const local = (t - k0.time) / Math.max(0.0001, k1.time - k0.time);
      const u0 = i / (n - 1);
      const u1 = (i + 1) / (n - 1);
      return u0 + (u1 - u0) * local;
    }
  }
  return 1.0;
}

export interface TimelineSnapshot {
  elapsed: number;
  progress: number;
  activePhase: PhaseId;
  gatherProgress: number;
  petalProgress: number;
  revealProgress: number;
  macroDim: number;
  sentenceCount: number;
  languageCount: number;
  quoteOpacity: number;
  isComplete: boolean;
}

export function evaluateTimeline(elapsedRaw: number): TimelineSnapshot {
  const elapsed = clamp(elapsedRaw, 0, TOTAL_DURATION);
  const progress = elapsed / TOTAL_DURATION;

  let activePhase: PhaseId = 'gather';
  if (elapsed >= 18.5) activePhase = 'quote';
  else if (elapsed >= 5.5) activePhase = 'bloom';
  else if (elapsed >= 3.0) activePhase = 'petals';

  const gatherProgress = 0.08 + 0.92 * quintic(elapsed / 4.2);
  const petalProgress = quintic((elapsed - 2.2) / 3.2);
  const revealProgress = quintic((elapsed - 5.2) / 4.8);

  const macroIn = smoothstep(9.8, 10.9, elapsed);
  const macroOut = 1.0 - smoothstep(13.8, 15.0, elapsed);
  const macroDim = macroIn * macroOut;

  let sentenceCount = 0;
  const nearTotal = Math.round(TOTAL_INSTANCES * 0.91);
  if (elapsed <= 4.0) {
    sentenceCount = Math.round(nearTotal * Math.pow(smoothstep(0.0, 4.0, elapsed), 0.78));
  } else if (elapsed <= 6.8) {
    sentenceCount = Math.round(nearTotal + (TOTAL_INSTANCES - nearTotal) * smoothstep(4.0, 6.8, elapsed));
  } else {
    sentenceCount = TOTAL_INSTANCES;
  }

  const languageCount = elapsed <= 0.05 ? 1 : Math.min(117, Math.round(1 + 116 * smoothstep(0.05, 2.8, elapsed)));
  const quoteOpacity = smoothstep(18.5, 20.0, elapsed);

  return {
    elapsed,
    progress,
    activePhase,
    gatherProgress,
    petalProgress,
    revealProgress,
    macroDim,
    sentenceCount,
    languageCount,
    quoteOpacity,
    isComplete: elapsed >= TOTAL_DURATION,
  };
}

export function sampleCameraCurve(
  elapsed: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
): void {
  const u = timeToCurveU(elapsed);
  posCurve.getPointAt(u, outPos);
  targetCurve.getPointAt(u, outTarget);
}
