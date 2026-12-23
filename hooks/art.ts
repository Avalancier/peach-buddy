// The buddy as pixel runs, in a 26 x 27 pixel space: x = 13 is its middle, y = 27 the ground.
export type Run = { x: number; y: number; w: number; h: number; c: string }
export const MID = 13
export const GROUND = 27

const INK = '#6b2a1c'
const P: Record<string, string> = {
  k: INK, w: '#ffffff', e: '#3a1712', m: '#d4537e', t: '#8c2f4a', c: '#f58f95',
  g: '#6fb04a', G: '#437a2e', l: '#a9d873', s: '#7a4a2a', b: '#7ab8f5', z: '#8f8d86',
  p: '#fbc7ae', d: '#f2a584',
}
const TONES = ['#fff3ea', '#ffdfcd', '#fbc7ae', '#f5af91', '#e88f6d']

// Neighbouring pixels of one colour become one box, across and then down.
function toRuns(at: (x: number, y: number) => string | undefined, w: number, h: number, ox = 0, oy = 0): Run[] {
  const done: Run[] = []
  let above: Run[] = []
  for (let y = 0; y < h; y++) {
    const row: Run[] = []
    for (let x = 0; x < w; ) {
      const c = at(x, y)
      let end = x + 1
      while (end < w && at(end, y) === c) end++
      if (c !== undefined) {
        const same = above.find(r => r.x === ox + x && r.w === end - x && r.c === c)
        if (same) { same.h++; row.push(same) }
        else { const run = { x: ox + x, y: oy + y, w: end - x, h: 1, c }; row.push(run); done.push(run) }
      }
      x = end
    }
    above = row
  }
  return done
}
const grid = (rows: string[], ox: number, oy: number) =>
  toRuns((x, y) => P[rows[y]?.[x] ?? '.'], Math.max(...rows.map(r => r.length)), rows.length, ox, oy)

const inBody = (x: number, y: number) => {
  const nx = (x + 0.5 - 13) / 11, ny = (y + 0.5 - 15.5) / 9.2
  return Math.abs(nx) ** 2.3 + Math.abs(ny) ** 2.3 <= 1
}
const inEar = (x: number, y: number) => {
  const side = x < 13 ? x : 25 - x
  return y >= 4 && y < 12 && side >= 4 && side <= 5 + (y - 4) * 0.9
}
const inside = (x: number, y: number) => inBody(x, y) || inEar(x, y)

export const BODY = toRuns((x, y) => {
  if (!inside(x, y)) return undefined
  if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return INK
  if (!inBody(x, y)) return P.d
  // Lit from the upper left, in five flat tones.
  const lit = Math.hypot((x - 8.5) / 14, (y - 10.5) / 13)
  return TONES[lit < 0.13 ? 0 : lit < 0.34 ? 1 : lit < 0.72 ? 2 : lit < 0.95 ? 3 : 4]
}, 26, 26)

// Drawn a little oversize under BODY, so part-pixel gaps show peach and not the chat.
export const BACKING = toRuns((x, y) =>
  inside(x, y) && inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1) ? P.p : undefined, 26, 26)

export const LEAF = grid(['....GGG.', '.sGGgllG', '.sGlllgG', '.s.GGGG.', '.s......', '.s......'], 11, 1)
const eye = ['.ee.', 'ewwe', 'ewee', 'eeee', '.ew.']
const shut = ['....', '....', 'e..e', '.ee.']
const happy = ['....', '.ee.', 'e..e']
const two = (rows: string[]) => [...grid(rows, 6, 12), ...grid(rows, 16, 12)]
export const EYES = { open: two(eye), shut: two(shut), happy: two(happy) }
export const CHEEKS = [...grid(['ccc', 'ccc'], 4, 17), ...grid(['ccc', 'ccc'], 19, 17)]
export const MOUTH = {
  smile: grid(['e..e', '.ee.'], 11, 17),
  open: grid(['eeee', 'etme', '.ee.'], 11, 17),
  wobble: grid(['.ee.', 'e..e'], 11, 18),
}
export const ARM = grid(['kkkk', 'kppk', 'kddk', '.kk.'], 0, 0)
export const FOOT = grid(['kkkkk', 'kpddk', 'kkkkk'], 0, 0)
export const HEART = grid(['.mm.mm.', 'mwmmmmm', 'mmmmmmm', '.mmmmm.', '..mmm..', '...m...'], 0, 0)
export const DROP = grid(['.b.', 'bbb', 'bwb', '.b.'], 0, 0)
export const ZED = grid(['zzzz', '..z.', '.z..', 'zzzz'], 0, 0)
export const DOT = grid(['zz', 'zz'], 0, 0)
