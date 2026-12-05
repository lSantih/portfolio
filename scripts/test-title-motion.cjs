const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const source = fs.readFileSync(path.join(__dirname, '../components/motion/scroll-motion.tsx'), 'utf8')
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText

// Deterministic frame-by-frame exercise of the actual scroll engine, with a
// minimal DOM. This tests pacing, not visual fidelity or React integration.
const parent = { offsetTop: 0, clientTop: 0, offsetParent: null }
const elements = []
const listeners = new Map()
let frames = new Map(), next = 0, now = 0, cleanup
const media = { matches: false, addEventListener(_, fn) { this.change = fn }, removeEventListener() {} }
const window = { innerHeight: 800, scrollY: 0, matchMedia: () => media,
  addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: (name) => listeners.delete(name) }
function element(top, pace, spec = '0@1 0@0.2') {
  const values = new Map()
  const h = { offsetTop: top + 30, offsetHeight: 120, offsetParent: parent }
  const attrs = { 'data-motion': spec, ...(pace ? { 'data-motion-pace': String(pace) } : {}) }
  const e = { offsetTop: top, offsetHeight: 200, offsetParent: parent,
    querySelector: () => h, getAttribute: (name) => attrs[name] ?? null,
    style: { setProperty: (key,v) => values.set(key,v), removeProperty: (key) => values.delete(key) }, values }
  elements.push(e)
  return e
}
const title = element(1600, 2400)
const ordinary = element(1600, 0)
const document = { body: {}, documentElement: { scrollHeight: 7000 },
  querySelectorAll: (selector) => selector === '[data-motion]' ? elements : [] }
const exported = {}
vm.runInNewContext(js, { exports: exported, require: () => ({ useEffect: (fn) => { cleanup = fn() } }),
  document, window, ResizeObserver: class { observe() {} disconnect() {} },
  requestAnimationFrame: (fn) => { frames.set(++next,fn); return next },
  cancelAnimationFrame: (id) => frames.delete(id) })
exported.ScrollMotion()
const value = (el) => Number(el.values.get('--scroll'))
const advance = (ms) => {
  const limit = now + ms
  while (now < limit) {
    now += 1000 / 60
    const pending = frames; frames = new Map()
    for (const fn of pending.values()) fn(now)
  }
}
const scroll = (y) => { window.scrollY = y; listeners.get('scroll')?.() }
assert.equal(value(title), 0)
scroll(1440) // Full progress target, heading still comfortably visible.
advance(500)
assert.ok(value(title) > .18 && value(title) < .25, `title after 500ms: ${value(title)}`)
assert.ok(value(ordinary) > .9, `ordinary after 500ms: ${value(ordinary)}`)
advance(1000)
assert.ok(value(title) > .59 && value(title) < .67, `title after 1.5s: ${value(title)}`)
advance(1300)
assert.ok(value(title) > .97, `title after 2.8s: ${value(title)}`)
console.log('Fast wheel: heading completes gradually; normal track unchanged.')
scroll(0); advance(20); assert.equal(value(title), 0)
scroll(2500); advance(20); assert.equal(value(title), 1)
console.log('Skipped/offscreen heading synchronizes immediately.')
scroll(1120); advance(4500); assert.ok(Math.abs(value(title)-.5)<.001)
console.log('Mid-scroll target and reverse progress work.')
media.matches = true; media.change(); assert.equal(title.values.has('--scroll'), false)
assert.equal(frames.size, 0)
console.log('Reduced motion removes progress overrides and cancels frames.')
media.matches = false; media.change(); assert.ok(Math.abs(value(title)-.5)<.001)
cleanup(); assert.equal(title.values.has('--scroll'), false)
console.log('Reinitialization and cleanup pass.')
