import { dayShort } from '../format'
import { foot, reveal, rise, slap } from '../fx'
import type { Slide } from '../story'
import './intro.css'

const CREW = ['#d2f53c', '#ffffff', '#ff8fd0', '#ffd43b', '#8fd6ff']

export const intro: Slide = {
  id: 'intro',
  theme: 'blue',
  duration: 6,
  render: (d) => `
    <p class="kicker">agent wrapped</p>
    <div class="grow"></div>
    <h1 class="hero intro-year" aria-label="${d.year}">${[String(d.year).slice(0, 2), String(d.year).slice(2)]
      .map((pair) => `<span class="intro-row">${[...pair].map((c) => `<span class="mask"><span class="digit">${c}</span></span>`).join('')}</span>`)
      .join('')}</h1>
    <p class="lede intro-lede">You shipped a lot this year. <em>You didn't ship it alone.</em></p>
    <div class="intro-crew">${d.agents.map((a, i) => `<span class="sticker" style="--s:${CREW[i % CREW.length]}">${a.name}</span>`).join('')}</div>
    <p class="note intro-note">${d.range ? `${dayShort(d.range.first)} – ${dayShort(d.range.last)}, ${d.year}` : ''}</p>
    ${foot(d)}`,
  enter(el, _d, tl) {
    tl.from(el.querySelectorAll('.digit'), { yPercent: 105, duration: 1.1, ease: 'back.out(1.6)', stagger: 0.1 }, 0.1)
    tl.from(el.querySelectorAll('.digit'), { '--wght': 150, '--rond': 0, duration: 1.6, ease: 'elastic.out(1, 0.45)', stagger: 0.1 }, 0.3)
    reveal(tl, el.querySelector('.intro-lede'), 0.9)
    slap(tl, el.querySelectorAll('.intro-crew .sticker'), 1.3, 0.12)
    rise(tl, [el.querySelector('.intro-note'), el.querySelector('.foot')], 1.4)
  },
}
