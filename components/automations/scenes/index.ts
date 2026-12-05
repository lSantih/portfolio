import type { SceneDefinition } from './types'
import { contenido } from './contenido'
import { facturas } from './facturas'
import { stock } from './stock'
import { tickets } from './tickets'
import { turnos } from './turnos'
import { ventas } from './ventas'

/**
 * 3D scenes by automation id (see `automations` in lib/site.ts).
 * A case without an entry here shows its static poster instead.
 */
export const scenes: Record<string, SceneDefinition> = {
  ventas,
  turnos,
  facturas,
  tickets,
  stock,
  contenido,
}
