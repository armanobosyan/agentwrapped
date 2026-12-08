import { avatarOf, pixels } from '../avatars'
import { escape, int, money, short } from '../format'
import { REPO, WEBSITE } from '../links'
import { heat, heatLevels, pop, rise } from '../fx'
import { pick, remark } from '../facts'
import { rankLabel, tierOf } from '../ranks'
import type { Format, Slide } from '../story'
import type { Data } from '../types'
import './summary.css'

// Model colors, in a fixed order: ink, blue, pink, lime, sky.
const SERIES = ['#141118', '#2d5bff', '#ff8fd0', '#d2f53c', '#8fd6ff']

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
    tl.from(el.querySelector('.sm-avatar'), { scale: 0, rotation: -40, duration: 0.9, ease: 'back.out(1.8)' }, 0)
    // The mascot hops twice, arms up.
    tl.to(el.querySelector('.sm-avatar svg'), { y: -16, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 3 }, 0.75)
    rise(tl, el.querySelectorAll('.sm-id > *'), 0.15, 0.08)
    pop(tl, el.querySelector('.sm-say'), 0.5)
    pop(tl, el.querySelectorAll('.tile'), 0.35, 0.09)
    tl.from(el.querySelectorAll('.sm-bars i'), { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, ease: 'back.out(2)', stagger: 0.03 }, 0.8)
    tl.from(el.querySelectorAll('.sm-mix i'), { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.9)
    tl.from(el.querySelectorAll('.sm-year i:not(.pad)'), { scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.0025 }, 1)
    rise(tl, el.querySelectorAll('.sm-models, .sm-foot'), 1, 0.1)
  },
}

/** A font size that fits `text` (and a half-size unit) into `width` pixels, at most `max`. */
const fit = (text: string, width: number, max: number, unit = '') =>
  Math.min(max, Math.floor(width / ((text.length + unit.length * 0.5 + (unit ? 0.3 : 0)) * 0.6)))

// Inner widths of the tokens tile's number and of a fact tile, per format, and their largest font sizes.
const WIDTHS: Record<Format, [number, number]> = { story: [520, 392], square: [520, 400], wide: [560, 470] }
const MAX: Record<Format, [number, number]> = { story: [180, 116], square: [80, 80], wide: [96, 104] }

/** Tokens per month as small bars. */
function bars(d: Data) {
  const max = Math.max(...d.months.map((m) => m.tokens), 1)
  return `<div class="sm-bars">${d.months.map((m) => `<i style="height:${m.tokens ? Math.max(6, (m.tokens / max) * 100) : 3}%"></i>`).join('')}</div>`
}

function models(d: Data) {
  const total = d.models.reduce((n, m) => n + m.tokens, 0) || 1
  const top = d.models.slice(0, 4).filter((m) => m.tokens / total >= 0.02)
  const rest = total - top.reduce((n, m) => n + m.tokens, 0)
  const parts = [...top.map((m) => ({ name: m.name, tokens: m.tokens })), ...(rest / total >= 0.01 ? [{ name: 'Other', tokens: rest }] : [])]
  const pct = (t: number) => Math.round((t / total) * 100)
  return `
    <div class="sm-models">
      <div class="sm-models-head"><span class="tile-label">${d.modelCount > 1 ? `${int(d.modelCount)} models` : 'Model'}</span><b>${escape(d.models[0]?.name ?? '')}</b></div>
      <div class="sm-mix">${parts.map((p, i) => `<i style="flex:${p.tokens};background:${SERIES[i]}"></i>`).join('')}</div>
      <div class="sm-legend">${parts.map((p, i) => `<span><i style="background:${SERIES[i]}"></i>${escape(p.name)} ${pct(p.tokens) || '<1'}%</span>`).join('')}</div>
    </div>`
}

/** The year as a grid: one column per week, Monday at the top. */
function year(d: Data) {
  const levels = heatLevels(d.days.tokens.map((v, i) => v || (d.days.prompts[i] ? 1 : 0)), 3)
  const offset = (new Date(d.year, 0, 1).getDay() + 6) % 7
  const cells = [...Array.from({ length: offset }, () => '<i class="pad"></i>'), ...levels.map((l) => `<i style="background:${heat(l)}"></i>`)]
  return `<div class="sm-year">${cells.join('')}</div>`
}

function card(d: Data, format: Format) {
  const tier = tierOf(d)
  const label = rankLabel(d)
  const agent = avatarOf(d)
  const [tokensWidth, factWidth] = WIDTHS[format]
  const [tokensMax, factMax] = MAX[format]
  const tokens = short(d.totals.tokens)
  const shown = pick(d, 4)
  // The four facts share one size, set by the longest value.
  const size = Math.min(...shown.map((f) => fit(f.value, factWidth, factMax, f.unit)))
  const facts = shown.map(
    (f, i) => `
      <div class="tile t-fact t-fact-${i}">
        <b class="tile-value num" style="font-size:${size}px">${f.value}${f.unit ? `<small>${f.unit}</small>` : ''}</b>
        <span class="t-fact-label">${f.label}</span>
        ${f.note ? `<span class="t-fact-note">${escape(f.note)}</span>` : ''}
      </div>`,
  )
  const longest = Math.max(...label.split(' ').map((w) => w.length))
  const nameSize = { story: Math.min(124, Math.floor(600 / (longest * 0.6))), square: Math.min(104, Math.floor(640 / (longest * 0.6))), wide: Math.min(110, Math.floor(580 / (longest * 0.6))) }[format]
  const say = `${int(d.rank.xp)} XP. ${remark(d, shown) ?? tier.line}`
  return `
    <div class="sm sm-${format}">
      <header class="sm-head">
        <div class="sm-avatar" role="img" aria-label="${escape(d.agents[0].name)}" style="background:${agent.tile}">${pixels(agent)}</div>
        <div class="sm-id">
          <p class="sm-kicker">my ${d.year} agent rank</p>
          <h2 class="sm-name" style="font-size:${nameSize}px">${label}</h2>
          ${format === 'wide' ? `<p class="sm-say">${say}</p>` : ''}
        </div>
      </header>
      ${format === 'story' ? `<p class="sm-say">${say}</p>` : ''}
      <div class="sm-grid">
        <div class="tile t-tokens">
          <span class="tile-label">tokens burned, ${money(d.totals.cost)} at API prices</span>
          <b class="tile-value num" style="font-size:${fit(tokens, tokensWidth, tokensMax)}px">${tokens}</b>
          ${bars(d)}
        </div>
        ${facts.join('')}
      </div>
      ${format === 'story' ? models(d) : ''}
      ${format === 'square' ? '' : year(d)}
      <footer class="sm-foot"><span class="sm-links"><b>${WEBSITE}</b><span class="cmd">${REPO}</span></span><span class="cmd">npx try-agent-wrapped</span></footer>
    </div>`
}
