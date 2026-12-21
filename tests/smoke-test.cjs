// Smoke test for the client bundle wiring without a DSH host.
const fs = require('fs')
const vm = require('vm')
const path = require('path')

const file = path.join(__dirname, '..', 'lib', 'client.js')
const captured = { id: null, spec: null, component: null }
const sandbox = {
  console,
  document: {
    getElementById: () => null,
    createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }),
    head: { appendChild() {} },
  },
  window: {
    __ModuleLoader__: {
      load(entry) {
        captured.id = entry.id
        const require = (name) => name === 'react'
          ? { createElement: () => ({}), useState: () => [], useEffect: () => undefined }
          : {}
        captured.exports = entry.factory(require)
      },
    },
  },
}
vm.createContext(sandbox)
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox)

function assert(condition, message) {
  if (!condition) throw new Error(message)
  console.log('ok -', message)
}

assert(captured.id === '@quyue1541/dsh-task-pulse', 'bundle id')
assert(clientRequiresPrimitivesClient(fs.readFileSync(path.join(__dirname, '..', 'lib', 'client.js'), 'utf8')), 'uses DSH 0.3 client primitives entry')

function clientRequiresPrimitivesClient(source) {
  return source.includes('require("@deepseek-ai/dsh-client-ui-primitives/client")')
}
assert(typeof captured.exports.apply === 'function', 'exports.apply is a function')
assert(Array.isArray(captured.exports.inject), 'exports.inject is an array')

captured.exports.apply({
  effect(fn) { return fn() },
  sidebarRightTabs: { register() { return () => {} } },
  slots: {
    inject(name, register) {
      assert(name === 'conversation.input.dock' || name === 'sidebar.right.tab.guide.actions', 'slot name')
      register()
    },
    register(spec, component) {
      if (spec.name === 'conversation.input.dock') {
        captured.spec = spec
        captured.component = component
      }
    },
  },
})
assert(captured.spec.name === 'conversation.input.dock', 'registers on composer input dock')
assert(captured.spec.id === 'task-pulse-card', 'slot entry id')
assert(captured.spec.order === 1, 'slot order after native todo (0)')
assert(typeof captured.component === 'function', 'slot component is a function')

assert(typeof captured.exports.__selectTask === 'function', 'selectTask is exposed for tests')
const clientSource = fs.readFileSync(file, 'utf8')
assert(clientSource.includes('const task = selectTask(snapshot && snapshot.state, sessionId, sessionUpdatedAt)'), 'component computes task before rendering')
const state = {
  projects: [{
    id: 'sess-1',
    runs: [
      { id: 'old', startedAt: '2026-01-01T00:00:00+08:00', status: 'completed' },
      { id: 'new', startedAt: '2026-01-01T00:10:00+08:00', status: 'running' },
    ],
  }],
}
const before = Date.parse('2026-01-01T00:05:00+08:00')
const after = Date.parse('2026-01-01T00:15:00+08:00')
assert(captured.exports.__selectTask(state, 'sess-1', before).id === 'new', 'selects latest task before next prompt')
assert(captured.exports.__selectTask(state, 'sess-1', after) === null, 'hides task after new prompt')
assert(captured.exports.__selectTask(state, 'other', before) === null, 'hides other sessions')
const continuedState = {
  projects: [{
    id: 'sess-3',
    runs: [{ id: 'continued', startedAt: '2026-01-01T00:00:00+08:00', updatedAt: '2026-01-01T00:10:00+08:00', status: 'running' }],
  }],
}
assert(captured.exports.__selectTask(continuedState, 'sess-3', before).id === 'continued', 'continued task stays visible by activity time')
assert(captured.exports.__selectTask(continuedState, 'sess-3', after) === null, 'next prompt hides continued task')
const projectState = {
  projects: [{
    id: 'sess-2',
    localProjects: [{ id: 'p1', name: 'P1', current: true }],
    runs: [
      { id: 'p1-old', startedAt: '2026-01-01T00:00:00+08:00', status: 'completed', localProjectId: 'p2' },
      { id: 'p2-new', startedAt: '2026-01-01T00:10:00+08:00', status: 'completed', localProjectId: 'p2' },
    ],
  }],
}
assert(captured.exports.__selectTask(projectState, 'sess-2', before).id === 'p2-new', 'v2: latest session task wins regardless of current project')
assert(captured.exports.__selectTask(projectState, 'sess-2', after) === null, 'v2: next prompt hides task')
console.log('client bundle smoke test passed')
