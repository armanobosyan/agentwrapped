import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { emblem, googly, inkOn } from '../creature'
import { int, short } from '../format'
import { count, foot, reveal, rise, slap } from '../fx'
import { TIERS, TIME, rankLabel, roman, tierOf } from '../ranks'
import type { Slide } from '../story'
import type { Data } from '../types'
import './rank.css'

/** The burst of rays behind a badge, like a prize being revealed. */
export function burst(className = ''): string {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const b = a + Math.PI / 16
    return `<path d="M0,0 L${(Math.cos(a) * 1000).toFixed(0)},${(Math.sin(a) * 1000).toFixed(0)} L${(Math.cos(b) * 1000).toFixed(0)},${(Math.sin(b) * 1000).toFixed(0)} Z"/>`
  }).join('')
  return `<svg class="burst ${className}" viewBox="-500 -500 1000 1000" aria-hidden="true">${rays}</svg>`
}

/** "42 XP to Diamond I", or the top of the ladder. */
export function nextStep(d: Data): string {
  const r = d.rank
  if (r.to === null) return 'top of the ladder'
  const tier = r.division && r.division > 1 ? r.tier : r.tier + 1
  const division = r.division && r.division > 1 ? r.division - 1 : tier < 7 ? 4 : null
  return `${int(r.to - r.xp)} XP to ${TIERS[tier].name}${division ? ` ${roman(division)}` : ''}`
}

/** Where the XP came from, one row per part. */
function parts(d: Data): [string, number][] {
  const p = d.rank.parts
  const peak = d.sessions.peak.count
  return [
    [`${short(d.totals.tokens)} tokens burned`, p.tokens],
    [`${int(d.totals.activeDays)} active ${d.totals.activeDays === 1 ? 'day' : 'days'}`, p.days],
    [`${int(d.streak.days)}-day streak`, p.streak],
    [peak > 1 ? `${peak} agents at once` : 'One agent at a time', p.parallel],
  ]
}

export const rank: Slide = {
  id: 'rank',
  theme: 'rank',
  style: (d) => {
    const t = tierOf(d)
    return `--bg:${t.bg};--ink:${inkOn(t.bg)};--tier:${t.light}`
  },
  duration: 11,
  render: (d) => {
    const label = rankLabel(d)
    const size = Math.min(190, Math.floor(900 / (label.length * 0.62)))
    return `
      <p class="kicker">your ${d.year} rank</p>
      <div class="rk-stage">
        ${burst('rk-burst')}
        ${emblem(tierOf(d), d.rank.tier, d.rank.division, { className: 'rk-emblem' })}
        <span class="sticker rk-time" style="--s:#fff">${TIME[d.time]}</span>
      </div>
      <h2 class="rk-name" style="font-size:${size}px">${label}</h2>
      <p class="rk-xp"><b class="num">${int(d.rank.xp)}</b> XP <span>· ${nextStep(d)}</span></p>
      <div class="rk-parts">${parts(d).map(([what, xp]) => `<div><span>${what}</span><b class="num">+${int(xp)}</b></div>`).join('')}</div>
      <div class="rk-ladder">
        <div class="rk-dots">${TIERS.map((t, i) => `<i class="${i === d.rank.tier ? 'on' : i < d.rank.tier ? 'past' : ''}" style="--c:${t.body}"></i>`).join('')}</div>
        <div class="rk-ends"><span>Iron</span><span>Challenger</span></div>
      </div>
      ${foot(d)}`
  },
  enter(el, d, tl) {
    const svg = el.querySelector<SVGSVGElement>('.rk-emblem')!
    googly(svg)
    tl.from(el.querySelector('.rk-burst'), { scale: 0, opacity: 0, duration: 1.4, ease: 'expo.out' }, 0.2)
    tl.to(el.querySelector('.rk-burst'), { rotation: 60, duration: 11, ease: 'none' }, 0.2)
    tl.from(svg, { scale: 0.2, opacity: 0, duration: 1, ease: 'back.out(1.8)' }, 0.1)
    // Wings unfold from the ring, one feather after another.
    for (const side of ['left', 'right']) {
      const feathers = svg.querySelectorAll(`.wing-${side} g`)
      const anchor = svg.querySelector(`.wing-${side} g`)?.getAttribute('transform')?.match(/translate\(([-\d.]+) ([-\d.]+)\)/)
      if (anchor) tl.from(feathers, { scale: 0, svgOrigin: `${anchor[1]} ${anchor[2]}`, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.07 }, 0.55)
    }
    tl.from(svg.querySelectorAll('.crown, .gem'), { y: -120, opacity: 0, duration: 0.8, ease: 'bounce.out' }, 0.9)
    const split = SplitText.create(el.querySelector('.rk-name'), { type: 'words,chars' })
    tl.from(split.chars, { scale: 0, rotation: () => gsap.utils.random(-30, 30), duration: 0.7, ease: 'back.out(2.6)', stagger: 0.04 }, 1)
    count(tl, el.querySelector('.rk-xp b'), d.rank.xp, int, 1.3, 1.6)
    reveal(tl, el.querySelector('.rk-xp span'), 1.6)
    rise(tl, el.querySelector('.rk-parts'), 1.6, 0, 60)
    rise(tl, el.querySelectorAll('.rk-parts > div'), 1.8, 0.1, 20)
    // Climb the ladder: each tier lights up in turn, then yours lands.
    tl.from(el.querySelectorAll('.rk-dots i'), { scale: 0, duration: 0.4, ease: 'back.out(3)', stagger: 0.06 }, 2.2)
    slap(tl, el.querySelector('.rk-time'), 2.4)
    rise(tl, [el.querySelector('.rk-ends'), el.querySelector('.foot')], 2.4)
  },
}
