import type { ComponentType } from 'react'

type Vec3 = [number, number, number]

export type SceneDefinition = {
  Scene: ComponentType
  /** Seconds until the scene reaches its final state, before the shared hold/dissolve/loop. */
  duration: number
  /**
   * The camera eases from `from` to `to` over `duration`, looking at `target`.
   * Poses are framed for `aspect`; narrower canvases pull the camera back to keep the width.
   */
  camera: { from: Vec3; to: Vec3; target: Vec3; aspect: number }
}
