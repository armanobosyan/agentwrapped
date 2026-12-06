import { dayShort } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './intro.css'

export const intro: Slide = {
  id: 'intro',
  theme: 'furnace',
  duration: 6,
  ambient: '#ff5a1f',
  render: (d) => `
    <p class="kicker">Agent Wrapped</p>
    <div class="grow"></div>
    <h1 class="hero intro-year" aria-label="${d.year}">${[String(d.year).slice(0, 2), String(d.year).slice(2)]
      .map((pair) => `<span class="intro-row">${[...pair].map((c) => `<span class="mask"><span class="digit">${c}</span></span>`).join('')}</span>`)
      .join('')}</h1>
    <p class="lede intro-lede">You shipped a lot this year. <em>You didn't ship it alone.</em></p>
    <p class="note intro-note">${d.agents.map((a) => a.name).join(' · ')}<br>${d.range ? `${dayShort(d.range.first)} – ${dayShort(d.range.last)}, ${d.year}` : ''}</p>
    <div class="intro-glow"></div>
    ${foot(d)}`,
  enter(el, _d, tl) {
    tl.from(el.querySelector('.intro-glow'), { opacity: 0, scale: 0.5, duration: 3, ease: 'expo.out' }, 0)
    tl.from(el.querySelectorAll('.digit'), { yPercent: 105, duration: 1.4, ease: 'expo.out', stagger: 0.12 }, 0.1)
    tl.from(el.querySelectorAll('.digit'), { color: '#93200f', '--soft': 0, duration: 2.4, ease: 'power2.out', stagger: 0.12 }, 0.1)
    reveal(tl, el.querySelector('.intro-lede'), 0.9)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.intro-note'), el.querySelector('.foot')], 1.3)
  },
}
