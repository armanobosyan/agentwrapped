import { day, duration, escape, int } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './parallel.css'

export const parallel: Slide = {
  id: 'parallel',
  theme: 'molten',
  duration: 8,
  ambient: '#ff5b1f',
  skip: (d) => d.sessions.peak.count < 2,
  render: (d) => {
    const peak = d.sessions.peak
    const at = peak.at ? new Date(peak.at) : null
    const when = at ? `On ${day(`${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`)} at ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : 'At your peak'
    // One lane per session running at the peak, from 4 hours before to 4 hours after it.
    const pct = (minute: number) => ((minute + 240) / 480) * 100
    const lanes = (peak.lanes ?? [])
      .slice(0, 12)
      .map(([start, end]) => `<div class="lane"><i style="left:${pct(start)}%;width:${Math.max(1, pct(end) - pct(start))}%"></i></div>`)
      .join('')
    const s = d.sessions.longestStretch
    return `
      <p class="kicker">Multitasking</p>
      <div class="hero par-hero num">${peak.count}</div>
      <p class="par-unit">agents at once</p>
      <p class="lede par-lede">${when}, you had ${peak.count} sessions working at the same time.</p>
      ${lanes ? `<div class="lanes">${lanes}<div class="now"></div></div><div class="lane-axis label"><span>−4h</span><span>${at ? at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'peak'}</span><span>+4h</span></div>` : ''}
      <div class="grow"></div>
      <div class="par-facts">
        <div><b class="num">${int(d.sessions.count)}</b><span class="label">sessions</span></div>
        <div><b class="num">${int(d.totals.activeHours)}</b><span class="label">hours with agents</span></div>
        ${s ? `<div class="wide"><b class="num">${duration(s.minutes)}</b><span class="label">longest unbroken run · ${escape(s.project)}</span></div>` : ''}
      </div>
      ${foot(d)}`
  },
  enter(el, d, tl) {
    const hero = el.querySelector('.par-hero')!
    const state = { v: 1 }
    tl.fromTo(state, { v: 1 }, { v: d.sessions.peak.count, duration: 1.6, ease: 'expo.out', onUpdate: () => void (hero.textContent = String(Math.round(state.v))) }, 0)
    rise(tl, el.querySelector('.par-unit'), 0.3)
    reveal(tl, el.querySelector('.par-lede'), 0.5)
    tl.from(el.querySelectorAll('.lane i'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.6, ease: 'expo.out', stagger: 0.09 }, 0.8)
    tl.from(el.querySelector('.now'), { opacity: 0, scaleY: 0, duration: 0.8, ease: 'expo.out' }, 1.8)
    rise(tl, [...el.querySelectorAll('.par-facts > div'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.6)
  },
}
