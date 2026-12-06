import { int, short } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './crew.css'

const COLORS = ['#ff6a24', '#ffd98a', '#d63f12', '#f3ebdf']

export const crew: Slide = {
  id: 'crew',
  theme: 'furnace',
  duration: 8,
  ambient: '#ff6a24',
  skip: (d) => !d.agents.length,
  render: (d) => {
    const total = d.agents.reduce((n, a) => n + a.tokens, 0) || 1
    const lead = d.agents[0]
    const share = Math.round((lead.tokens / total) * 100)
    const lede = d.agents.length === 1
      ? `Just you and <em>${lead.name}.</em> All year.`
      : share >= 60
        ? `<em>${lead.name}</em> carried most of the load.`
        : `You split the work across <em>${d.agents.length} agents.</em>`
    const rows = d.agents
      .map((a, i) => {
        const pct = (a.tokens / total) * 100
        return `
        <div class="agent">
          <div class="agent-top"><b>${a.name}</b><span class="num">${pct >= 1 ? Math.round(pct) : '<1'}%</span></div>
          <div class="agent-bar"><i style="width:${Math.max(0.6, pct)}%;background:${COLORS[i % COLORS.length]}"></i></div>
          <span class="note">${short(a.tokens)} tokens · ${int(a.sessions)} sessions · ${int(a.prompts)} prompts</span>
        </div>`
      })
      .join('')
    return `
      <p class="kicker">Your crew</p>
      <p class="lede crew-lede">${lede}</p>
      <div class="hero crew-share num">${share}%</div>
      <p class="crew-of">of your tokens went through ${lead.name}</p>
      <div class="grow"></div>
      <div class="agents">${rows}</div>
      ${foot(d)}`
  },
  enter(el, d, tl) {
    reveal(tl, el.querySelector('.crew-lede'), 0)
    const share = el.querySelector('.crew-share')!
    const total = d.agents.reduce((n, a) => n + a.tokens, 0) || 1
    const target = Math.round((d.agents[0].tokens / total) * 100)
    const state = { v: 0 }
    tl.fromTo(state, { v: 0 }, { v: target, duration: 1.8, ease: 'expo.out', onUpdate: () => void (share.textContent = `${Math.round(state.v)}%`) }, 0.3)
    rise(tl, el.querySelector('.crew-of'), 0.6)
    tl.from(el.querySelectorAll('.agent-bar i'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.4, ease: 'expo.out', stagger: 0.15 }, 1)
    rise(tl, [...el.querySelectorAll('.agent-top, .agent .note'), el.querySelector('.kicker'), el.querySelector('.foot')], 0.9, 0.06)
  },
}
