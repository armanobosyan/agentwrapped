import { dayShort, int, short } from '../format'
import { foot, rise, slap } from '../fx'
import { TIME, rankLabel, tierOf } from '../ranks'
import type { Format, Slide } from '../story'
import type { Data } from '../types'
import './summary.css'

export const summary: Slide = {
  id: 'summary',
  theme: 'paper',
  duration: 12,
  render: (d) => card(d, 'story'),
  formats: {
    square: (d) => card(d, 'square'),
    wide: (d) => card(d, 'wide'),
  },
  enter(el, _d, tl) {
    tl.from(el.querySelector('.sm-avatar'), { scale: 0, rotation: -40, duration: 0.9, ease: 'back.out(1.8)' }, 0.1)
    rise(tl, el.querySelectorAll('.sm-id > *'), 0.25, 0.08)
    tl.from(el.querySelectorAll('.sm-chat > div'), { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.18 }, 0.6)
    slap(tl, el.querySelector('.sm-time'), 1.4)
    rise(tl, [el.querySelector('.foot')], 0.6)
  },
}

// How many bubbles fit in each image size.
const BUBBLES: Record<Format, number> = { story: 5, square: 3, wide: 4 }

/** The year's numbers as chat bubbles: the number, then what it means. */
function facts(d: Data): [string, string][] {
  const t = d.totals
  const peak = d.sessions.peak.count
  return [
    [short(t.tokens), 'tokens burned by my agents.'],
    [int(d.streak.days), `${d.streak.days === 1 ? 'day' : 'days'} in a row. My longest streak.`],
    [`$${short(t.cost)}`, 'of tokens, at API prices.'],
    peak > 1 ? [String(peak), 'agents running at once.'] : [int(t.activeDays), 'days with an agent.'],
    d.biggestDay ? [dayShort(d.biggestDay.date), `was my hottest day. ${short(d.biggestDay.tokens)} tokens.`] : [int(t.prompts), 'prompts sent.'],
  ]
}

function card(d: Data, format: Format) {
  const tier = tierOf(d)
  const label = rankLabel(d)
  const longest = Math.max(...label.split(' ').map((w) => w.length))
  const nameSize = { story: Math.min(132, Math.floor(560 / (longest * 0.5))), square: Math.min(110, Math.floor(600 / (longest * 0.5))), wide: Math.min(150, Math.floor(680 / (longest * 0.5))) }[format]
  const bubbles = facts(d)
    .slice(0, BUBBLES[format])
    .map(([n, text]) => `<div><b class="num">${n}</b><p>${text}</p></div>`)
  return `
    <div class="sm sm-${format}">
      <p class="kicker">my ${d.year} agent rank</p>
      <header class="sm-head">
        <img class="sm-avatar" src="${tier.badge}" alt="${label} badge" style="--zoom:${tier.zoom}">
        <div class="sm-id">
          <h2 class="sm-name" style="font-size:${nameSize}px">${label}</h2>
          <p class="sm-xp"><span class="accent num">${int(d.rank.xp)}</span> XP. ${tier.line}</p>
        </div>
      </header>
      <span class="sticker sm-time">${TIME[d.time]}</span>
      <div class="grow"></div>
      <div class="sm-chat">${bubbles.join('')}</div>
      ${foot(d)}
    </div>`
}
