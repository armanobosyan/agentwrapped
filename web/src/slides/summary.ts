import { dayShort, escape, int, money, short } from '../format'
import { HEAT, heatLevels, rise } from '../fx'
import type { Slide } from '../story'
import type { Data } from '../types'
import { personaTitle } from './persona'
import './summary.css'

export const summary: Slide = {
  id: 'summary',
  theme: 'furnace',
  duration: 12,
  ambient: '#ff6a24',
  render: (d) => card(d, 8),
  post: (d) => card(d, 6),
  enter(el, _d, tl) {
    tl.from(el.querySelector('.sum-title'), { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0)
    tl.from(el.querySelector('.sum-big'), { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.15)
    rise(tl, el.querySelectorAll('.sum-stats > div'), 0.4, 0.06)
    tl.from(el.querySelectorAll('.sum-year i:not(.pad)'), { opacity: 0, scale: 0.3, duration: 0.6, ease: 'expo.out', stagger: 0.003 }, 0.6)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.foot')], 0.3)
  },
}

function card(d: Data, count: number): string {
  const t = d.totals
  const levels = heatLevels(d.days.tokens.map((v, i) => v || (d.days.prompts[i] ? 1 : 0)), 3)
  const offset = (new Date(d.year, 0, 1).getDay() + 6) % 7
  const cells = [...Array.from({ length: offset }, () => '<i class="pad"></i>'), ...levels.map((l) => `<i${l ? ` style="background:${HEAT[l]}"` : ''}></i>`)].join('')
  const stats: [string, string][] = [
    ['At API prices', money(t.cost)],
    ['Active days', int(t.activeDays)],
    ['Longest streak', `${int(d.streak.days)} days`],
    ['Prompts', int(t.prompts)],
    ['Top model', d.models[0]?.name ?? '–'],
    ['Top agent', d.agents[0]?.name ?? '–'],
    ...(d.sessions.peak.count > 1 ? [['Most at once', `${d.sessions.peak.count} agents`] as [string, string]] : []),
    ...(d.biggestDay ? [['Hottest day', dayShort(d.biggestDay.date)] as [string, string]] : []),
  ]
  return `
    <p class="kicker">Agent Wrapped ${d.year}</p>
    <h2 class="title sum-title">${personaTitle(d)}</h2>
    <div class="sum-big"><span class="hero num">${short(t.tokens)}</span><span class="sum-unit">tokens burned</span></div>
    <dl class="sum-stats">${stats.slice(0, count).map(([k, v]) => `<div><dt class="label">${k}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>
    <div class="grow"></div>
    <div class="sum-year">${cells}</div>
    <footer class="foot"><span>npx agent-wrapped</span><span>${d.year}</span></footer>`
}
