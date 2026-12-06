import { escape, int, short } from '../format'
import { foot, odometer, reveal, rise, roll } from '../fx'
import type { Slide } from '../story'
import './tools.css'

const KINDS: [string, string][] = [
  ['run', 'commands run'],
  ['read', 'files read'],
  ['edit', 'edits'],
  ['mcp', 'MCP calls'],
  ['web', 'web lookups'],
  ['agents', 'subagent calls'],
  ['search', 'searches'],
]

export const tools: Slide = {
  id: 'tools',
  theme: 'furnace',
  duration: 9,
  ambient: '#ff6a24',
  skip: (d) => d.tools.total < 10,
  render: (d) => {
    const c = d.tools.categories
    const counted = Object.values(c).reduce((a, b) => a + b, 0) || 1
    // Category counts can come from fewer days than the total; scale them to the total.
    const scale = d.tools.total / counted
    const kinds = KINDS.filter(([k]) => c[k]).sort((a, b) => c[b[0]] - c[a[0]]).slice(0, 6)
    const favorite = d.tools.commands[0]
    return `
      <p class="kicker">What your agents did</p>
      <p class="lede tools-lede">Your agents made</p>
      <div class="hero tools-hero">${odometer(int(d.tools.total))}</div>
      <p class="tools-unit">tool calls</p>
      <div class="tools-grid">${kinds.map(([k, label]) => `<div><b class="num">${short(c[k] * scale)}</b><span class="label">${label}</span></div>`).join('')}</div>
      <div class="grow"></div>
      <div class="tools-facts">
        ${d.totals.lines ? `<p><b class="num">${short(d.totals.lines)}</b> lines of code written.</p>` : ''}
        ${favorite ? `<p>Favorite command: <code>${escape(favorite.name)}</code>, ${int(favorite.count)} times.</p>` : ''}
      </div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.tools-lede'), 0)
    roll(tl, el.querySelector('.tools-hero')!, 0.2, 2.2)
    rise(tl, el.querySelector('.tools-unit'), 0.7)
    rise(tl, el.querySelectorAll('.tools-grid > div'), 1.2, 0.08)
    rise(tl, [...el.querySelectorAll('.tools-facts p'), el.querySelector('.kicker'), el.querySelector('.foot')], 1.8, 0.12)
  },
}
