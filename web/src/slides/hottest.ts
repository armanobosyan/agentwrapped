import { clock, day, escape, int, money, short, weekday } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './hottest.css'

export const hottest: Slide = {
  id: 'hottest',
  theme: 'molten',
  duration: 9,
  ambient: '#ff5b1f',
  skip: (d) => !d.biggestDay,
  render: (d) => {
    const b = d.biggestDay!
    const max = Math.max(...b.hours, 1)
    const bars = b.hours.map((v, h) => `<div class="hour"><i style="height:${Math.max(v ? 6 : 2, (v / max) * 100)}%"></i>${h % 6 === 0 ? `<span>${h % 12 || 12}${h < 12 ? 'a' : 'p'}</span>` : ''}</div>`).join('')
    const stats = [
      [money(b.cost), 'at API prices'],
      [int(b.prompts), b.prompts === 1 ? 'prompt' : 'prompts'],
      [int(b.sessions), b.sessions === 1 ? 'session' : 'sessions'],
      ...(b.lines ? [[short(b.lines), 'lines written']] : []),
    ]
    return `
      <p class="kicker">Your hottest day</p>
      <p class="lede hot-lede">It was a ${weekday(b.date)}.</p>
      <h2 class="hero hot-date" style="font-size:${Math.min(250, Math.floor(888 / (day(b.date).split(' ')[0].length * 0.6)))}px">${day(b.date).replace(' ', '<br>')}</h2>
      <p class="hot-tokens"><span class="num">${short(b.tokens)}</span> tokens in one day</p>
      <div class="hot-stats">${stats.map(([v, l]) => `<div><b class="num">${v}</b><span class="label">${l}</span></div>`).join('')}</div>
      <div class="grow"></div>
      <div class="hot-chart">${bars}</div>
      <p class="note hot-note">${b.first && b.last ? `From ${clock(b.first)} to ${clock(b.last)}` : ''}${b.project ? `, mostly in <b>${escape(b.project)}</b>` : ''}.</p>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.hot-lede'), 0)
    tl.from(el.querySelector('.hot-date'), { yPercent: 30, opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.2)
    rise(tl, [el.querySelector('.hot-tokens'), ...el.querySelectorAll('.hot-stats > div')], 0.7)
    tl.from(el.querySelectorAll('.hour i'), { scaleY: 0, duration: 1, ease: 'expo.out', stagger: 0.03, transformOrigin: '50% 100%' }, 1.1)
    rise(tl, [el.querySelector('.hot-note'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.6)
  },
}
