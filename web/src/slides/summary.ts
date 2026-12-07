import { inkOn } from '../color'
import { dayShort, escape, int, short } from '../format'
import { burst, heat, heatLevels, pop, rise, slap, sparkles, twinkle } from '../fx'
import { TIME, rankLabel, tierOf } from '../ranks'
import type { Format, Slide } from '../story'
import type { Data } from '../types'
import './summary.css'

// Model colors, in a fixed order. A color equal to the background is skipped.
const SERIES = ['#141118', '#ffffff', '#d2f53c', '#8fd6ff', '#ffd43b', '#ff8fd0']

export const summary: Slide = {
  id: 'summary',
  theme: 'summary',
  // The card takes the tier's color: a gold card, a platinum card, a black card.
  style: (d) => {
    const t = tierOf(d)
    // On the black card the big tile is charcoal, so it still stands out.
    return `--bg:${t.bg};--ink:${inkOn(t.bg)};--me:${t.light};--me-ink:${inkOn(t.light)};--ray-opacity:${t.paint ? 0.28 : 0.14}${t.paint ? `;background:${t.paint}` : ''}`
  },
  duration: 12,
  render: (d) => card(d, 'story'),
  formats: {
    square: (d) => card(d, 'square'),
    wide: (d) => card(d, 'wide'),
  },
  enter(el, _d, tl) {
    tl.from(el.querySelector('.sm-burst'), { scale: 0, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0)
    tl.to(el.querySelector('.sm-burst'), { rotation: 30, duration: 12, ease: 'none' }, 0)
    tl.fromTo(el.querySelector('.sm-sheen'), { xPercent: -60 }, { xPercent: 60, duration: 1.8, ease: 'power2.inOut' }, 0.5)
    twinkle(tl, el.querySelectorAll('.sparkles i'), 0.3)
    tl.from(el.querySelector('.sm-avatar'), { scale: 0, rotation: -40, duration: 0.9, ease: 'back.out(1.8)' }, 0)
    rise(tl, el.querySelectorAll('.sm-id > *'), 0.15, 0.08)
    pop(tl, el.querySelector('.sm-say'), 0.5)
    pop(tl, el.querySelectorAll('.tile'), 0.35, 0.07)
    tl.from(el.querySelectorAll('.sm-bars i'), { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, ease: 'back.out(2)', stagger: 0.03 }, 0.8)
    tl.from(el.querySelectorAll('.sm-mix i'), { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.9)
    tl.from(el.querySelectorAll('.sm-year i:not(.pad)'), { scale: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.0025 }, 1)
    slap(tl, el.querySelectorAll('.sm-head .sticker'), 1.2)
    rise(tl, el.querySelectorAll('.sm-models, .sm-foot'), 1, 0.1)
  },
}

/** A font size that fits `text` into `width` pixels, at most `max`. */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.6)))

function tile(kind: string, value: string, label: string, size: number, extra = '') {
  return `<div class="tile ${kind}"><span class="tile-label">${label}</span><b class="tile-value num" style="font-size:${size}px">${value}</b>${extra}</div>`
}

// Inner widths of the big tile and the small tiles, per format.
const WIDTHS: Record<Format, [number, number, number]> = { story: [540, 232, 232], square: [560, 240, 240], wide: [700, 290, 290] }
const MAX: Record<Format, [number, number, number]> = { story: [240, 150, 96], square: [168, 118, 84], wide: [190, 124, 90] }

/** Tokens per month as small bars. */
function bars(d: Data) {
  const max = Math.max(...d.months.map((m) => m.tokens), 1)
  return `<div class="sm-bars">${d.months.map((m) => `<i style="height:${m.tokens ? Math.max(6, (m.tokens / max) * 100) : 3}%"></i>`).join('')}</div>`
}

/** The last seven days as dots: filled when you worked that day. */
function week(d: Data) {
  const today = new Date()
  const last = d.year === today.getFullYear() ? Math.round((Date.UTC(d.year, today.getMonth(), today.getDate()) - Date.UTC(d.year, 0, 1)) / 86_400_000) : d.days.tokens.length - 1
  const dots = Array.from({ length: 7 }, (_, i) => {
    const k = last - 6 + i
    return `<i class="${d.days.tokens[k] || d.days.prompts[k] ? 'on' : ''}"></i>`
  })
  return `<div class="sm-week">${dots.join('')}</div>`
}

function models(d: Data) {
  const total = d.models.reduce((n, m) => n + m.tokens, 0) || 1
  const colors = SERIES.filter((c) => c !== tierOf(d).bg)
  const top = d.models.slice(0, 4).filter((m) => m.tokens / total >= 0.02)
  const rest = total - top.reduce((n, m) => n + m.tokens, 0)
  const parts = [...top.map((m) => ({ name: m.name, tokens: m.tokens })), ...(rest / total >= 0.01 ? [{ name: 'Other', tokens: rest }] : [])]
  const pct = (t: number) => Math.round((t / total) * 100)
  return `
    <div class="sm-models">
      <div class="sm-models-head"><span class="tile-label">${d.modelCount > 1 ? `${int(d.modelCount)} models` : 'Model'}</span><b>${escape(d.models[0]?.name ?? '')}</b></div>
      <div class="sm-mix">${parts.map((p, i) => `<i style="flex:${p.tokens};background:${colors[i]}"></i>`).join('')}</div>
      <div class="sm-legend">${parts.map((p, i) => `<span><i style="background:${colors[i]}"></i>${escape(p.name)} ${pct(p.tokens) || '<1'}%</span>`).join('')}</div>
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
  const t = d.totals
  const peak = d.sessions.peak.count
  const [big, mid, small] = WIDTHS[format]
  const [bigMax, midMax, smallMax] = MAX[format]
  const small3: [string, string, string][] = [
    ['t-cost', `$${short(t.cost)}`, 'at API prices'],
    peak > 1 ? ['t-peak', String(peak), 'agents at once'] : ['t-peak', int(t.activeDays), 'active days'],
    d.biggestDay ? ['t-hot', dayShort(d.biggestDay.date), 'hottest day'] : ['t-hot', int(t.prompts), 'prompts'],
  ]
  // The three small tiles share one size, set by the longest value.
  const smallSize = Math.min(...small3.map(([, v]) => fit(v, small, smallMax)))
  const tiles = [
    tile('t-tokens', short(t.tokens), 'tokens burned', fit(short(t.tokens), big, bigMax), bars(d)),
    tile('t-streak', int(d.streak.days), d.streak.days === 1 ? 'day in a row' : 'days in a row', fit(int(d.streak.days), mid, midMax), week(d)),
    ...small3.map(([kind, value, label]) => tile(kind, value, label, smallSize)),
  ]
  const longest = Math.max(...label.split(' ').map((w) => w.length))
  const nameSize = { story: Math.min(124, Math.floor(600 / (longest * 0.6))), square: Math.min(104, Math.floor(640 / (longest * 0.6))), wide: Math.min(110, Math.floor(580 / (longest * 0.6))) }[format]
  const say = `${int(d.rank.xp)} XP. ${tier.line}`
  return `
    <div class="sm sm-${format}">
      <div class="sm-bg">${burst('sm-burst')}${sparkles()}<i class="sm-sheen"></i></div>
      <header class="sm-head">
        <img class="sm-avatar" src="${tier.badge}" alt="${label} badge" style="--zoom:${tier.zoom}">
        <div class="sm-id">
          <p class="sm-kicker">my ${d.year} agent rank</p>
          <h2 class="sm-name" style="font-size:${nameSize}px">${label}</h2>
          ${format === 'wide' ? `<p class="sm-say">${say}</p>` : ''}
        </div>
        <span class="sticker sm-time">${TIME[d.time]}</span>
      </header>
      ${format === 'story' ? `<p class="sm-say">${say}</p>` : ''}
      <div class="sm-grid">${tiles.join('')}</div>
      ${format === 'square' ? '' : models(d)}
      ${year(d)}
      <footer class="sm-foot"><span class="cmd">npx agent-wrapped</span><span>agent wrapped ${d.year}</span></footer>
    </div>`
}
