import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'peach-buddy',
  component: 'Pane',
  requestId: 'peach-buddy',
  props: {
    title: 'Buddy',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the buddy reacts to a prompt, a failed tool and a finished turn', async ($, on) => {
  on('command.register', () => ({ value: { command: 'buddy' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  // Timers stay pending here, so the mood is read before any timer moves it on.
  on('clock.after', () => new Promise(() => {}))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('tool.call', () => ({ result: {}, isError: true }))
  on('turn.complete', () => ({ text: 'ok' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const label = async () => {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const t = (await ui.find({ type: 'Text', text: /\w/ }))?.text
    await ui.unmount()
    return t
  }

  await $.prompt.submit({ text: 'hi' })
  expect(await label()).toBe('Thinking...')
  await $.tool.call({ tool: 'Bash', command: 'false' })
  expect(await label()).toBe('Uh oh...')
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  expect(await label()).toBe('Yay, done!')
})
