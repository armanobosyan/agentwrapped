import { escape, int, money, short } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './models.css'

export const models: Slide = {
  id: 'models',
  theme: 'whitehot',
  duration: 8,
  ambient: '#ffd98a',
  skip: (d) => !d.models.length,
  render: (d) => {
    const top = d.models.slice(0, 5)
    const total = d.totals.tokens || 1
    const lede = d.modelCount > 1
      ? `You tried <span class="accent">${int(d.modelCount)}</span> models. <em>One ran the show.</em>`
      : `<em>One model.</em> All year.`
    const rows = top
      .map((m, i) => `
        <li class="${i === 0 ? 'first' : ''}">
          <span class="rank num">${String(i + 1).padStart(2, '0')}</span>
          <span class="name"${i === 0 ? ` style="font-size:${Math.min(150, Math.floor(600 / (m.name.length * 0.52)))}px"` : ''}>${escape(m.name)}</span>
          <span class="share num">${Math.round((m.tokens / total) * 100)}%</span>
          <span class="meta note">${short(m.tokens)} tokens · ${money(m.cost)} · ${int(m.days)} days</span>
        </li>`)
      .join('')
    return `
      <p class="kicker">Your models</p>
      <p class="lede models-lede">${lede}</p>
      <div class="grow"></div>
      <ol class="board">${rows}</ol>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.models-lede'), 0)
    const items = el.querySelectorAll('.board li')
    tl.from(items, { yPercent: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 }, 0.5)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.foot')], 0.8)
  },
}
