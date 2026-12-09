import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Buddy, Mood } from '../types'
import { spriteSvg } from './sprite'

const PANE = 'peach-buddy'
const MOVES = ['bounce', 'spin', 'sway', 'squish', 'jump']
const LABEL: Record<Mood, string> = {
  idle: 'Hi!', thinking: 'Thinking...', working: 'Busy busy!',
  worried: 'Uh oh...', dance: 'Yay, done!', sleep: 'Zzz...',
}
const buddy = atom({ plugin: 'peach-buddy', key: 'buddy' } as const,
  { mood: 'idle', move: 'bounce', hearts: 0 } as Buddy, { shape: 'buddy-1' })

// Bumped on every mood change so an old timer cannot undo a newer mood.
let gen = 0


async function setMood($: EngineInterface, mood: Mood) {
  const now = await read($, buddy)
  if (now.mood === mood && mood !== 'dance') return
  const g = ++gen
  let move = now.move
  if (mood === 'dance') {
    const rest = MOVES.filter(m => m !== now.move)
    move = rest[Math.floor(Math.random() * rest.length)]
  }
  await update($, buddy, b => ({ ...b, mood, move }))
  if (mood === 'dance') $.clock.after(5000, () => { if (g === gen) void setMood($, 'idle') })
  if (mood === 'idle') $.clock.after(90_000, () => { if (g === gen) void setMood($, 'sleep') })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'buddy', description: 'Show the peach buddy' })
    void $.ui.open({ id: PANE, title: 'Buddy', placement: 'widget' })
    void setMood($, 'idle')
    return next(e)
  })

  on('command.run', { command: 'buddy' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Buddy', placement: 'widget' })
    return { text: 'Peach buddy is here.' }
  })

  on('prompt.submit', async ($, e, next) => {
    await setMood($, 'thinking')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await setMood($, 'working')
    const r = await next(e)
    if ('deny' in r && r.deny !== undefined || r.isError) await setMood($, 'worried')
    return r
  })

  on('turn.complete', async ($, e, next) => {
    // Subagents finish turns too; only the main conversation's end counts.
    if (e.agentId === undefined) {
      await setMood($, e.reason === 'answer' ? 'dance' : e.reason === 'aborted' ? 'idle' : 'worried')
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const b = await read($, buddy)
    const pet = () => update($, buddy, x => ({ ...x, hearts: x.hearts + 1, mood: x.mood === 'sleep' ? 'idle' : x.mood }))

    return (
      <Box flexDirection="column" alignItems="center">
        {'Svg' in ui
          ? <ui.Svg source={spriteSvg(b)} alt={`Peach buddy: ${LABEL[b.mood]}`} isInteractive />
          : <Text>(^_^)</Text>}
        <Text dimColor>{LABEL[b.mood]}</Text>
        <Box flexDirection="row" gap={1}>
          <Button key="dance" label="Dance" onPress={() => setMood($, 'dance')} />
          <Button key="pet" label="Pet" onPress={pet} />
        </Box>
      </Box>
    )
  })
}
