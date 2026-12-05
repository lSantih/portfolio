/**
 * Shared camera model for the hero city.
 *
 * The render is re-projected onto a mesh: every image point sits on its
 * original camera ray at a distance derived from the relative depth map, so
 * the resting view reproduces the source image exactly. The same functions
 * place the mesh vertices, the label anchors and the train, which keeps them
 * registered with each other.
 *
 * The depth is a monocular relative estimate, not metric: near/far are
 * artistic choices that set how much parallax the scene shows.
 */
export const CITY = {
  src: '/city/city-a.webp',
  depthSrc: '/city/city-depth-raw.webp',
  w: 1376,
  h: 768,
  fovY: 34,
  near: 6,
  far: 22,
  pivot: 11,
} as const

export const CITY_ASPECT = CITY.w / CITY.h

const TAN = Math.tan((CITY.fovY * Math.PI) / 360)

/** Relative depth (1 = near, 0 = far) to axial distance, interpolated in inverse depth. */
export function depthToZ(d: number) {
  return 1 / (1 / CITY.far + (1 / CITY.near - 1 / CITY.far) * d)
}

/** Image point (top-origin uv) at axial distance z, in source-camera space. */
export function unproject(u: number, v: number, z: number): [number, number, number] {
  return [(2 * u - 1) * TAN * CITY_ASPECT * z, (1 - 2 * v) * TAN * z, -z]
}

export type LabelDir = 'up' | 'right' | 'left'

export type CityLabel = {
  id: string
  caption: string
  title: string
  short: string
  href: string
  /** Anchor in source image pixels. */
  anchor: [number, number]
  dir: LabelDir
  compactDir: LabelDir
  len: number
}

export const CITY_LABELS: CityLabel[] = [
  {
    id: 'itba',
    caption: 'Formación',
    title: 'ITBA',
    short: 'ITBA',
    href: '#sobre-mi',
    anchor: [470, 198],
    dir: 'up',
    compactDir: 'up',
    len: 46,
  },
  {
    id: 'ciudad',
    caption: 'Ciudad',
    title: 'Buenos Aires',
    short: 'Buenos Aires',
    href: '#contacto',
    anchor: [1027, 138],
    dir: 'right',
    compactDir: 'left',
    len: 34,
  },
  {
    id: 'proyectos',
    caption: 'Proyectos',
    title: 'Webs y productos',
    short: 'Proyectos',
    href: '#proyectos',
    anchor: [1004, 374],
    dir: 'up',
    compactDir: 'up',
    len: 52,
  },
  {
    id: 'base',
    caption: 'Base',
    title: 'Ideas · Trabajo · Enfoque',
    short: 'Base',
    href: '#proceso',
    anchor: [322, 512],
    dir: 'up',
    compactDir: 'up',
    len: 38,
  },
  {
    id: 'automatizaciones',
    caption: 'Automatizaciones',
    title: 'IA · Procesos · Eficiencia',
    short: 'Automatizaciones',
    href: '#automatizaciones',
    anchor: [716, 466],
    dir: 'up',
    compactDir: 'up',
    len: 34,
  },
]

/** Centreline of the elevated railway, near to far, in source image pixels. */
export const TRAIN_PATH: [number, number][] = [
  [-70, 338],
  [0, 300],
  [75, 262],
  [150, 222],
  [225, 192],
  [300, 170],
  [375, 155],
  [450, 146],
  [525, 140],
  [606, 135],
]

/** Server tower: origin of the light pulses that travel along the streets. */
export const HUB: [number, number] = [717, 600]

/** Street-level points used to estimate the ground plane (the train's "up"). */
export const GROUND_SAMPLES: [number, number][] = [
  [560, 470],
  [870, 560],
  [596, 700],
  [520, 652],
  [1240, 505],
  [760, 352],
  [300, 692],
  [930, 602],
  [100, 560],
]
