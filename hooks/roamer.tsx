import type { Beneath, ClientModule } from 'claude-code'

import type { Buddy } from '../types'
import { ARM, BACKING, BODY, CHEEKS, DOT, DROP, EYES, FOOT, GROUND, HEART, LEAF, MID, MOUTH, ZED } from './art'
import type { Run } from './art'

// One art pixel in character cells, which are about twice as tall as they are wide.
const PW = 0.36
const PH = 0.17
const HALF = 4.7
const TALL = GROUND * PH
const DT = 1 / 60
const GRAVITY = 90
const { PI, abs, cos, max, min, random, sin } = Math
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v))

type Spot = { x: number; y: number }
type Sim = Spot & {
  t: number; act: 'stand' | 'walk' | 'jump' | 'fall' | 'held'
  vy: number; face: number; rest: number; to: Spot; from: Spot; jumpT: number; jumpFor: number
  mood: string; move: string; moodT: number; landT: number; petT: number
  grab: Spot & { moved: boolean }; hearts: (Spot & { age: number })[]
}
type World = { columns: number; rows: number; beneath: readonly Beneath[] }

const PACE: Record<string, { speed: number; rest: [number, number] }> = {
  idle: { speed: 9, rest: [2, 6] },
  thinking: { speed: 6, rest: [1.5, 3] },
  working: { speed: 16, rest: [0.3, 1.2] },
}

const isFree = (w: World, x: number, y: number) =>
  x >= HALF && x <= w.columns - HALF && y >= TALL && y <= w.rows + 0.01 &&
  !w.beneath.some(b => x + HALF > b.x && x - HALF < b.x + b.columns && y - 0.15 > b.y && y - TALL < b.y + b.rows)

// The top edge under the feet, no higher than `y`: a line of text, a box, or the floor.
const groundBelow = (w: World, x: number, y: number) =>
  w.beneath.reduce((g, b) => (x > b.x - 1 && x < b.x + b.columns + 1 && b.y >= y && b.y < g ? b.y : g), w.rows)

// Somewhere to go that covers no text; with no such place, the bottom right corner.
function pickSpot(w: World): Spot {
  for (let i = 0; i < 40; i++) {
    const b = random() < 0.35 ? undefined : w.beneath[(random() * w.beneath.length) | 0]
    const x = b ? b.x + random() * b.columns : random() * w.columns
    const y = b ? b.y : w.rows
    if (isFree(w, x, y)) return { x, y }
  }
  return { x: max(HALF, w.columns - HALF), y: w.rows }
}

function step(s: Sim, w: World) {
  s.t += DT
  s.hearts = s.hearts.filter(h => (h.age += DT) < 1.4)
  if (s.act === 'held') return

  if (s.act === 'jump') {
    s.jumpT = min(1, s.jumpT + DT / s.jumpFor)
    const k = s.jumpT
    const lift = 2.5 + abs(s.to.x - s.from.x) * 0.05
    s.x = s.from.x + (s.to.x - s.from.x) * k
    s.y = max(TALL, s.from.y + (s.to.y - s.from.y) * k - lift * 4 * k * (1 - k))
    // The text may have scrolled away meanwhile: what is under the feet now decides.
    if (k === 1) { s.act = 'fall'; s.vy = 0 }
    return
  }
  s.x = clamp(s.x, HALF, max(HALF, w.columns - HALF))
  const ground = groundBelow(w, s.x, s.y - 0.4)
  if (s.act === 'fall') {
    s.vy += GRAVITY * DT
    s.y += s.vy * DT
    if (s.y >= ground) { s.y = ground; s.act = 'stand'; s.landT = s.t; s.vy = 0 }
    return
  }
  if (abs(ground - s.y) > 0.4) { s.act = 'fall'; s.vy = 0; return }
  s.y = ground

  const pace = PACE[s.mood]
  if (s.act === 'walk') {
    const left = s.to.x - s.x
    const stride = (pace?.speed ?? 8) * DT
    if (!pace || abs(left) <= stride) s.act = 'stand'
    else s.x += Math.sign(left) * stride
    return
  }
  // Even asleep it moves off text it covers, so nothing stays unreadable.
  const isCovering = !isFree(w, s.x, s.y)
  if (!pace && !(isCovering && s.mood === 'sleep')) return
  s.rest = (isCovering ? min(s.rest, 0.8) : s.rest) - DT
  if (s.rest > 0) return
  const [lo, hi] = pace?.rest ?? [2, 4]
  s.rest = lo + random() * (hi - lo)
  s.to = pickSpot(w)
  const far = abs(s.to.x - s.x)
  if (far < 1 && abs(s.to.y - s.y) < 0.4) { s.rest = 3; return }
  s.face = Math.sign(s.to.x - s.x) || 1
  if (abs(s.to.y - s.y) < 0.1 && far < 45) { s.act = 'walk'; return }
  s.from = { x: s.x, y: s.y }
  s.jumpT = 0
  s.jumpFor = min(1.3, 0.55 + far * 0.01)
  s.act = 'jump'
}

type Pose = { dx: number; dy: number; sx: number; sy: number; armL: number; armR: number; footL: number; footR: number }

function pose(s: Sim): Pose {
  const p: Pose = { dx: 0, dy: 0, sx: 1, sy: 1, armL: 0, armR: 0, footL: 0, footR: 0 }
  const t = s.t - s.moodT
  if (s.act === 'held') {
    const swing = sin(s.t * 9)
    return { ...p, sy: 1.06, sx: 0.96, armL: 1, armR: 1, footL: swing, footR: -swing }
  }
  if (s.act === 'jump' || s.act === 'fall') return { ...p, sy: 1.08, sx: 0.94, armL: 1, armR: 1, footL: -1, footR: -1 }
  if (s.act === 'walk') {
    const a = s.t * (PACE[s.mood]?.speed ?? 8) * 1.3
    return { ...p, dy: -abs(sin(a)) * 0.22, armL: max(0, sin(a)) * 0.5, armR: max(0, -sin(a)) * 0.5, footL: max(0, sin(a)) * 2, footR: max(0, -sin(a)) * 2 }
  }
  const land = s.t - s.landT
  if (land < 0.25) { const q = sin((land / 0.25) * PI); return { ...p, sy: 1 - q * 0.2, sx: 1 + q * 0.14 } }
  if (s.mood === 'worried') return { ...p, dx: sin(s.t * 45) * 0.18, armL: 1, armR: 1 }
  if (s.mood === 'dance') {
    const beat = sin(t * PI * 4)
    const up = abs(sin(t * PI * 2.2))
    if (s.move === 'bounce') return { ...p, dy: -up * 1.6, sy: 1 - (1 - up) ** 5 * 0.18, sx: 1 + (1 - up) ** 5 * 0.14, armL: up, armR: up }
    if (s.move === 'spin') return { ...p, sx: cos(t * PI * 2), dy: -abs(sin(t * PI * 2)) * 0.5, armL: 1, armR: 1 }
    if (s.move === 'sway') return { ...p, dx: sin(t * PI * 1.6) * 3, dy: -abs(beat) * 0.3, armL: 0.5 + beat / 2, armR: 0.5 - beat / 2, footL: max(0, beat), footR: max(0, -beat) }
    if (s.move === 'squish') return { ...p, sy: 1 + beat * 0.16, sx: 1 - beat * 0.13, armL: 0.5 + beat / 2, armR: 0.5 + beat / 2 }
    const u = (t % 1.1) / 1.1
    const air = u > 0.2 && u < 0.8 ? sin(((u - 0.2) / 0.6) * PI) : 0
    const crouch = u <= 0.2 ? sin((u / 0.2) * PI) : 0
    return { ...p, dy: -air * 2.8, sy: 1 - crouch * 0.24 + air * 0.08, sx: 1 + crouch * 0.16 - air * 0.05, armL: air, armR: air, footL: -air, footR: -air }
  }
  const slow = sin(s.t * (s.mood === 'sleep' ? 1.6 : 2.6))
  return { ...p, sy: 1 + slow * 0.025, sx: 1 - slow * 0.015 }
}

const roamer: ClientModule<Buddy, { s: Sim }> = (props, surface) => {
  const { Box } = surface.elements
  if (surface.state === undefined) {
    const at = { x: -1, y: TALL }
    const s: Sim = {
      ...at, t: 0, act: 'fall', vy: 0, face: 1, rest: 2, to: at, from: at, jumpT: 0, jumpFor: 1,
      mood: props.mood, move: props.move, moodT: 0, landT: -9, petT: -9,
      grab: { ...at, moved: false }, hearts: [],
    }
    surface.setState({ s })
    let ticks = 0
    surface.every(1000 / 60, () => {
      if (surface.columns === 0 || !surface.isWindowFocused && s.act === 'stand') return
      if (s.x < 0) s.x = surface.columns - HALF * 1.5
      if (surface.isMotionReduced) {
        const x = surface.columns - HALF
        if (s.x === x && s.y === surface.rows && s.act === 'stand') return
        Object.assign(s, { x, y: surface.rows, act: 'stand', landT: -9 })
      } else step(s, surface)
      // Standing still needs few frames; anything that moves gets every one.
      const isCalm = s.act === 'stand' && s.mood !== 'dance' && s.mood !== 'worried' && s.hearts.length === 0 && s.t - s.landT > 0.3
      if (!isCalm || ++ticks % 4 === 0) surface.setState({ s })
    })
    surface.onPointer(e => {
      const x = e.fine?.x ?? e.x + 0.5
      const y = e.fine?.y ?? e.y + 0.5
      if (e.type === 'down' && abs(x - s.x) < HALF && y > s.y - TALL && y < s.y + 0.3) {
        s.act = 'held'
        s.grab = { x: s.x - x, y: s.y - y, moved: false }
      } else if (e.type === 'move' && s.act === 'held') {
        const nx = clamp(x + s.grab.x, HALF, max(HALF, surface.columns - HALF))
        const ny = clamp(y + s.grab.y, TALL, surface.rows)
        if (abs(nx - s.x) + abs(ny - s.y) > 0.6) s.grab.moved = true
        if (s.grab.moved) { s.x = nx; s.y = ny }
      } else if (e.type === 'up' && s.act === 'held') {
        s.act = 'fall'
        s.vy = 0
        s.rest = 4
        if (!s.grab.moved) {
          s.petT = s.t
          for (const dx of [-3, 0, 3]) s.hearts.push({ x: s.x + dx, y: s.y - TALL - (dx === 0 ? 0.8 : 0), age: 0 })
          surface.post('pet')
        }
      }
    })
    return <Box />
  }

  const { s } = surface.state
  if (s.mood !== props.mood || s.move !== props.move) {
    s.mood = props.mood
    s.move = props.move
    s.moodT = s.t
    if (s.act === 'stand') s.rest = min(s.rest, 1)
  }
  if (s.x < 0) return <Box />

  const p = pose(s)
  const n = (v: number) => Math.round(v * 1000) / 1000
  const draw = (runs: Run[], ox = 0, oy = 0, grow = 0) => runs.map(r => {
    const a = (r.x + ox - MID) * PW * p.sx
    const b = (r.x + r.w + ox - MID) * PW * p.sx
    // A sliver of overlap downwards hides seams between rows at part-pixel places.
    return <Box position="absolute" left={n(min(a, b) - grow * PW)} top={n((r.y + oy - grow - GROUND) * PH * p.sy)}
      width={n(abs(b - a) + 0.03 + grow * 2 * PW)} height={n((r.h + grow * 2) * PH * p.sy + 0.015)} backgroundColor={r.c} />
  })
  const plain = (runs: Run[], x: number, y: number, size = 1) => runs.map(r => (
    <Box position="absolute" left={n(x + r.x * PW * size)} top={n(y + r.y * PH * size)}
      width={n(r.w * PW * size + 0.03)} height={n(r.h * PH * size + 0.015)} backgroundColor={r.c} />
  ))

  const isGlad = s.mood === 'dance' || s.t - s.petT < 1.4
  const isAsleep = s.mood === 'sleep' && s.act === 'stand' && !isGlad
  const isAloft = s.act === 'held' || s.act === 'jump' || s.act === 'fall'
  const eyes = isAsleep || (!isAloft && s.t % 3.7 < 0.13) ? EYES.shut : isGlad ? EYES.happy : EYES.open
  const mouth = s.mood === 'worried' ? MOUTH.wobble : isGlad || isAloft || s.mood === 'working' ? MOUTH.open : MOUTH.smile
  const look = s.act === 'walk' || s.act === 'jump' ? s.face * 1.5 : 0
  const top = -TALL - 1
  return (
    <Box>
      <Box position="absolute" left={n(s.x + p.dx)} top={n(s.y + p.dy)} width={0} height={0}>
        {draw(FOOT, 6 + look / 2, 24 - p.footL)}
        {draw(FOOT, 15 + look / 2, 24 - p.footR)}
        {draw(ARM, 0, 16 - p.armL * 6)}
        {draw(ARM, 22, 16 - p.armR * 6)}
        {draw(BACKING, 0, 0, 0.4)}
        {draw(BODY)}
        {draw(LEAF, -look / 3, p.dy * 0.4)}
        {draw(CHEEKS, look)}
        {draw(eyes, look)}
        {draw(mouth, look)}
        {s.mood === 'worried' && plain(DROP, 3, -TALL + 0.6 + (s.t % 1) * 1.2)}
        {s.mood === 'thinking' && [0, 1, 2].map(i => plain(DOT, -1.8 + i * 1.4, top + 0.6 - max(0, sin(s.t * 5 - i)) * 0.35))}
        {isAsleep && [0, 1].map(i => { const k = (s.t / 3 + i / 2) % 1; return plain(ZED, 2.5 + k * 2, top + 1.4 - k * 1.6, 0.6 + k * 0.4) })}
      </Box>
      {s.hearts.map(h => plain(HEART, h.x - 1.2 + sin(h.age * 6 + h.x) * 0.3, h.y - h.age * 1.6, h.age > 1.1 ? 0.6 : 1))}
    </Box>
  )
}
export default roamer
