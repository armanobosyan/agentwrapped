import { int, monthName, short } from '../format'
import { HEAT, foot, heatLevels, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './rate.css'

export const rate: Slide = {
  id: 'rate',
  theme: 'oxblood',
  duration: 8,
  ambient: '#93200f',
  skip: (d) => d.months.filter((m) => m.tokens > 0).length < 2,
  render: (d) => {
    const tokens = d.months.map((m) => m.tokens)
    const max = Math.max(...tokens, 1)
    const peak = tokens.indexOf(max)
    const levels = heatLevels(tokens)
    const firstActive = tokens.findIndex((t) => t > 0)
    const now = new Date()
    // The current month is not over, so compare the last full month with the first active one.
    const lastFull = d.year === now.getFullYear() ? now.getMonth() - 1 : 11
    const growth = lastFull > firstActive && tokens[firstActive] > 0 ? tokens[lastFull] / tokens[firstActive] : 0
    const lede = growth >= 3
      ? `${monthName(lastFull)} burned <span class="accent">${int(growth)}×</span> what ${monthName(firstActive)} did.`
      : `${monthName(peak)} was your hottest month.`
    const bars = tokens
      .map((t, m) => `<div class="m${m === peak ? ' peak' : ''}"><i style="height:${Math.max(t ? 1.5 : 0.6, (t / max) * 100)}%;background:${t ? HEAT[Math.min(7, levels[m] + 1)] : 'var(--faint)'}">${m === peak ? `<b class="num">${short(t)}</b>` : ''}</i><span>${monthName(m)[0]}</span></div>`)
      .join('')
    const estimate = d.estimatedUntil ? `Months up to ${monthName(Number(d.estimatedUntil.slice(5, 7)) - 1)} include estimates from Claude Code's /stats history.` : ''
    return `
      <p class="kicker">Burn rate</p>
      <p class="lede rate-lede">${growth >= 3 ? 'You kept turning up the heat. ' : ''}${lede}</p>
      <div class="grow"></div>
      <div class="rate-chart">${bars}</div>
      <p class="note rate-note">${estimate}</p>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.rate-lede'), 0)
    tl.from(el.querySelectorAll('.rate-chart i'), { scaleY: 0, transformOrigin: '50% 100%', duration: 1.4, ease: 'expo.out', stagger: 0.07 }, 0.5)
    rise(tl, el.querySelector('.rate-chart .peak b'), 1.6, 0, 20)
    rise(tl, [el.querySelector('.rate-note'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.4)
  },
}
