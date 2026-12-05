const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const root = path.resolve(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'components/automations/loop-timing.ts'), 'utf8')
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const exportsObject = {}
new Function('exports', js)(exportsObject)
const { sampleLoop, RESULT_HOLD, LOOP_FADE } = exportsObject
for (const id of ['ventas', 'turnos', 'facturas', 'tickets', 'stock', 'contenido']) {
  const scene = fs.readFileSync(path.join(root, 'components/automations/scenes', id + '.tsx'), 'utf8')
  const duration = Number(scene.match(/duration:\s*([\d.]+)/)[1])
  const cycle = duration + RESULT_HOLD + LOOP_FADE
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${id}: ${a} != ${b}`)
  close(sampleLoop(0, duration).t, 0)
  close(sampleLoop(0, duration).alpha, 1)
  close(sampleLoop(duration / 2, duration).t, duration / 2)
  close(sampleLoop(duration + RESULT_HOLD / 2, duration).t, duration)
  close(sampleLoop(duration + RESULT_HOLD / 2, duration).alpha, 1)
  close(sampleLoop(duration + RESULT_HOLD + LOOP_FADE / 2, duration).alpha, 0.5)
  close(sampleLoop(cycle, duration).t, 0)
  close(sampleLoop(cycle, duration).alpha, 0)
  close(sampleLoop(cycle + LOOP_FADE / 2, duration).alpha, 0.5)
  close(sampleLoop(cycle + duration / 2, duration).t, duration / 2)
  for (let t = 0; t < cycle * 20; t += 1 / 60) {
    const result = sampleLoop(t, duration)
    assert.ok(result.t >= 0 && result.t <= duration && result.alpha >= 0 && result.alpha <= 1)
  }
  console.log(`${id}: OK (${duration}s + hold/dissolve, cycle ${cycle.toFixed(2)}s)`)
}
console.log('Six scene timing tests passed. These are pure timing tests, not a React/WebGL integration test.')
