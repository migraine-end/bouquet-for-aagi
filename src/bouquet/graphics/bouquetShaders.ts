import * as THREE from 'three';

export const BOUQUET_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aUvRect;
  attribute vec4 aScatterPosScale;
  attribute vec4 aBudPosAspect;
  attribute vec4 aBudRot;
  attribute vec4 aBloomPosLayer;
  attribute vec4 aBloomRot;
  attribute vec4 aColorPart;
  attribute vec4 aBudColorSeed;
  attribute vec2 aTiming;

  uniform float uTime;
  uniform float uGatherProgress;
  uniform float uPetalProgress;
  uniform float uRevealProgress;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vRevealFactor;
  varying float vSeed;

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 rotateByQuat(vec3 v, vec4 q) {
    vec3 t = 2.0 * cross(q.xyz, v);
    return v + q.w * t + cross(q.xyz, t);
  }

  vec4 slerpQuat(vec4 q1, vec4 q2, float t) {
    float dotVal = dot(q1, q2);
    vec4 q2Adj = dotVal < 0.0 ? -q2 : q2;
    dotVal = abs(dotVal);
    if (dotVal > 0.9995) {
      return normalize(mix(q1, q2Adj, t));
    }
    float theta0 = acos(clamp(dotVal, -1.0, 1.0));
    float theta = theta0 * t;
    float sinTheta = sin(theta);
    float sinTheta0 = sin(theta0);
    float s0 = cos(theta) - dotVal * sinTheta / sinTheta0;
    float s1 = sinTheta / sinTheta0;
    return normalize(s0 * q1 + s1 * q2Adj);
  }

  void main() {
    vec3 aScatterPos = aScatterPosScale.xyz;
    float aQuadScale = aScatterPosScale.w;
    vec3 aBudPos = aBudPosAspect.xyz;
    float aAspect = aBudPosAspect.w;
    vec3 aBloomPos = aBloomPosLayer.xyz;
    float aLayerIndex = aBloomPosLayer.w;
    vec3 aColor = aColorPart.rgb;
    float aPartType = aColorPart.w;
    vec3 aBudColor = aBudColorSeed.rgb;
    float aSeed = aBudColorSeed.w;
    float aGatherDelay = aTiming.x;
    float aRevealDelay = aTiming.y;

    float vCoord = mix(aUvRect.y, aUvRect.w, uv.y);
    vUv = vec2(mix(aUvRect.x, aUvRect.z, uv.x), vCoord);
    vUvFlip = vec2(mix(aUvRect.z, aUvRect.x, uv.x), vCoord);

    vColor = aColor;
    vBudColor = aBudColor;
    vLayerIndex = aLayerIndex;
    vPartType = aPartType;
    vSeed = aSeed;

    bool isBouquet = aPartType < 0.5;
    float gatherT = 1.0;
    float revealT = 0.0;

    if (isBouquet) {
      gatherT = quintic((uGatherProgress - aGatherDelay * 0.65) / 0.35);
      revealT = quintic((uRevealProgress - aRevealDelay * 0.68) / 0.32);
    } else {
      gatherT = quintic((uPetalProgress - aGatherDelay * 0.55) / 0.45);
      revealT = gatherT;
    }

    vGatherFactor = gatherT;
    vRevealFactor = revealT;

    vec3 targetPos = mix(aBudPos, aBloomPos, revealT);
    vec4 targetQuat = slerpQuat(aBudRot, aBloomRot, revealT);

    // Graceful floral swirl as phrases gather into the bouquet silhouette
    float swirlAngle = (1.0 - gatherT) * (1.3 + aSeed * 1.45);
    float cS = cos(swirlAngle);
    float sS = sin(swirlAngle);
    vec3 swirledScatter = vec3(
      aScatterPos.x * cS - aScatterPos.z * sS,
      aScatterPos.y + sin((1.0 - gatherT) * 3.14159) * (aSeed - 0.5) * 0.72,
      aScatterPos.x * sS + aScatterPos.z * cS
    );

    vec3 pos = mix(swirledScatter, targetPos, gatherT);
    vec4 scatterQuat = vec4(0.0, 0.0, sin((aSeed - 0.5) * 0.30), cos((aSeed - 0.5) * 0.30));
    vec4 quat = slerpQuat(scatterQuat, targetQuat, smoothstep(0.15, 0.96, gatherT));

    float liveAmp = smoothstep(0.45, 1.0, gatherT);
    if (isBouquet) {
      // Soft garden breeze across organza wrap & ribbons while hero roses/orchids stay serene
      float calmCenter = 1.0 - 0.65 * aLayerIndex;
      float ribbonBreeze = smoothstep(-0.2, -1.9, aBloomPos.y) * 0.022;
      float breath = sin(uTime * 1.0 + pos.y * 1.35 + aSeed * 4.5) * (0.010 * calmCenter + ribbonBreeze);
      pos.z += breath * liveAmp;
      pos.x += sin(uTime * 0.75 + pos.y * 1.2 + aSeed * 2.5) * ribbonBreeze * 0.85 * liveAmp;
      pos.y += cos(uTime * 0.82 + pos.x * 1.15 + aSeed * 3.0) * 0.004 * calmCenter * liveAmp;
    } else {
      // Floating pastel petals & blush-lilac halo drift
      bool isHalo = aLayerIndex > 0.5;
      if (isHalo) {
        float hAng = uTime * 0.065 + aSeed * 6.28318;
        pos.x += cos(hAng) * 0.16;
        pos.y += sin(hAng * 1.15) * 0.16;
        pos.z += sin(uTime * 0.55 + aSeed * 9.0) * 0.09;
      } else {
        float fallSpeed = 0.16 + aSeed * 0.20;
        float spanY = 8.8;
        pos.y = mod(pos.y - uTime * fallSpeed + 4.4, spanY) - 4.4;
        pos.x += sin(uTime * 0.48 + aSeed * 12.0 + pos.y * 0.35) * 0.24;
      }
    }

    float scatterScaleBoost = isBouquet ? mix(1.85, 1.0, gatherT) : mix(0.65, 1.0, gatherT);
    float qH = aQuadScale * scatterScaleBoost;
    float qW = qH * aAspect;

    vec3 localPos = vec3(position.x * qW, position.y * qH, 0.0);
    vec3 rotatedLocal = rotateByQuat(localPos, quat);
    vec3 worldPos = pos + rotatedLocal;

    vec3 worldNormal = normalize(rotateByQuat(vec3(0.0, 0.0, 1.0), quat));
    vWorldNormal = worldNormal;
    vWorldPos = worldPos;

    if (isBouquet) {
      vAlpha = smoothstep(0.02, 0.38, gatherT) * mix(0.76, 1.0, revealT);
    } else {
      bool isHalo = aLayerIndex > 0.5;
      float tw = 0.72 + 0.28 * sin(uTime * 1.1 + aSeed * 19.0);
      vAlpha = smoothstep(0.04, 0.48, gatherT) * (isHalo ? 0.28 : 0.36) * tw;
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
  }
`;

export const BOUQUET_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uTime;
  uniform float uMacroDim;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vRevealFactor;
  varying float vSeed;

  void main() {
    bool isBouquet = vPartType < 0.5;

    float mask = texture2D(uAtlas, gl_FrontFacing ? vUv : vUvFlip).a;
    if (mask < 0.08) discard;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 norm = gl_FrontFacing ? normalize(vWorldNormal) : -normalize(vWorldNormal);
    float ndv = abs(dot(norm, viewDir));
    float fresnel = pow(1.0 - ndv, 2.5);

    vec3 baseCol;
    if (isBouquet) {
      float matureBlend = smoothstep(0.05, 0.92, vRevealFactor);
      baseCol = mix(vBudColor, vColor, matureBlend);

      // Gentle pearl-blush rim sheen without clipping pastel pinks to white
      float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
      baseCol += vec3(0.055, 0.032, 0.048) * fresnel * (0.25 + 0.75 * lum);

      // Delicate dewdrop twinkle across orchids & outer petals
      float shimmer = sin(uTime * 1.45 + vSeed * 24.0 + vWorldPos.x * 1.8) * 0.5 + 0.5;
      baseCol += vec3(0.032, 0.020, 0.030) * pow(shimmer, 8.0) * (0.4 + 0.6 * lum);
    } else {
      baseCol = vColor * 0.88;
    }

    float camDist = length(cameraPosition - vWorldPos);
    float macroNearBoost = isBouquet ? (1.0 + 0.06 * (1.0 - smoothstep(0.4, 1.8, camDist))) : 1.0;
    float depthFalloff = isBouquet ? mix(1.0, smoothstep(7.5, 1.25, camDist) * 0.58 + 0.42, uMacroDim) : 1.0;
    float gatherGlow = isBouquet ? (1.0 - vGatherFactor) * 0.14 : 0.0;

    vec3 finalCol = baseCol * macroNearBoost * depthFalloff + baseCol * gatherGlow;

    float strokeAlpha = smoothstep(0.14, 0.54, mask);
    float outAlpha = strokeAlpha * vAlpha * (isBouquet ? 0.96 : 0.72);
    if (outAlpha < 0.02) discard;

    gl_FragColor = vec4(finalCol, outAlpha);
  }
`;

export function createBouquetMaterial(atlasTexture: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uTime: { value: 0 },
      uGatherProgress: { value: 0 },
      uPetalProgress: { value: 0 },
      uRevealProgress: { value: 0 },
      uMacroDim: { value: 0 },
    },
    vertexShader: BOUQUET_VERTEX_SHADER,
    fragmentShader: BOUQUET_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}
