import * as THREE from 'three'

/**
 * Shader refinements layered onto stock three.js materials through onBeforeCompile,
 * so lighting, fog, shadows and instancing keep working untouched. Every effect is
 * procedural and evaluated per fragment: no textures to load, no extra passes.
 */

const NOISE = /* glsl */ `
float itbaHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float itbaNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(itbaHash(i), itbaHash(i + vec3(1, 0, 0)), f.x), mix(itbaHash(i + vec3(0, 1, 0)), itbaHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(itbaHash(i + vec3(0, 0, 1)), itbaHash(i + vec3(1, 0, 1)), f.x), mix(itbaHash(i + vec3(0, 1, 1)), itbaHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float itbaFbm(vec3 p) {
  return 0.5 * itbaNoise(p) + 0.3 * itbaNoise(p * 2.03 + 7.1) + 0.2 * itbaNoise(p * 4.01 + 3.3);
}
`

const VARYINGS = /* glsl */ `
varying vec3 vItbaWorld;
varying vec3 vItbaN;
varying float vItbaSeed;
`

const WORLD_VERTEX = /* glsl */ `
#ifdef USE_INSTANCING
  vItbaWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  vItbaN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vItbaSeed = itbaHash(vec3(float(gl_InstanceID) * 0.618034, 3.7, 1.9));
#else
  vItbaWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vItbaN = normalize(mat3(modelMatrix) * normal);
  vItbaSeed = 0.5;
#endif
`

type Patch = {
  vertexHead?: string
  beginVertex?: string
  vertexBody?: string
  fragmentHead?: string
  color?: string
  roughness?: string
  normal?: string
  end?: string
}

function patch<M extends THREE.Material>(material: M, key: string, p: Patch): M {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}\n${NOISE}\n${p.vertexHead ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${p.beginVertex ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_VERTEX}\n${p.vertexBody ?? ''}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}\n${NOISE}\n${p.fragmentHead ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${p.color ?? ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${p.roughness ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${p.normal ?? ''}`)
      .replace('#include <dithering_fragment>', `${p.end ?? ''}\n#include <dithering_fragment>`)
  }
  // Closures share a source string, so each variant needs its own program key.
  material.customProgramCacheKey = () => `itba-${key}`
  return material
}

const f = (n: number) => n.toFixed(4)

/** Concrete, metal and columns: fine tonal mottling, weathering streaks, grounded base. */
export function surfaceMaterial(opts: {
  key: string
  roughness: number
  metalness: number
  variation: number
  scale: number
  roughVar: number
  streaks?: number
  envMapIntensity?: number
  /** Tonal spread between individual pieces, like panels from different batches. */
  pieceVar?: number
  /** Grime settling on upward-facing ledges. */
  dirt?: number
}) {
  const m = new THREE.MeshStandardMaterial({
    roughness: opts.roughness,
    metalness: opts.metalness,
    envMapIntensity: opts.envMapIntensity ?? 1,
  })
  return patch(m, opts.key, {
    color: /* glsl */ `
      float sN = itbaFbm(vItbaWorld * ${f(opts.scale)});
      float sFine = itbaNoise(vItbaWorld * ${f(opts.scale * 9)});
      diffuseColor.rgb *= ${f(1 - opts.variation)} + ${f(2 * opts.variation)} * (0.72 * sN + 0.28 * sFine);
      float sStreak = itbaNoise(vec3(vItbaWorld.x * 34.0, vItbaWorld.y * 0.9, vItbaWorld.z * 34.0));
      diffuseColor.rgb *= 1.0 - ${f(opts.streaks ?? 0)} * smoothstep(0.45, 1.0, sStreak);
      diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(0.0, 0.42, vItbaWorld.y));
      diffuseColor.rgb *= 1.0 + (vItbaSeed - 0.5) * ${f(opts.pieceVar ?? 0.1)};
      float sLedge = smoothstep(0.6, 1.0, vItbaN.y);
      diffuseColor.rgb *= 1.0 - ${f(opts.dirt ?? 0)} * sLedge * (0.55 + 0.45 * sN);
    `,
    roughness: /* glsl */ `roughnessFactor = clamp(roughnessFactor + (sN - 0.5) * ${f(opts.roughVar)} + sLedge * ${f((opts.dirt ?? 0) * 0.6)}, 0.04, 1.0);`,
  })
}

/**
 * Facade glass: clear when seen straight on, mirror-like at grazing angles, and each
 * pane slightly out of plane so reflections break up the way real curtain walls do.
 */
export function glassMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#26313d',
    roughness: 0.035,
    metalness: 0.0,
    ior: 1.52,
    specularIntensity: 1,
    envMapIntensity: 2.4,
    transparent: true,
    depthWrite: false,
  })
  return patch(m, 'glass', {
    normal: /* glsl */ `
      vec3 paneId = floor(vec3(vItbaWorld.x / 0.24, (vItbaWorld.y - 0.02) / 0.34, vItbaWorld.z / 0.24));
      vec3 paneJitter = vec3(itbaHash(paneId), itbaHash(paneId + 17.3), itbaHash(paneId + 41.9)) - 0.5;
      normal = normalize(normal + paneJitter * 0.075);
    `,
    end: /* glsl */ `
      float glassFr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.5);
      float glassLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      gl_FragColor.a = clamp(0.1 + glassFr * 0.72 + glassLum * 0.9, 0.0, 0.94);
    `,
  })
}

/**
 * Interior mapping: each lit window panel ray-traces a small virtual office behind
 * the glass (ceiling fixtures, back wall, furniture, blinds) using only its own
 * instance transform, so the facade reads as inhabited depth instead of flat color.
 */
export function roomMaterial() {
  const m = new THREE.MeshBasicMaterial()
  return patch(m, 'rooms', {
    vertexHead: /* glsl */ `
      varying vec2 vRoomUv;
      varying vec3 vRoomRay;
      varying float vRoomSeed;
      varying float vRoomFace;
      varying vec2 vRoomSize;
    `,
    vertexBody: /* glsl */ `
      #ifdef USE_INSTANCING
        mat4 roomM = modelMatrix * instanceMatrix;
      #else
        mat4 roomM = modelMatrix;
      #endif
      vec3 roomC = roomM[3].xyz;
      vec3 roomS = vec3(length(roomM[0].xyz), length(roomM[1].xyz), length(roomM[2].xyz));
      bool roomThinX = roomS.x < roomS.z;
      vec3 roomAxis = roomThinX ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
      float roomSide = dot(normal, roomAxis);
      vRoomFace = step(0.5, abs(roomSide));
      vec3 roomN = roomAxis * sign(roomSide + 1e-4);
      vec3 roomT = vec3(-roomN.z, 0.0, roomN.x);
      float roomW = roomThinX ? roomS.z : roomS.x;
      vec3 roomLocal = vItbaWorld - roomC;
      vRoomUv = vec2(dot(roomLocal, roomT) / roomW, roomLocal.y / roomS.y) + 0.5;
      vec3 roomV = vItbaWorld - cameraPosition;
      vRoomRay = vec3(dot(roomV, roomT) / roomW, roomV.y / roomS.y, dot(roomV, -roomN) / 0.34);
      vRoomSeed = itbaHash(roomC * 7.13 + 0.5);
      vRoomSize = vec2(roomW, roomS.y);
    `,
    fragmentHead: /* glsl */ `
      varying vec2 vRoomUv;
      varying vec3 vRoomRay;
      varying float vRoomSeed;
      varying float vRoomFace;
      varying vec2 vRoomSize;

      vec3 itbaRoom(vec2 uv, vec3 rd, vec3 L, float seed) {
        float I = max(L.r, max(L.g, L.b));
        vec3 ro = vec3(uv, 0.0);
        vec3 safeRd = mix(vec3(-1.0), vec3(1.0), step(0.0, rd)) * max(abs(rd), vec3(0.0001));
        vec3 k = (step(0.0, safeRd) - ro) / safeRd;
        float t = min(min(k.x, k.y), k.z);
        vec3 p = ro + rd * t;
        float warm = smoothstep(0.04, 0.3, L.r);
        vec3 fixture = mix(L, vec3(I), 0.45) * 3.2 * warm;
        vec3 c;
        if (t == k.z) {
          float wall = 0.5 + 0.4 * p.y;
          float bay = floor(p.x * 3.0 + seed * 11.0);
          float desk = step(0.42, itbaHash(vec3(bay, seed * 31.0, 2.0)));
          if (p.y < 0.34) wall = mix(wall, 0.16, desk * (1.0 - smoothstep(0.3, 0.34, p.y)));
          float monitor = desk * step(0.34, p.y) * step(p.y, 0.44) * step(0.25, fract(p.x * 3.0 + seed * 11.0)) * step(fract(p.x * 3.0 + seed * 11.0), 0.55);
          float part = fract(seed * 5.3);
          wall *= mix(0.35, 1.0, smoothstep(0.0, 0.025, abs(p.x - part)));
          // Light pools under the fixtures rather than an evenly painted wall.
          float pool = 0.7 + 0.55 * exp(-pow((p.x - fract(seed * 2.9) * 0.6 - 0.2) * 2.6, 2.0)) * smoothstep(0.05, 0.95, p.y);
          c = L * wall * 1.2 * pool + vec3(0.22, 0.32, 0.46) * monitor * 0.55 * (0.3 + I);
          // Someone still working: a seated silhouette against the lit wall.
          float who = step(0.6, fract(seed * 23.1)) * warm;
          float px = 0.2 + fract(seed * 41.3) * 0.6;
          float torso = step(abs(p.x - px) * vRoomSize.x, 0.022) * step(0.26, p.y) * step(p.y, 0.6);
          float head = step(length(vec2((p.x - px) * vRoomSize.x, (p.y - 0.68) * vRoomSize.y)), 0.012);
          c *= 1.0 - 0.78 * who * max(torso, head);
        } else if (t == k.y) {
          if (rd.y > 0.0) {
            float rows = (1.0 - smoothstep(0.0, 0.05, abs(p.z - 0.32))) + (1.0 - smoothstep(0.0, 0.05, abs(p.z - 0.74)));
            float breaks = step(0.16, fract(p.x * 1.6 + seed * 3.0));
            c = L * 0.3 + fixture * rows * breaks;
          } else {
            c = L * 0.15 * (0.6 + 0.4 * (1.0 - p.z));
            c += fixture * 0.035 * (1.0 - smoothstep(0.0, 0.35, abs(p.z - 0.5)));
          }
        } else {
          c = L * (0.3 + 0.28 * p.y);
        }
        c *= mix(1.0, 0.72, p.z);
        c += vec3(0.0035, 0.0042, 0.006);

        float blindOn = step(0.58, fract(seed * 13.7));
        float blindDrop = (0.12 + fract(seed * 31.1) * 0.8) * blindOn;
        if (uv.y > 1.0 - blindDrop) {
          float slat = 0.72 + 0.28 * smoothstep(0.25, 0.55, fract(uv.y * vRoomSize.y * 95.0));
          c = L * 0.42 * slat + vec3(0.003);
        }
        float frame = smoothstep(0.0, 0.035, uv.x) * (1.0 - smoothstep(0.965, 1.0, uv.x)) * smoothstep(0.0, 0.05, uv.y) * (1.0 - smoothstep(0.95, 1.0, uv.y));
        float mullion = smoothstep(0.0, 0.012, abs(uv.x - 0.5)) ;
        return c * mix(0.08, 1.0, frame * mix(1.0, mullion, step(0.5, fract(seed * 7.7))));
      }
    `,
    color: /* glsl */ `
      vec3 roomRd = vRoomRay;
      roomRd.z = max(roomRd.z, 1e-3);
      vec3 roomL = diffuseColor.rgb;
      diffuseColor.rgb = vRoomFace > 0.5 ? itbaRoom(clamp(vRoomUv, 0.0, 1.0), roomRd, roomL, vRoomSeed) : roomL * 0.08;
    `,
  })
}

/** Lobby glow pieces (timber slats, pendants, floor): lit from above with grain. */
export function glowMaterial() {
  const m = new THREE.MeshBasicMaterial()
  return patch(m, 'glow', {
    color: /* glsl */ `
      float grain = itbaFbm(vec3(vItbaWorld.x * 70.0, vItbaWorld.y * 3.5, vItbaWorld.z * 70.0));
      diffuseColor.rgb *= mix(0.5, 1.2, smoothstep(0.0, 1.35, vItbaWorld.y)) * (0.84 + 0.3 * grain);
    `,
  })
}

/**
 * Displaced, leafy clumps with a lighter, yellower lit side and dark interior. Noise
 * cutouts eat into the silhouette so each clump reads as foliage, not a solid blob.
 */
export function foliageMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, flatShading: true, envMapIntensity: 0.5, side: THREE.DoubleSide })
  return patch(m, 'foliage', {
    normal: /* glsl */ `
      float leafFacing = abs(dot(normal, normalize(vViewPosition)));
      float leafCut = itbaNoise(vItbaWorld * 24.0 + vItbaSeed * 13.0);
      if (leafCut > 0.28 + 0.78 * leafFacing) discard;
      if (!gl_FrontFacing) diffuseColor.rgb *= 0.4;
    `,
    beginVertex: /* glsl */ `
      #ifdef USE_INSTANCING
        vec3 leafW = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
      #else
        vec3 leafW = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif
      transformed += normal * (itbaFbm(leafW * 11.0) - 0.5) * 0.62;
    `,
    color: /* glsl */ `
      float leaf = itbaFbm(vItbaWorld * 42.0);
      float clump = itbaFbm(vItbaWorld * 6.0);
      diffuseColor.rgb *= mix(0.42, 1.4, leaf) * mix(0.75, 1.2, clump);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.12, 0.7), smoothstep(0.55, 0.85, clump));
      diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.45, vItbaWorld.y));
    `,
  })
}

/** Wet stone plaza: dielectric, with puddles that mirror the night sky and contact darkening. */
export function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.5, metalness: 0, envMapIntensity: 1.3 })
  return patch(m, 'ground', {
    color: /* glsl */ `
      float gN = itbaFbm(vec3(vItbaWorld.xz * 0.5, 0.0));
      float puddle = smoothstep(0.5, 0.64, gN);
      diffuseColor.rgb *= mix(1.0, 0.5, puddle) * (0.82 + 0.36 * itbaNoise(vec3(vItbaWorld.xz * 5.0, 1.0)));
      vec2 gq = abs(vItbaWorld.xz - vec2(2.3, 0.7)) - vec2(4.4, 2.85);
      float gD = length(max(gq, 0.0)) + min(max(gq.x, gq.y), 0.0);
      diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(-0.3, 1.8, gD));
    `,
    roughness: /* glsl */ `roughnessFactor = mix(0.58, 0.06, puddle);`,
  })
}
