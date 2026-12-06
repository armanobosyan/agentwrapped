import { clock, day, hourLabel, int } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './hours.css'

const LEDE: Record<string, string> = {
  dawn: 'You start <em>before</em> everyone else.',
  day: 'You keep <em>office hours.</em>',
  dusk: 'You come alive <em>after sunset.</em>',
  midnight: 'You do your best work <em>at night.</em>',
}
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const hours: Slide = {
  id: 'hours',
  theme: 'paper',
  duration: 8,
  ambient: '#f3ebdf',
  skip: (d) => d.hours.every((h) => !h),
  render: (d) => {
    const max = Math.max(...d.hours, 1)
    const peak = d.hours.indexOf(max)
    const total = d.hours.reduce((a, b) => a + b, 0)
    const night = [22, 23, 0, 1, 2, 3, 4].reduce((n, h) => n + d.hours[h], 0)
    const busiest = d.weekdays.indexOf(Math.max(...d.weekdays))
    const cx = 444
    const cy = 444
    const inner = 150
    const length = 250
    const spokes = d.hours
      .map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2
        const r = inner + Math.max(0.04, v / max) * length
        const [x1, y1, x2, y2] = [cx + Math.cos(a) * inner, cy + Math.sin(a) * inner, cx + Math.cos(a) * r, cy + Math.sin(a) * r].map((n) => n.toFixed(1))
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${h === peak ? 'peak' : ''}"/>`
      })
      .join('')
    const ticks = [0, 6, 12, 18]
      .map((h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2
        const r = inner + length + 50
        return `<text x="${(cx + Math.cos(a) * r).toFixed(1)}" y="${(cy + Math.sin(a) * r + 9).toFixed(1)}">${hourLabel(h)}</text>`
      })
      .join('')
    const facts = [
      ['Peak hour', hourLabel(peak)],
      ['After 10 PM', `${Math.round((night / Math.max(1, total)) * 100)}%`],
      ['Busiest day', DAYS[busiest]],
      ...(d.human.latest ? [['Latest prompt', `${clock(d.human.latest.time)}, ${day(d.human.latest.date)}`]] : []),
    ]
    return `
      <p class="kicker">Your hours</p>
      <p class="lede hours-lede">${LEDE[d.persona.time]}</p>
      <svg class="dial" viewBox="0 0 888 888" aria-label="Prompts by hour of the day">
        <circle cx="${cx}" cy="${cy}" r="${inner - 28}" class="face"/>
        <text x="${cx}" y="${cy - 8}" class="center num">${int(total)}</text>
        <text x="${cx}" y="${cy + 36}" class="center-label">PROMPTS</text>
        ${spokes}${ticks}
      </svg>
      <div class="grow"></div>
      <div class="hours-facts">${facts.map(([l, v]) => `<div><span class="label">${l}</span><b>${v}</b></div>`).join('')}</div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.hours-lede'), 0)
    const lines = el.querySelectorAll<SVGLineElement>('.dial line')
    lines.forEach((line, i) => {
      tl.from(line, { attr: { x2: line.getAttribute('x1')!, y2: line.getAttribute('y1')! }, duration: 1.2, ease: 'expo.out' }, 0.4 + i * 0.035)
    })
    tl.from(el.querySelectorAll('.dial text, .dial circle'), { opacity: 0, duration: 0.8 }, 0.5)
    rise(tl, [...el.querySelectorAll('.hours-facts > div'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.4)
  },
}
