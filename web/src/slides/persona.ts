import { duration, int, short } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import type { Data } from '../types'
import './persona.css'

const TIME: Record<string, string> = { dawn: 'Dawn', day: 'Daylight', dusk: 'Dusk', midnight: 'Midnight' }
const STYLE: Record<string, string> = {
  furnace: 'Furnace',
  orchestrator: 'Orchestrator',
  marathoner: 'Marathoner',
  diplomat: 'Diplomat',
  explorer: 'Explorer',
  builder: 'Builder',
  director: 'Director',
}
const WHEN: Record<string, string> = {
  dawn: 'Mostly before 9 AM.',
  day: 'Mostly between 9 and 5.',
  dusk: 'Mostly after sunset.',
  midnight: 'Mostly after midnight.',
}

export const personaTitle = (d: Data) => `The ${TIME[d.persona.time]} ${STYLE[d.persona.style]}`

function why(d: Data): string {
  const t = d.totals
  switch (d.persona.style) {
    case 'furnace':
      return `${short(t.tokens / Math.max(1, t.activeDays))} tokens on an average day. Your agents never cooled down.`
    case 'orchestrator':
      return `Up to ${d.sessions.peak.count} agents at once. You don't prompt. You conduct.`
    case 'marathoner':
      return `${duration(d.sessions.longestStretch?.minutes ?? 0)} in one unbroken run. You stay until it ships.`
    case 'diplomat':
      return `${int(d.human.please + d.human.thanks)} pleases and thank-yous. Your agents will remember that.`
    case 'explorer':
      return `${int(t.projects)} projects in one year. You start fires everywhere.`
    case 'builder':
      return `${short(t.lines)} lines written. You ship, then ship again.`
    default:
      return `${int(d.human.interrupts)} interruptions. You know what you want, and you say so.`
  }
}

/** Smooth closed path through points (Catmull-Rom as cubic Béziers). */
function curve(points: number[][]): string {
  const f = (p: number[]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`
  let d = `M${f(points[0])}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${f(c1)} ${f(c2)} ${f(p2)}`
  }
  return `${d}Z`
}

/**
 * The year as a flame: one slice per week, January at the tip and the latest week at the base.
 * Width follows that week's tokens, so every person's flame has its own shape.
 */
function flame(d: Data): string {
  const weeks: number[] = []
  d.days.tokens.forEach((t, i) => {
    const w = Math.floor(i / 7)
    weeks[w] = (weeks[w] ?? 0) + (t || d.days.prompts[i])
  })
  let last = weeks.length - 1
  while (last > 0 && !weeks[last]) last--
  let first = 0
  while (first < last && !weeks[first]) first++
  const data = weeks.slice(first, last + 1)
  const firstDay = Math.max(0, d.days.tokens.findIndex((t, i) => t || d.days.prompts[i]))
  const startMonth = new Date(d.year, 0, 1 + firstDay).toLocaleString('en-US', { month: 'short' }).toUpperCase()
  const smooth = data.map((_, i) => {
    let sum = 0
    let n = 0
    for (let k = -2; k <= 2; k++) if (data[i + k] !== undefined) (sum += data[i + k]), n++
    return sum / n
  })
  const max = Math.max(...smooth, 1)
  const [cx, top, height, half] = [444, 40, 600, 250]
  const bottom = top + height
  const n = smooth.length
  const side = smooth
    .slice()
    .reverse()
    .map((v, i) => {
      const t = i / Math.max(1, n - 1) // 0 at the base, 1 at the tip
      const taper = Math.sin((Math.min(1, t / 0.14) * Math.PI) / 2) * Math.pow(1 - t, 0.45)
      return [(0.16 + 0.84 * Math.sqrt(v / max)) * half * taper, bottom - t * height]
    })
  const outline = curve([...side.map(([w, y]) => [cx + w, y]), ...side.slice().reverse().map(([w, y]) => [cx - w, y])])
  const id = `fl${Math.random().toString(36).slice(2, 8)}`
  return `
    <svg class="flame" viewBox="0 0 888 ${bottom + 40}" aria-label="Your weekly activity drawn as a flame">
      <defs>
        <linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#fff4da"/>
          <stop offset="0.22" stop-color="#ffc45c"/>
          <stop offset="0.5" stop-color="#ff6a24"/>
          <stop offset="0.82" stop-color="#b3260f"/>
          <stop offset="1" stop-color="#5a160e"/>
        </linearGradient>
        <filter id="${id}b" x="-50%" y="-30%" width="200%" height="160%"><feGaussianBlur stdDeviation="34"/></filter>
      </defs>
      <path class="flame-glow" d="${outline}" fill="#ff6a24" filter="url(#${id}b)"/>
      <path class="flame-body" d="${outline}" fill="url(#${id})"/>
      <path class="flame-core" d="${outline}" fill="#fff4da" transform="translate(${cx} ${bottom}) scale(0.42 0.5) translate(${-cx} ${-bottom})" opacity="0.85"/>
      <text x="${cx + 40}" y="${top + 24}" class="flame-label">${startMonth}</text>
      <text x="${cx + half + 20}" y="${bottom - 10}" class="flame-label">NOW</text>
    </svg>`
}

export const persona: Slide = {
  id: 'persona',
  theme: 'furnace',
  duration: 10,
  ambient: '#ff6a24',
  render: (d) => {
    const traits = d.persona.traits.slice(1).map((t) => STYLE[t])
    const noun = STYLE[d.persona.style]
    const size = Math.min(210, Math.floor(888 / (noun.length * 0.56)))
    return `
      <p class="kicker">Your agent persona</p>
      ${flame(d)}
      <p class="lede persona-pre">You are</p>
      <h2 class="title persona-title"><span class="mask"><span>The ${TIME[d.persona.time]}</span></span><span class="mask persona-glow-line"><span class="persona-noun" style="font-size:${size}px">${noun}</span></span></h2>
      <p class="persona-why">${why(d)} <em>${WHEN[d.persona.time]}</em></p>
      ${traits.length ? `<div class="traits"><span class="label">Also</span>${traits.map((t) => `<span class="chip">${t}</span>`).join('')}</div>` : ''}
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    const parts = el.querySelectorAll('.flame-glow, .flame-body, .flame-core')
    tl.from(parts, { scaleY: 0, scaleX: 0.4, transformOrigin: '50% 100%', duration: 2, ease: 'expo.out', stagger: 0.08 }, 0)
    tl.to(el.querySelectorAll('.flame-body, .flame-core'), { scaleX: 1.035, scaleY: 0.985, skewX: 1.2, transformOrigin: '50% 100%', duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: 9 }, 2)
    tl.from(el.querySelectorAll('.flame-label'), { opacity: 0, duration: 0.8 }, 1.4)
    reveal(tl, el.querySelector('.persona-pre'), 0.7)
    tl.from(el.querySelectorAll('.persona-title .mask > span'), { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.16 }, 0.9)
    tl.from(el.querySelector('.persona-noun'), { '--soft': 0, '--wght': 300, duration: 2.2, ease: 'power3.out' }, 1)
    rise(tl, [el.querySelector('.persona-why'), ...el.querySelectorAll('.traits > *'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.8, 0.08)
  },
}
