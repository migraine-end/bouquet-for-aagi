import * as THREE from 'three';
import bouquetPayload from '../data/bouquetPoints.json';
import type { PhraseAtlasEntry } from './textAtlas';

export const BOUQUET_INSTANCES = bouquetPayload.points.length;
export const PETAL_INSTANCES = 850;
export const TOTAL_INSTANCES = BOUQUET_INSTANCES + PETAL_INSTANCES;

export const PART_BOUQUET = 0.0;
export const PART_PETAL = 1.0;

export interface BouquetInstanceMetadata {
  languageIndex: number;
  partType: number;
  bloomPos: THREE.Vector3;
  focusWeight: number;
}

export interface PackedAttributeBuffers {
  count: number;
  uvRect: Float32Array;           // vec4: u0, v0, u1, v1
  scatterPosScale: Float32Array;  // vec4: scatterPos.xyz, quadScale
  budPosAspect: Float32Array;     // vec4: silhouettePos.xyz, aspect
  budRot: Float32Array;           // vec4: quaternion (x,y,z,w)
  bloomPosLayer: Float32Array;    // vec4: bouquetPos.xyz, focusWeight/layer
  bloomRot: Float32Array;         // vec4: quaternion (x,y,z,w)
  colorPart: Float32Array;        // vec4: final RGB color, partType
  budColorSeed: Float32Array;     // vec4: silhouette blush/lilac/ivory RGB, seed
  timing: Float32Array;           // vec2: gatherDelay, revealDelay
}

export interface BouquetGeometryData {
  petals: PackedAttributeBuffers;
  bouquet: PackedAttributeBuffers;
  metadata: BouquetInstanceMetadata[];
}

function createBufferSet(count: number): PackedAttributeBuffers {
  return {
    count,
    uvRect: new Float32Array(count * 4),
    scatterPosScale: new Float32Array(count * 4),
    budPosAspect: new Float32Array(count * 4),
    budRot: new Float32Array(count * 4),
    bloomPosLayer: new Float32Array(count * 4),
    bloomRot: new Float32Array(count * 4),
    colorPart: new Float32Array(count * 4),
    budColorSeed: new Float32Array(count * 4),
    timing: new Float32Array(count * 2),
  };
}

function createRng(seed = 20261224) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function buildBouquetGeometryBuffers(
  atlasEntries: PhraseAtlasEntry[]
): BouquetGeometryData {
  const rand = createRng(20261224);
  const bouquet = createBufferSet(BOUQUET_INSTANCES);
  const petals = createBufferSet(PETAL_INSTANCES);
  const metadata: BouquetInstanceMetadata[] = [];

  const qIdentity = new THREE.Quaternion();
  const qTilt = new THREE.Quaternion();
  const euler = new THREE.Euler();

  // Sort back-to-front by Z depth so foreground roses, peonies & orchids layer cleanly with zero z-buffer cutouts
  const pts = (bouquetPayload.points as number[][]).slice().sort((a, b) => a[2] - b[2]);
  const entryCount = atlasEntries.length;

  // Extracted bouquet bud palette: peony rose → blush pink → lilac mist → orchid ivory
  const colPeony = new THREE.Color('#a84d72');
  const colBlush = new THREE.Color('#d7a2b5');
  const colLilac = new THREE.Color('#b5a2c0');
  const colIvory = new THREE.Color('#efe7ef');
  const tmpBud = new THREE.Color();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < BOUQUET_INSTANCES; i++) {
    const p = pts[i];
    // [wx, wy, wz, r, g, b, scale, maskAlpha, focusWeight]
    const wx = p[0];
    const wy = p[1];
    let wz = p[2];
    const sr = p[3] / 255;
    const sg = p[4] / 255;
    const sb = p[5] / 255;
    const baseScale = p[6] * 1.15;
    const focusWeight = p[8];

    const langIdx = Math.floor(rand() * entryCount);
    const entry = atlasEntries[langIdx];
    const lum = 0.299 * sr + 0.587 * sg + 0.114 * sb;

    // Convert sRGB photo colors → linear space so Three.js OutputPass renders true pastel richness
    tmpCol.setRGB(sr, sg, sb, THREE.SRGBColorSpace);
    const r = tmpCol.r;
    const g = tmpCol.g;
    const b = tmpCol.b;

    // Compact aspect keeps every blush rose, lilac peony, and white orchid crisp with zero horizontal streaks
    const compactAspect = clamp(entry.aspect * (focusWeight > 0.65 ? 0.34 : 0.40), 1.05, 1.90);

    // Subtle forward nudge for bright orchid highlights
    if (focusWeight > 0.85 && lum > 0.72) {
      wz += 0.025;
    }

    // Scatter position: wide dreamy sphere around the viewer
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const rad = 3.8 + rand() * 5.8;
    const sx = Math.sin(phi) * Math.cos(theta) * rad;
    const sy = Math.cos(phi) * rad * 0.85 + 0.25;
    const sz = Math.sin(phi) * Math.sin(theta) * rad - 0.5;

    // Bud silhouette state: slightly gathered floral cloud before full bloom reveal
    const budX = wx * 0.93 + (rand() - 0.5) * 0.07;
    const budY = wy * 0.93 + (rand() - 0.5) * 0.07;
    const budZ = wz * 1.12 - 0.12 + (rand() - 0.5) * 0.08;

    // Gentle dome-normal tilt so orbiting reveals sculpted 2.5D floral curvature
    euler.set(
      clamp((wy - 0.28) * -0.065, -0.18, 0.18),
      clamp(wx * 0.15, -0.28, 0.28),
      (rand() - 0.5) * 0.08
    );
    qTilt.setFromEuler(euler);

    const budAngle = (rand() - 0.5) * 0.28;
    euler.set((rand() - 0.5) * 0.16, (rand() - 0.5) * 0.22, budAngle);
    qIdentity.setFromEuler(euler);

    // Soft blush / lilac / pearl monochrome bud coloring before full bouquet blooms
    const lilacMix = rand() < 0.35;
    if (lum < 0.48) {
      tmpBud.copy(colPeony).lerp(lilacMix ? colLilac : colBlush, lum / 0.48);
      tmpBud.multiplyScalar(0.45 + 0.55 * (lum / 0.48));
    } else {
      tmpBud.copy(lilacMix ? colLilac : colBlush).lerp(colIvory, (lum - 0.48) / 0.52);
    }

    const distNorm = clamp(Math.hypot(wx / 1.85, (wy - 0.30) / 2.35), 0, 1);
    const gatherDelay = clamp(distNorm * 0.56 + rand() * 0.24, 0, 0.78);
    const revealDelay = clamp((1.0 - focusWeight) * 0.42 + distNorm * 0.28 + rand() * 0.16, 0, 0.78);

    const i4 = i * 4;
    const i2 = i * 2;

    bouquet.uvRect[i4] = entry.uvRect[0];
    bouquet.uvRect[i4 + 1] = entry.uvRect[1];
    bouquet.uvRect[i4 + 2] = entry.uvRect[2];
    bouquet.uvRect[i4 + 3] = entry.uvRect[3];

    bouquet.scatterPosScale[i4] = sx;
    bouquet.scatterPosScale[i4 + 1] = sy;
    bouquet.scatterPosScale[i4 + 2] = sz;
    bouquet.scatterPosScale[i4 + 3] = baseScale;

    bouquet.budPosAspect[i4] = budX;
    bouquet.budPosAspect[i4 + 1] = budY;
    bouquet.budPosAspect[i4 + 2] = budZ;
    bouquet.budPosAspect[i4 + 3] = compactAspect;

    bouquet.budRot[i4] = qIdentity.x;
    bouquet.budRot[i4 + 1] = qIdentity.y;
    bouquet.budRot[i4 + 2] = qIdentity.z;
    bouquet.budRot[i4 + 3] = qIdentity.w;

    bouquet.bloomPosLayer[i4] = wx;
    bouquet.bloomPosLayer[i4 + 1] = wy;
    bouquet.bloomPosLayer[i4 + 2] = wz;
    bouquet.bloomPosLayer[i4 + 3] = focusWeight;

    bouquet.bloomRot[i4] = qTilt.x;
    bouquet.bloomRot[i4 + 1] = qTilt.y;
    bouquet.bloomRot[i4 + 2] = qTilt.z;
    bouquet.bloomRot[i4 + 3] = qTilt.w;

    bouquet.colorPart[i4] = r;
    bouquet.colorPart[i4 + 1] = g;
    bouquet.colorPart[i4 + 2] = b;
    bouquet.colorPart[i4 + 3] = PART_BOUQUET;

    bouquet.budColorSeed[i4] = tmpBud.r;
    bouquet.budColorSeed[i4 + 1] = tmpBud.g;
    bouquet.budColorSeed[i4 + 2] = tmpBud.b;
    bouquet.budColorSeed[i4 + 3] = rand();

    bouquet.timing[i2] = gatherDelay;
    bouquet.timing[i2 + 1] = revealDelay;

    metadata.push({
      languageIndex: entry.index,
      partType: PART_BOUQUET,
      bloomPos: new THREE.Vector3(wx, wy, wz),
      focusWeight,
    });
  }

  // Ambient floating pastel petal phrases & soft floral halo
  const petalPalette = [
    new THREE.Color('#f7e8ee').convertSRGBToLinear(), // pearl ivory
    new THREE.Color('#e6b3c6').convertSRGBToLinear(), // soft blush pink
    new THREE.Color('#c8b4d6').convertSRGBToLinear(), // lilac mist
    new THREE.Color('#d27ba0').convertSRGBToLinear(), // peony rose accent
  ];

  for (let i = 0; i < PETAL_INSTANCES; i++) {
    const langIdx = Math.floor(rand() * entryCount);
    const entry = atlasEntries[langIdx];
    const isHalo = i < Math.floor(PETAL_INSTANCES * 0.34);

    let bx = 0;
    let by = 0;
    let bz = 0;
    if (isHalo) {
      const ang = rand() * Math.PI * 2;
      const rx = 2.05 + rand() * 1.4;
      const ry = 2.5 + rand() * 1.3;
      bx = Math.cos(ang) * rx;
      by = Math.sin(ang) * ry + 0.15;
      bz = -0.55 - rand() * 1.4 + Math.cos(ang * 2.0) * 0.25;
    } else {
      bx = (rand() - 0.5) * 10.6;
      by = (rand() - 0.5) * 8.6 + 0.35;
      bz = (rand() - 0.5) * 7.6 - 0.4;
      // Keep direct sightline in front of the center roses clear
      if (Math.hypot(bx, by - 0.2) < 2.05 && bz > -0.25 && bz < 2.9) {
        bz -= 2.9;
      }
    }

    const rPick = rand();
    const col = petalPalette[
      isHalo
        ? (rPick < 0.45 ? 1 : rPick < 0.78 ? 2 : 3)
        : (rPick < 0.42 ? 0 : rPick < 0.78 ? 1 : 2)
    ];

    const sTheta = rand() * Math.PI * 2;
    const sRad = 5.0 + rand() * 5.0;
    const i4 = i * 4;
    const i2 = i * 2;

    petals.uvRect[i4] = entry.uvRect[0];
    petals.uvRect[i4 + 1] = entry.uvRect[1];
    petals.uvRect[i4 + 2] = entry.uvRect[2];
    petals.uvRect[i4 + 3] = entry.uvRect[3];

    petals.scatterPosScale[i4] = Math.cos(sTheta) * sRad;
    petals.scatterPosScale[i4 + 1] = (rand() - 0.5) * 8.0;
    petals.scatterPosScale[i4 + 2] = Math.sin(sTheta) * sRad;
    petals.scatterPosScale[i4 + 3] = isHalo ? 0.044 + rand() * 0.036 : 0.030 + rand() * 0.040;

    petals.budPosAspect[i4] = bx;
    petals.budPosAspect[i4 + 1] = by;
    petals.budPosAspect[i4 + 2] = bz;
    petals.budPosAspect[i4 + 3] = clamp(entry.aspect * 0.85, 1.8, 4.3);

    euler.set(0, (rand() - 0.5) * 0.45, (rand() - 0.5) * 0.35);
    qTilt.setFromEuler(euler);

    petals.budRot[i4] = qTilt.x;
    petals.budRot[i4 + 1] = qTilt.y;
    petals.budRot[i4 + 2] = qTilt.z;
    petals.budRot[i4 + 3] = qTilt.w;

    petals.bloomPosLayer[i4] = bx;
    petals.bloomPosLayer[i4 + 1] = by;
    petals.bloomPosLayer[i4 + 2] = bz;
    petals.bloomPosLayer[i4 + 3] = isHalo ? 1.0 : 0.0;

    petals.bloomRot[i4] = qTilt.x;
    petals.bloomRot[i4 + 1] = qTilt.y;
    petals.bloomRot[i4 + 2] = qTilt.z;
    petals.bloomRot[i4 + 3] = qTilt.w;

    petals.colorPart[i4] = col.r;
    petals.colorPart[i4 + 1] = col.g;
    petals.colorPart[i4 + 2] = col.b;
    petals.colorPart[i4 + 3] = PART_PETAL;

    petals.budColorSeed[i4] = col.r;
    petals.budColorSeed[i4 + 1] = col.g;
    petals.budColorSeed[i4 + 2] = col.b;
    petals.budColorSeed[i4 + 3] = rand();

    petals.timing[i2] = clamp(0.14 + rand() * 0.65, 0, 0.85);
    petals.timing[i2 + 1] = rand();
  }

  return { petals, bouquet, metadata };
}
