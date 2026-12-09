import type { Buddy } from '../types'

const P: Record<string, string> = {
  k: '#4A1B0C', p: '#F5C4B3', d: '#F0997B', c: '#ED93B1',
  w: '#ffffff', m: '#D4537E', b: '#85B7EB', z: '#888780',
}

const BODY = [
  '...kk......kk...', '..kpdk....kdpk..', '..kppdkkkkdppk..', '.kppppppppppppk.',
  '.kpwppppppppppk.', 'kppppppppppppppk', 'kppppppppppppppk', 'kpccppppppppccpk',
  'kppppppppppppppk', 'kppppppppppppppk', 'kdppppppppppppdk', '.kdppppppppppdk.',
  '..kddppppppddk..', '...kkkkkkkkkk...', '...kdk....kdk...', '...kkk....kkk...',
]
const EYES_OPEN = ['', '', '', '', '', '....wk....wk....', '....kk....kk....']
const EYES_SHUT = ['', '', '', '', '', '', '....kk....kk....']
const SMILE = ['', '', '', '', '', '', '', '', '......k..k......', '.......kk.......']
const OPEN = ['', '', '', '', '', '', '', '', '......kkkk......', '......kmmk......']
const ARM = ['kkk', 'kdk', 'kkk']
const HEART = ['mm.mm', 'mmmmm', '.mmm.', '..m..']
const DROP = ['.b.', 'bbb', '.b.']
const Z = ['zzz', '.z.', 'zzz']
const DOT = ['k']

// Horizontal runs of one colour become one rect, to keep the markup small.
export function rects(grid: string[], ox: number, oy: number): string {
  let out = ''
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ch = row[x]
      let end = x
      while (row[end + 1] === ch) end++
      if (P[ch]) out += `<rect x="${ox + x}" y="${oy + y}" width="${end - x + 1}" height="1" fill="${P[ch]}"/>`
      x = end + 1
    }
  })
  return out
}

const g = (cls: string, body: string) => `<g class="${cls}">${body}</g>`

const CSS = `
.spr,.au,.ad,.eo,.ec,.ms,.mo{transform-box:fill-box;transform-origin:50% 100%}
.au,.ec,.mo,.fx{opacity:0}
.idle .spr{animation:breathe 2.4s ease-in-out infinite}
.idle .eo,.thinking .eo,.working .eo,.dance .eo{animation:blink 3.6s infinite}
.idle .ec,.thinking .ec,.working .ec,.dance .ec{animation:blink2 3.6s infinite}
.thinking .spr{animation:bob 1.1s ease-in-out infinite alternate}
.thinking .dots{opacity:1}.thinking .dots rect{animation:dot 1.2s infinite}
.thinking .dots rect:nth-child(2){animation-delay:.2s}.thinking .dots rect:nth-child(3){animation-delay:.4s}
.working .spr{animation:hop .45s ease-in-out infinite}
.working .au,.dance .au{animation:armsA .5s linear infinite}
.working .ad,.dance .ad{animation:armsB .5s linear infinite}
.worried .spr{animation:shake .14s linear infinite}
.worried .au{opacity:1}.worried .ad{opacity:0}
.worried .ms,.dance .ms,.working .ms{opacity:0}.worried .mo,.dance .mo,.working .mo{opacity:1}
.worried .sweat{opacity:1;animation:drip 1s ease-in infinite}
.sleep .eo{opacity:0}.sleep .ec{opacity:1}
.sleep .spr{animation:breathe 3.6s ease-in-out infinite}
.sleep .zz{opacity:1}.sleep .zz g{animation:zz 3s linear infinite;opacity:0}.sleep .zz g:nth-child(2){animation-delay:1.5s}
.bounce .spr{animation:bounce .5s ease-in-out infinite}
.spin .spr{animation:spin 1s ease-in-out infinite}
.sway .spr{animation:sway .9s ease-in-out infinite alternate}
.squish .spr{animation:squish .45s ease-in-out infinite alternate}
.jump .spr{animation:jump 1.3s ease-in-out infinite}
.hearts g{animation:float 1.6s ease-out forwards;opacity:0}
.hearts g:nth-child(2){animation-delay:.15s}.hearts g:nth-child(3){animation-delay:.3s}
@keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,.95)}}
@keyframes blink{0%,95%{opacity:1}96%,100%{opacity:0}}
@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-2px)}}
@keyframes dot{0%,100%{opacity:.2}50%{opacity:1}}
@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes armsA{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes armsB{0%,49%{opacity:0}50%,100%{opacity:1}}
@keyframes blink2{0%,95%{opacity:0}96%,100%{opacity:1}}
@keyframes shake{0%,100%{transform:translateX(-.6px)}50%{transform:translateX(.6px)}}
@keyframes drip{from{transform:translateY(0);opacity:1}to{transform:translateY(5px);opacity:0}}
@keyframes zz{0%{transform:translate(0,0);opacity:0}20%{opacity:1}100%{transform:translate(4px,-10px);opacity:0}}
@keyframes bounce{0%,100%{transform:translateY(0) scale(1.12,.88)}50%{transform:translateY(-7px) scale(.95,1.05)}}
@keyframes spin{0%{transform:scaleX(1)}50%{transform:scaleX(-1) translateY(-3px)}100%{transform:scaleX(1)}}
@keyframes sway{from{transform:translateX(-8px) rotate(-10deg)}to{transform:translateX(8px) rotate(10deg)}}
@keyframes squish{from{transform:scale(1.2,.8)}to{transform:scale(.9,1.15)}}
@keyframes jump{0%,100%{transform:translateY(0) scale(1,1)}15%{transform:scale(1.2,.78)}50%{transform:translateY(-13px) scale(.9,1.12)}85%{transform:scale(1.18,.84)}}
@keyframes float{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-12px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`

// 48 x 34 art pixels; the buddy stands on the grass at y = 30.
export function spriteSvg(b: Buddy, scale = 5): string {
  const X = 16, Y = 14
  const ground =
    `<rect x="0" y="30" width="48" height="2" fill="#639922"/><rect x="0" y="32" width="48" height="2" fill="#854F0B"/>` +
    `<rect x="${X + 2}" y="29" width="12" height="1" fill="#000" opacity=".18"/>`
  const sprite =
    g('ad', rects(ARM, X - 2, Y + 8) + rects(ARM, X + 15, Y + 8)) +
    g('au', rects(ARM, X - 2, Y + 2) + rects(ARM, X + 15, Y + 2)) +
    rects(BODY, X, Y) +
    g('eo', rects(EYES_OPEN, X, Y)) + g('ec', rects(EYES_SHUT, X, Y)) +
    g('ms', rects(SMILE, X, Y)) + g('mo', rects(OPEN, X, Y))
  const fx =
    g('fx dots', rects(DOT, 21, 9) + rects(DOT, 23, 9) + rects(DOT, 25, 9)) +
    g('fx sweat', rects(DROP, X + 13, Y + 1)) +
    g('fx zz', g('', rects(Z, X + 14, Y - 2)) + g('', rects(Z, X + 14, Y - 2))) +
    (b.hearts > 0
      ? g(`hearts n${b.hearts}`, g('', rects(HEART, 15, 10)) + g('', rects(HEART, 22, 7)) + g('', rects(HEART, 29, 10)))
      : '')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 34" width="${48 * scale}" height="${34 * scale}" shape-rendering="crispEdges">` +
    `<style>${CSS}</style>${ground}<g class="${b.mood} ${b.mood === 'dance' ? b.move : ''}"><g class="spr">${sprite}</g>${fx}</g></svg>`
  )
}
