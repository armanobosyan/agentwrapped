// Jelly creatures with googly eyes: one per persona, drawn in a 400 × 400 box.
import type { PersonaId } from './types'

const INK = '#141118'
const BODY = 'M200,62 C290,62 342,130 347,222 C352,310 302,350 200,350 C98,350 48,310 53,222 C58,130 110,62 200,62 Z'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** `hex` moved toward `to` by `t` (0 to 1). */
export function mix(hex: string, to: string, t: number): string {
  const a = rgb(hex)
  const b = rgb(to)
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const darker = (c: string, t = 0.38) => mix(c, '#000000', t)

/** Ink or white, whichever reads better on `hex`. */
export function inkOn(hex: string): string {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? INK : '#ffffff'
}

let seq = 0

function defs(id: string, c: string): string {
  return `
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(c, '#ffffff', 0.32)}"/>
      <stop offset=".5" stop-color="${c}"/>
      <stop offset="1" stop-color="${darker(c, 0.16)}"/>
    </linearGradient>
    <radialGradient id="${id}r" cx=".42" cy=".36" r=".72">
      <stop offset=".55" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="${darker(c, 0.5)}" stop-opacity=".32"/>
    </radialGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".95"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${id}e" cx=".45" cy=".4" r=".62">
      <stop offset=".6" stop-color="#fff"/>
      <stop offset="1" stop-color="#dcdbe4"/>
    </radialGradient>
    <filter id="${id}s" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>`
}

function body(id: string, c: string, stroke = 6): string {
  return `
    <ellipse cx="200" cy="360" rx="118" ry="13" fill="#000" opacity=".2" filter="url(#${id}s)"/>
    <path d="${BODY}" fill="url(#${id}b)" stroke="${darker(c)}" stroke-width="${stroke}"/>
    <path d="${BODY}" fill="url(#${id}r)"/>
    <ellipse cx="136" cy="122" rx="50" ry="24" transform="rotate(-34 136 122)" fill="url(#${id}h)"/>
    <circle cx="183" cy="94" r="7" fill="#fff" opacity=".75"/>`
}

/** A googly eye. `look` is where the pupil rests, from -1 to 1 on each axis. `lid` covers the top: 0 open, 1 shut. */
function eye(id: string, cx: number, cy: number, r: number, look: number[], lid = 0, lidColor = '#fff'): string {
  const pr = r * 0.47
  const max = r - pr - r * 0.07
  const [lx, ly] = [look[0] * max, look[1] * max]
  const lidY = cy - r + lid * 2 * r
  const cover = lid
    ? `<clipPath id="${id}l${cx}"><circle cx="${cx}" cy="${cy}" r="${r - 1.5}"/></clipPath>
       <rect clip-path="url(#${id}l${cx})" x="${cx - r}" y="${cy - r - 2}" width="${2 * r}" height="${lidY - (cy - r) + 2}" fill="${lidColor}"/>
       <line x1="${cx - r + 4}" y1="${lidY}" x2="${cx + r - 4}" y2="${lidY}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    : ''
  return `<g class="eye">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}e)" stroke="${INK}" stroke-opacity=".22" stroke-width="3"/>
    <circle class="pupil" cx="${(cx + lx).toFixed(1)}" cy="${(cy + ly).toFixed(1)}" r="${pr.toFixed(1)}" fill="${INK}" data-cx="${cx}" data-cy="${cy}" data-max="${max.toFixed(1)}" data-rx="${lx.toFixed(1)}" data-ry="${ly.toFixed(1)}"/>
    ${cover}
    <ellipse cx="${cx - r * 0.36}" cy="${cy - r * 0.42}" rx="${r * 0.24}" ry="${r * 0.14}" transform="rotate(-32 ${cx - r * 0.36} ${cy - r * 0.42})" fill="#fff" opacity=".95"/>
  </g>`
}

const smile = (w = 22, y = 250, depth = 16) =>
  `<path d="M${200 - w},${y} Q200,${y + depth} ${200 + w},${y}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
const grin = (y = 248, w = 28, depth = 28) => `<path d="M${200 - w},${y} Q200,${y + depth} ${200 + w},${y} Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
const BLUSH = `<ellipse cx="122" cy="236" rx="22" ry="12" fill="#ff5f8f" opacity=".32"/><ellipse cx="278" cy="232" rx="22" ry="12" fill="#ff5f8f" opacity=".32"/>`

/** A small plain creature, for the swarm. */
function mini(c: string, x: number, y: number, s: number, look: number[]): string {
  const id = `cr${++seq}`
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${defs(id, c)}</defs>${body(id, c, 9)}${eye(id, 160, 186, 46, look)}${eye(id, 248, 180, 42, look)}${smile(26, 262, 18)}</g>`
}

const drop = (x: number, y: number, s: number, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0,-30 C16,-8 18,4 18,10 A18,18 0 1 1 -18,10 C-18,4 -16,-8 0,-30 Z" fill="#a9e2ff" stroke="#2a8fd0" stroke-width="5"/></g>`

interface Look {
  /** Behind the body. */
  back?: string
  /** Over the face. */
  front?: string
  mouth: string
  eyes: number[]
  lid?: number
  /** Moves the eyes up or down. */
  eyeY?: number
}

const LOOKS: Record<PersonaId, (c: string) => Look> = {
  whale: (c) => ({
    back: `${drop(200, 30, 1, 0)}${drop(158, 46, 0.72, -30)}${drop(242, 46, 0.72, 30)}`,
    front: `<path d="M118,296 C150,322 250,322 282,296 C272,334 240,348 200,348 C160,348 128,334 118,296 Z" fill="${mix(c, '#ffffff', 0.6)}" opacity=".9"/>
      <path d="M150,316 Q200,332 250,316 M160,332 Q200,344 240,332" fill="none" stroke="${darker(c, 0.15)}" stroke-width="5" stroke-linecap="round" opacity=".5"/>
      <path d="M58,248 C26,258 18,290 30,300 C46,294 62,282 72,266 Z" fill="${darker(c, 0.12)}" stroke="${darker(c)}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M342,248 C374,258 382,290 370,300 C354,294 338,282 328,266 Z" fill="${darker(c, 0.12)}" stroke="${darker(c)}" stroke-width="5" stroke-linejoin="round"/>`,
    eyes: [0.1, 0.5],
    mouth: smile(24, 250, 18),
  }),
  swarm: () => ({
    front: `<path d="M140,86 L132,30 L170,62 L200,20 L230,62 L268,30 L260,86 C236,76 164,76 140,86 Z" fill="#ffd43b" stroke="#c48a00" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="132" cy="30" r="9" fill="#ff4127" stroke="#c48a00" stroke-width="4"/><circle cx="200" cy="20" r="10" fill="#2d5bff" stroke="#c48a00" stroke-width="4"/><circle cx="268" cy="30" r="9" fill="#38c96a" stroke="#c48a00" stroke-width="4"/>
      ${mini('#d2f53c', -8, 258, 0.31, [-0.3, 0.4])}${mini('#ff8fd0', 290, 268, 0.28, [0.3, 0.3])}${mini('#8fd6ff', 302, 190, 0.22, [0.5, 0.2])}`,
    eyes: [0.2, 0.3],
    mouth: grin(248, 28, 28),
  }),
  lockedin: () => ({
    front: `<path d="M74,196 C70,96 130,44 200,44 C270,44 330,96 326,196" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
      <path d="M86,170 C82,110 134,58 200,58" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
      <rect x="40" y="164" width="54" height="96" rx="24" fill="${INK}"/><rect x="306" y="164" width="54" height="96" rx="24" fill="${INK}"/>
      <rect x="80" y="176" width="16" height="72" rx="8" fill="#d2f53c"/><rect x="304" y="176" width="16" height="72" rx="8" fill="#d2f53c"/>`,
    eyes: [0, 0.1],
    lid: 0.42,
    mouth: `<path d="M180,254 L220,254" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
  }),
  golden: (c) => {
    const ear = mix(c, '#8a4b00', 0.45)
    return {
      front: `<path d="M98,96 C60,104 34,170 44,236 C52,262 82,258 92,232 C104,196 112,140 122,104 Z" fill="${ear}" stroke="${darker(ear, 0.35)}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M302,96 C340,104 366,170 356,236 C348,262 318,258 308,232 C296,196 288,140 278,104 Z" fill="${ear}" stroke="${darker(ear, 0.35)}" stroke-width="6" stroke-linejoin="round"/>
        <ellipse cx="200" cy="228" rx="16" ry="11" fill="${INK}"/><ellipse cx="195" cy="224" rx="5" ry="3" fill="#fff" opacity=".7"/>`,
      eyes: [0, 0.3],
      mouth: `${grin(252, 30, 34)}<path d="M188,268 C188,300 212,300 212,268 Z" fill="#ff6f91" stroke="#c43c62" stroke-width="5" stroke-linejoin="round"/>`,
    }
  },
  goblin: (c) => ({
    back: `<path d="M86,150 L6,96 C20,150 46,196 96,214 Z" fill="${c}" stroke="${darker(c)}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M84,166 L34,126 C46,160 62,184 92,198 Z" fill="#ff8fb1" opacity=".7"/>
      <path d="M314,150 L394,96 C380,150 354,196 304,214 Z" fill="${c}" stroke="${darker(c)}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M316,166 L366,126 C354,160 338,184 308,198 Z" fill="#ff8fb1" opacity=".7"/>`,
    eyes: [0.45, 0.2],
    mouth: `<path d="M160,246 Q206,288 246,240" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <path d="M184,262 L190,246 L198,264 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  }),
  shipper: () => ({
    front: `<path d="M106,100 C110,40 290,40 294,100 Z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M100,98 L300,98 L300,120 L100,120 Z" fill="${INK}"/>
      <path d="M88,122 C140,104 260,104 312,122 C300,140 100,140 88,122 Z" fill="${INK}"/>
      <circle cx="200" cy="74" r="15" fill="#ffd43b" stroke="#c48a00" stroke-width="4"/>
      <path d="M200,66 L200,84 M193,72 L207,72 M192,80 Q200,88 208,80" stroke="#c48a00" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    eyes: [0, 0.35],
    mouth: smile(26, 250, 20),
  }),
  backseat: (c) => ({
    front: `<circle cx="200" cy="316" r="72" fill="none" stroke="${INK}" stroke-width="16"/>
      <path d="M200,316 L138,298 M200,316 L262,298 M200,316 L200,384" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="200" cy="316" r="20" fill="${INK}"/>
      <circle cx="132" cy="284" r="20" fill="${mix(c, '#ffffff', 0.15)}" stroke="${darker(c)}" stroke-width="5"/>
      <circle cx="268" cy="284" r="20" fill="${mix(c, '#ffffff', 0.15)}" stroke="${darker(c)}" stroke-width="5"/>`,
    eyes: [0, 0.05],
    mouth: `<ellipse cx="200" cy="222" rx="15" ry="12" fill="${INK}"/>`,
    eyeY: -16,
  }),
  yapper: () => {
    const bubble = (x: number, y: number, w: number, text: string, rot: number) =>
      `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - w / 2}" y="${y - 24}" width="${w}" height="48" rx="24" fill="#fff" stroke="${INK}" stroke-width="5"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-family="Allo" font-weight="900" font-size="28" fill="${INK}">${text}</text></g>`
    return {
      front: `${bubble(332, 70, 96, 'yap', 12)}${bubble(58, 104, 110, 'yap!', -14)}${bubble(352, 150, 72, 'and', 8)}`,
      eyes: [0.1, 0.1],
      mouth: `<path d="M164,238 L236,238 C236,290 164,290 164,238 Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M182,266 C190,256 210,256 218,266 C212,276 188,276 182,266 Z" fill="#ff6f91"/>`,
    }
  },
  dry: () => ({
    front: `<g transform="rotate(6 330 90)"><path d="M290,62 h80 a26,26 0 0 1 26,26 v4 a26,26 0 0 1 -26,26 h-62 l-22,14 l4,-16 a26,26 0 0 1 -24,-26 v-2 a26,26 0 0 1 24,-26 Z" fill="#e9e9ee" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><text x="332" y="102" text-anchor="middle" font-family="Allo" font-weight="800" font-size="34" fill="${INK}">k.</text></g>`,
    eyes: [0.3, 0.2],
    lid: 0.5,
    mouth: `<path d="M182,252 L222,250" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
  }),
  nodaysoff: () => ({
    front: `<path d="M64,150 C120,118 280,118 336,150 L340,186 C280,156 120,156 60,186 Z" fill="#ff4127" stroke="${darker('#ff4127')}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M66,166 C122,136 278,136 334,166" fill="none" stroke="#fff" stroke-width="7"/>
      ${drop(352, 110, 0.8, 20)}${drop(372, 168, 0.55, 30)}${drop(46, 120, 0.65, -20)}`,
    eyes: [0, 0.3],
    mouth: grin(246, 32, 34),
    eyeY: 18,
  }),
}

/** The creature for a persona, as SVG markup. */
export function creature(type: PersonaId, color: string, className = ''): string {
  const id = `cr${++seq}`
  const look = LOOKS[type](color)
  const dy = look.eyeY ?? 0
  const lidColor = mix(color, '#ffffff', 0.1)
  return `<svg class="creature ${className}" viewBox="0 0 400 400" aria-hidden="true"><defs>${defs(id, color)}</defs>
    ${look.back ?? ''}<g class="creature-body">${body(id, color)}</g>${BLUSH}
    ${eye(id, 156, 178 + dy, 42, look.eyes, look.lid, lidColor)}${eye(id, 246, 172 + dy, 38, look.eyes, look.lid, lidColor)}
    ${look.mouth}${look.front ?? ''}
  </svg>`
}

/**
 * Googly eyes: each pupil is a weight on a spring inside its eye. It looks toward the pointer,
 * swings when the creature moves, and bounces off the rim. Stops when the creature leaves the page.
 */
export function googly(svg: SVGSVGElement) {
  const pupils = [...svg.querySelectorAll<SVGCircleElement>('.pupil')].map((el) => ({
    el,
    cx: Number(el.dataset.cx),
    cy: Number(el.dataset.cy),
    max: Number(el.dataset.max),
    rest: [Number(el.dataset.rx), Number(el.dataset.ry)],
    x: Number(el.dataset.rx),
    y: Number(el.dataset.ry),
    vx: 0,
    vy: 0,
  }))
  let pointer: [number, number] | null = null
  const onMove = (e: PointerEvent) => (pointer = [e.clientX, e.clientY])
  addEventListener('pointermove', onMove)

  let last = performance.now()
  let prev: number[] | null = null
  let prevV = [0, 0]
  const frame = (now: number) => {
    if (!svg.isConnected) return removeEventListener('pointermove', onMove)
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000))
    last = now
    const box = svg.getBoundingClientRect()
    if (box.width) {
      const unit = 400 / box.width // screen pixels to SVG units
      const center = [box.left + box.width / 2, box.top + box.height / 2]
      const v = prev ? [((center[0] - prev[0]) * unit) / dt, ((center[1] - prev[1]) * unit) / dt] : [0, 0]
      const a = [(v[0] - prevV[0]) / dt, (v[1] - prevV[1]) / dt]
      prev = center
      prevV = v
      // Look at the pointer when there is one, else rest where the face was drawn.
      const look = pointer ? [pointer[0] - center[0], pointer[1] - center[1]] : null
      const reach = look ? Math.min(1, Math.hypot(look[0], look[1]) / (box.width * 0.9)) : 0
      for (const p of pupils) {
        const [tx, ty] = look && Math.hypot(look[0], look[1]) > 1 ? [(look[0] / Math.hypot(look[0], look[1])) * p.max * reach, (look[1] / Math.hypot(look[0], look[1])) * p.max * reach] : p.rest
        // Spring toward the target, inertia against the body's acceleration, damping.
        p.vx += ((tx - p.x) * 90 - a[0] * 0.35 - p.vx * 7) * dt
        p.vy += ((ty - p.y) * 90 - a[1] * 0.35 - p.vy * 7) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const d = Math.hypot(p.x, p.y)
        if (d > p.max) {
          const [nx, ny] = [p.x / d, p.y / d]
          p.x = nx * p.max
          p.y = ny * p.max
          const vn = p.vx * nx + p.vy * ny
          if (vn > 0) {
            p.vx -= 1.5 * vn * nx
            p.vy -= 1.5 * vn * ny
          }
        }
        p.el.setAttribute('cx', (p.cx + p.x).toFixed(1))
        p.el.setAttribute('cy', (p.cy + p.y).toFixed(1))
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
