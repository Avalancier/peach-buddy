import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const SITE = {
  plugin: 'peach-buddy',
  component: 'BesidePrompt',
  requestId: 'beside',
  surface: 'desktop',
  props: { maxColumns: 12, floatRows: 40, floatColumns: 120, isWorking: false, view: {} },
} as const

// Four lines of text with room to their right, and one across the whole width.
const TEXT = [
  { x: 10, y: 8, columns: 100, rows: 1 }, { x: 10, y: 16, columns: 50, rows: 1 },
  { x: 10, y: 24, columns: 70, rows: 1 }, { x: 10, y: 32, columns: 40, rows: 1 },
].map(b => ({ ...b, kind: 'conversation' as const }))

function engine(on: On) {
  on('command.register', () => ({ value: { command: 'buddy' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('tool.call', () => ({ result: {}, isError: true }))
  on('turn.complete', () => ({ text: 'ok' }))
  return mock.clock(on)
}

test('it roams the chat, follows the mood and can be dragged', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(SITE)
  await ui.resize({ columns: 120, rows: 40 })
  await ui.setBeneath(TEXT)
  const at = async () => {
    const root = (await ui.drawn({ in: 'roamer' })) as any
    const box = [root.children].flat(9).find((c: any) => c?.props)
    return { x: box.props.left as number, y: box.props.top as number }
  }

  const seen: { x: number; y: number }[] = []
  for (let i = 0; i < 400; i++) {
    await ui.advance(200)
    seen.push(await at())
  }
  for (const p of seen) {
    expect(p.x >= 0 && p.x <= 120 && p.y > 0 && p.y <= 40.1).toBe(true)
  }
  const spread = (ns: number[]) => Math.max(...ns) - Math.min(...ns)
  expect(spread(seen.map(p => p.x)) > 40).toBe(true)
  expect(spread(seen.map(p => p.y)) > 10).toBe(true)

  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await ui.advance(3000)
  const p = await at()
  await ui.pointer({ type: 'down', x: Math.floor(p.x), y: Math.floor(p.y - 2), button: 'left' })
  await ui.pointer({ type: 'move', x: 60, y: 12, button: 'left' })
  await ui.advance(100)
  const held = await at()
  expect(Math.abs(held.x - 60) < 2 && Math.abs(held.y - 14) < 2).toBe(true)
  await ui.pointer({ type: 'up', x: 60, y: 12, button: 'left' })
  await ui.advance(1500)
  expect((await at()).y > 15).toBe(true)
  await ui.unmount()
})

test('/buddy hides it and brings it back', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(SITE)
  expect(await ui.find({ type: 'Client' })).toBeDefined()
  await $.command.run({ command: 'buddy', args: '' })
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await $.command.run({ command: 'buddy', args: '' })
  expect(await ui.find({ type: 'Client' })).toBeDefined()
  await ui.unmount()
})
