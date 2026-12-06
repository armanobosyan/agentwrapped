import { escape, int } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './projects.css'

export const projects: Slide = {
  id: 'projects',
  theme: 'oxblood',
  duration: 8,
  ambient: '#93200f',
  skip: (d) => !d.projects.length,
  render: (d) => {
    const top = d.projects.slice(0, 5)
    const max = top[0].prompts || 1
    const lede = d.totals.projects > 1
      ? `<span class="accent">${int(d.totals.projects)}</span> projects. Your attention went here:`
      : 'One project had all of you.'
    const rows = top
      .map((p, i) => `
        <li>
          <span class="rank num">${String(i + 1).padStart(2, '0')}</span>
          <div>
            <span class="name">${escape(p.name)}</span>
            <div class="track"><i style="width:${Math.max(2, (p.prompts / max) * 100)}%"></i></div>
            <span class="note">${int(p.prompts)} prompts · ${int(p.days)} ${p.days === 1 ? 'day' : 'days'} · ${int(p.sessions)} sessions</span>
          </div>
        </li>`)
      .join('')
    return `
      <p class="kicker">Projects</p>
      <p class="lede projects-lede">${lede}</p>
      <div class="grow"></div>
      <ol class="projects">${rows}</ol>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.projects-lede'), 0)
    tl.from(el.querySelectorAll('.projects li'), { x: -60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }, 0.5)
    tl.from(el.querySelectorAll('.projects .track i'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.3, ease: 'expo.out', stagger: 0.1 }, 0.8)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.foot')], 0.8)
  },
}
