import { dayShort, int } from '../format'
import { foot, heat, heatLevels, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './year.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const year: Slide = {
  id: 'year',
  theme: 'ink',
  style: () => '--heat:#d2f53c',
  duration: 9,
  render: (d) => {
    // Days with prompts but no token data still count as warm.
    const values = d.days.tokens.map((t, i) => t || (d.days.prompts[i] ? 1 : 0))
    const levels = heatLevels(values, 3)
    const today = new Date()
    const months = MONTHS.map((name, m) => {
      const first = new Date(d.year, m, 1)
      const length = new Date(d.year, m + 1, 0).getDate()
      const offset = (first.getDay() + 6) % 7 // Monday first
      const start = Math.round((Date.UTC(d.year, m, 1) - Date.UTC(d.year, 0, 1)) / 86_400_000)
      const cells = Array.from({ length: offset }, () => '<i class="pad"></i>')
      for (let day = 0; day < length; day++) {
        const level = levels[start + day]
        const future = new Date(d.year, m, day + 1) > today
        const style = level ? ` style="background:${heat(level)}"` : ''
        cells.push(`<i class="${future ? 'future' : level ? `lv${level}` : 'off'}"${style}></i>`)
      }
      return `<div class="month"><span class="label">${name}</span><div class="days">${cells.join('')}</div></div>`
    })
    const s = d.streak
    const ongoing = s.current > 0 && s.current === s.days
    const line = s.days > 1
      ? ongoing
        ? `The last <span class="accent">${int(s.days)}</span> in a row, and counting.`
        : `Your longest streak: <span class="accent">${int(s.days)}</span> days, ${dayShort(s.from!)} to ${dayShort(s.to!)}.`
      : ''
    return `
      <p class="kicker">your year</p>
      <p class="lede year-lede">You showed up on <span class="accent">${int(d.totals.activeDays)}</span> days. ${line}</p>
      <div class="calendar">${months.join('')}</div>
      <div class="legend label"><span>Less</span>${[1, 2, 3, 4, 5, 6, 7].map((l) => `<i style="background:${heat(l)}"></i>`).join('')}<span>More</span></div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.year-lede'), 0)
    tl.from(el.querySelectorAll('.month .label'), { opacity: 0, duration: 0.6, stagger: 0.08 }, 0.3)
    tl.from(el.querySelectorAll('.days i:not(.pad)'), {
      scale: 0.2,
      opacity: 0,
      duration: 0.7,
      ease: 'expo.out',
      stagger: 0.007,
    }, 0.4)
    rise(tl, [el.querySelector('.legend'), el.querySelector('.foot')], 1.6)
  },
}
