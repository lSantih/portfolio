import * as THREE from 'three'

// Real folded leaf silhouettes, batched as one small reusable geometry. Unlike
// a displaced sphere these leave open space between the leaves and cast shadows
// with the same silhouette as the visible mesh. No external assets or textures.
function random(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296)
}

export function leafCluster(vine = false) {
  const r = random(vine ? 81 : 19)
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const up = new THREE.Vector3(0, 1, 0)
  const center = new THREE.Vector3(), normal = new THREE.Vector3(), along = new THREE.Vector3(), side = new THREE.Vector3()
  const v = new THREE.Vector3()
  const leaf = (length: number, width: number, bend: number) => {
    const start = positions.length / 3
    const shade = .55 + r() * .45
    const points = [[0, -0.5, 0], [-0.5, -0.13, 0], [-0.43, .24, 0], [0, .5, 0], [.43, .24, 0], [.5, -.13, 0], [0, 0, bend]]
    for (let j = 0; j < points.length; j++) {
      const [x, y, z] = points[j]
      v.copy(center).addScaledVector(side, x * width).addScaledVector(along, y * length).addScaledVector(normal, z * length)
      positions.push(v.x, v.y, v.z)
      const vein = j === 6 ? 1.08 : .88 + r() * .12
      colors.push(shade * vein * .91, shade * vein, shade * vein * .76)
    }
    for (let j = 0; j < 6; j++) indices.push(start + 6, start + j, start + (j + 1) % 6)
  }
  const count = vine ? 26 : 66
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, y = r() * 2 - 1
    const d = Math.sqrt(1 - y * y)
    const radius = .23 + .19 * Math.cbrt(r())
    if (vine) {
      const h = .48 - i / (count - 1) * .96
      const turn = i * 2.39996
      center.set(Math.cos(turn) * (.12 + r() * .15), h, Math.sin(turn) * (.12 + r() * .15))
      normal.set(Math.cos(turn), .25 + r() * .4, Math.sin(turn)).normalize()
    } else {
      center.set(Math.cos(a) * d * radius, y * radius, Math.sin(a) * d * radius)
      normal.copy(center).normalize().addScaledVector(up, .25 + r() * .6).normalize()
    }
    // An arbitrary tangent rotated around the leaf normal.
    along.set(r() - .5, r() - .5, r() - .5)
    along.addScaledVector(normal, -along.dot(normal)).normalize()
    if (along.lengthSq() < .01) along.set(1, 0, 0).cross(normal).normalize()
    side.crossVectors(along, normal).normalize()
    const len = vine ? .19 + r() * .09 : .14 + r() * .13
    leaf(len, len * (.42 + r() * .28), .09 + r() * .13)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

// Baked, tileable grain. Built once per material and sampled by the existing
// renderer; no additional network request and no procedural noise per pixel.
export function grainTexture(kind: 'timber' | 'concrete') {
  const size = 128, data = new Uint8Array(size * size * 4)
  const r = random(kind === 'timber' ? 51 : 91)
  const phase = Array.from({length: 6}, () => r() * Math.PI * 2)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2
    const n = kind === 'timber'
      ? .5 + .16 * Math.sin(u * 6 + .4 * Math.sin(v + phase[0])) + .10 * Math.sin(u * 13 + .5 * Math.sin(v * 2 + phase[1])) + .07 * Math.sin(u * 29 + .3 * Math.sin(v * 3)) + (r() - .5) * .11
      : .5 + .15 * Math.sin(u * 3 + phase[0]) * Math.cos(v * 4 + phase[1]) + .09 * Math.sin(u * 17 + phase[2]) * Math.sin(v * 13 + phase[3]) + (r() - .5) * .38
    const value = Math.round(THREE.MathUtils.clamp(n, 0, 1) * 255)
    const i = (y * size + x) * 4
    data[i] = data[i + 1] = data[i + 2] = value
    data[i + 3] = 255
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export function timberMaterial() {
  const grain = grainTexture('timber')
  // A light grayscale albedo retains the per-instance timber color.
  const src = grain.image.data as Uint8Array
  const data = new Uint8Array(src.length)
  for (let i = 0; i < src.length; i += 4) {
    data[i] = data[i+1] = data[i+2] = Math.round(183 + src[i] * .25)
    data[i+3] = 255
  }
  const albedo = new THREE.DataTexture(data, 128, 128, THREE.RGBAFormat)
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping
  albedo.minFilter = THREE.LinearMipmapLinearFilter
  albedo.magFilter = THREE.LinearFilter
  albedo.generateMipmaps = true
  albedo.colorSpace = THREE.SRGBColorSpace
  albedo.needsUpdate = true
  const m = new THREE.MeshStandardMaterial({ map: albedo, bumpMap: grain, bumpScale: .0018,
    roughness: .72, metalness: 0, envMapIntensity: .8, emissive: '#482711', emissiveIntensity: .16 })
  m.addEventListener('dispose', () => { grain.dispose(); albedo.dispose() })
  return m
}
