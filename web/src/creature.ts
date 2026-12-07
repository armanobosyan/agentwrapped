// The mascot: a jelly creature with googly eyes, inside a rank badge that grows with the tier.
import type { Tier } from './ranks'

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

/** Ink or white, whichever has more contrast on `hex`. */
export function inkOn(hex: string): string {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? INK : '#ffffff'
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

const smile = (w: number, y: number, depth: number) =>
  `<path d="M${200 - w},${y} Q200,${y + depth} ${200 + w},${y}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
const grin = (w: number, y: number, depth: number) =>
  `<path d="M${200 - w},${y} Q200,${y + depth} ${200 + w},${y} Z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
const BLUSH = `<ellipse cx="122" cy="236" rx="22" ry="12" fill="#ff5f8f" opacity=".32"/><ellipse cx="278" cy="232" rx="22" ry="12" fill="#ff5f8f" opacity=".32"/>`

/** The creature in a 400 × 400 box. Sleepy at the bottom of the ladder, grinning at the top. */
function creature(id: string, c: string, tier: number): string {
  const lid = tier <= 2 ? 0.45 : 0
  const look = tier <= 2 ? [0.2, 0.3] : [0, 0.3]
  const mouth = tier <= 2 ? smile(18, 254, 8) : tier <= 5 ? smile(26, 250, 20) : `${grin(30, 248, 32)}<path d="M186,262 Q200,272 214,262" fill="none" stroke="#ff6f91" stroke-width="8" stroke-linecap="round"/>`
  return `
    <ellipse cx="200" cy="360" rx="118" ry="13" fill="#000" opacity=".2" filter="url(#${id}s)"/>
    <path d="${BODY}" fill="url(#${id}b)" stroke="${darker(c)}" stroke-width="6"/>
    <path d="${BODY}" fill="url(#${id}r)"/>
    <ellipse cx="136" cy="122" rx="50" ry="24" transform="rotate(-34 136 122)" fill="url(#${id}h)"/>
    <circle cx="183" cy="94" r="7" fill="#fff" opacity=".75"/>
    ${BLUSH}
    ${eye(id, 156, 178, 42, look, lid, mix(c, '#ffffff', 0.1))}${eye(id, 246, 172, 38, look, lid, mix(c, '#ffffff', 0.1))}
    ${mouth}`
}

// The ring sits at (300, 330) in a 600-wide box. Wings reach past both sides, so the box starts at -60.
const CX = 300
const CY = 330
const R = 175
const SCALE = 1

function feather(m: string, length: number, width: number): string {
  return `<path d="M0,0 C${width / 2},${-length * 0.22} ${width / 2},${-length * 0.72} 0,${-length} C${-width / 2},${-length * 0.72} ${-width / 2},${-length * 0.22} 0,0 Z" fill="url(#${m})" stroke="url(#${m}d)" stroke-width="6" stroke-linejoin="round"/>`
}

/**
 * A rank badge: the creature in a metal ring. Silver and up get wings, Gold to Master a gem,
 * Grandmaster and Challenger a crown. Divisions show on a ribbon. `compact` leaves out the wings.
 */
export function emblem(t: Tier, tier: number, division: number | null, { compact = false, className = '' } = {}): string {
  const id = `em${++seq}`
  const [light, base, dark] = t.metal
  const challenger = tier >= 9
  const backdrop = challenger ? ['#4f7dff', '#1b2a7a'] : ['#ffffff', mix(t.light, '#ffffff', 0.3)]
  const count = compact ? 0 : [0, 0, 1, 2, 2, 3, 3, 4, 5, 5][tier]
  const length = 150 + tier * 10
  const wing = (side: 1 | -1) =>
    Array.from({ length: count }, (_, k) => {
      const angle = 34 + k * (count > 1 ? 78 / (count - 1) : 0)
      return `<g transform="translate(${CX + side * (R - 30)} ${CY + 40}) rotate(${side * angle})">${feather(`${id}m`, length * (1 - k * 0.1), 52 + tier * 2)}</g>`
    }).join('')
  const gem = tier >= 3 && tier <= 7
    ? `<g class="gem"><path d="M${CX},${CY - R - 58} L${CX + 36},${CY - R} L${CX},${CY - R + 52} L${CX - 36},${CY - R} Z" fill="url(#${id}g)" stroke="${dark}" stroke-width="6" stroke-linejoin="round"/>
       <path d="M${CX - 12},${CY - R - 22} L${CX},${CY - R - 40}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/></g>`
    : ''
  const crown = tier >= 8
    ? `<g class="crown" transform="translate(20 6) scale(1.4)"><path d="M140,86 L132,30 L170,62 L200,20 L230,62 L268,30 L260,86 C236,76 164,76 140,86 Z" fill="#ffd43b" stroke="#a87400" stroke-width="5" stroke-linejoin="round"/>
       <circle cx="132" cy="30" r="9" fill="#ff4127" stroke="#a87400" stroke-width="4"/><circle cx="200" cy="20" r="10" fill="#3567f0" stroke="#a87400" stroke-width="4"/><circle cx="268" cy="30" r="9" fill="#24a85e" stroke="#a87400" stroke-width="4"/></g>`
    : ''
  const ribbon = division
    ? `<path d="M${CX - 118},${CY + R - 10} h236 l-22,34 l22,34 h-236 l22,-34 z" fill="url(#${id}m)" stroke="${dark}" stroke-width="6" stroke-linejoin="round"/>
       <text x="${CX}" y="${CY + R + 40}" text-anchor="middle" font-family="Allo" font-weight="900" font-size="46" fill="${inkOn(base)}">${['', 'I', 'II', 'III', 'IV'][division]}</text>`
    : ''
  const box = compact ? '80 0 440 590' : '-60 -20 720 640'
  return `<svg class="emblem ${className}" viewBox="${box}" aria-hidden="true"><defs>${defs(id, t.body)}
      <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
      <linearGradient id="${id}md" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${darker(dark, 0.3)}"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${t.light}"/></linearGradient>
      <radialGradient id="${id}k" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${backdrop[0]}"/><stop offset="1" stop-color="${backdrop[1]}"/></radialGradient>
      <clipPath id="${id}c"><circle cx="${CX}" cy="${CY}" r="${R - 12}"/></clipPath>
      <filter id="${id}w" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>
    </defs>
    ${tier >= 7 && !compact ? `<circle cx="${CX}" cy="${CY}" r="${R + 50}" fill="${t.light}" opacity=".55" filter="url(#${id}w)"/>` : ''}
    <g class="wing wing-left">${wing(-1)}</g><g class="wing wing-right">${wing(1)}</g>
    <circle cx="${CX}" cy="${CY}" r="${R - 12}" fill="url(#${id}k)"/>
    <g clip-path="url(#${id}c)"><g class="creature" data-scale="${SCALE}" transform="translate(${CX - 200 * SCALE} ${CY - 12 - 175 * SCALE}) scale(${SCALE})">${creature(id, t.body, tier)}</g></g>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${dark}" stroke-width="40"/>
    <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="url(#${id}m)" stroke-width="28"/>
    <path d="M${CX - R * 0.8},${CY - R * 0.45} A${R},${R} 0 0 1 ${CX - R * 0.2},${CY - R * 0.97}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>
    ${gem}${crown}${ribbon}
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
  // Screen pixels to the creature's own units.
  const scale = Number(svg.querySelector<SVGGElement>('.creature')?.dataset.scale ?? 1)
  const width = svg.viewBox.baseVal.width || 400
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
      const unit = width / box.width / scale
      const center = [box.left + box.width / 2, box.top + box.height / 2]
      const v = prev ? [((center[0] - prev[0]) * unit) / dt, ((center[1] - prev[1]) * unit) / dt] : [0, 0]
      const a = [(v[0] - prevV[0]) / dt, (v[1] - prevV[1]) / dt]
      prev = center
      prevV = v
      // Look at the pointer when there is one, else rest where the face was drawn.
      const look = pointer ? [pointer[0] - center[0], pointer[1] - center[1]] : null
      const distance = look ? Math.hypot(look[0], look[1]) : 0
      const reach = Math.min(1, distance / (box.width * 0.9))
      for (const p of pupils) {
        const [tx, ty] = look && distance > 1 ? [(look[0] / distance) * p.max * reach, (look[1] / distance) * p.max * reach] : p.rest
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
