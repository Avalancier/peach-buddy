import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Buddy, Mood } from '../types'

const MOVES = ['bounce', 'spin', 'sway', 'squish', 'jump']
const buddy = atom({ plugin: 'peach-buddy', key: 'buddy' } as const,
  { mood: 'idle', move: 'bounce', isOut: true } as Buddy, { shape: 'buddy-2' })

// Bumped on every mood change so an old timer cannot undo a newer mood.
let gen = 0

async function setMood($: EngineInterface, mood: Mood) {
  const g = ++gen
  await update($, buddy, b => {
    const rest = MOVES.filter(m => m !== b.move)
    return { ...b, mood, move: mood === 'dance' ? rest[Math.floor(Math.random() * rest.length)]! : b.move }
  })
  if (mood === 'dance' || mood === 'worried') $.clock.after(5000, () => { if (g === gen) void setMood($, 'idle') })
  if (mood === 'idle') $.clock.after(90_000, () => { if (g === gen) void setMood($, 'sleep') })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'buddy', description: 'Hide the peach buddy, or call it back' })
    void setMood($, 'idle')
    return next(e)
  })

  on('command.run', { command: 'buddy' }, async $ => {
    await update($, buddy, b => ({ ...b, isOut: !b.isOut }))
    return { text: (await read($, buddy)).isOut ? 'Peach buddy is back.' : 'Peach buddy is hiding. Type /buddy to call it back.' }
  })

  on('prompt.submit', async ($, e, next) => {
    await setMood($, 'thinking')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await setMood($, 'working')
    const r = await next(e)
    if (r.deny !== undefined || r.isError) await setMood($, 'worried')
    return r
  })

  on('turn.complete', async ($, e, next) => {
    // Subagents finish turns too; only the main conversation's end counts.
    if (e.agentId === undefined) {
      await setMood($, e.reason === 'answer' ? 'dance' : e.reason === 'aborted' ? 'idle' : 'worried')
    }
    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    if (e.data === 'pet' && (await read($, buddy)).mood === 'sleep') await setMood($, 'idle')
    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const b = await read($, buddy)
    if (!b.isOut) return next(e)
    if (e.surface === 'terminal') {
      const { Text } = $.ui.resolve(e)
      return e.props.maxColumns < 5 ? next(e) : <Text>(^_^)</Text>
    }
    const { Box, Client } = $.ui.resolve(e)
    const { floatColumns, floatRows, maxColumns } = e.props
    // No width of its own, so it takes no room; the roaming box covers the whole chat area.
    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={-maxColumns} width={floatColumns} height={floatRows}>
          <Client key="roamer" module="./roamer.tsx" props={b} width={floatColumns} height={floatRows} />
        </Box>
      </Box>
    )
  })
}
