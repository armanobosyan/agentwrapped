import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { creature, googly } from '../creature'
import { foot, reveal, rise, slap } from '../fx'
import { PERSONAS, TIME, personaOf } from '../personas'
import type { Slide } from '../story'
import type { Data } from '../types'
import './persona.css'

// Sticker colors, in order. The persona's own background is skipped.
const STICKERS: [string, string][] = [
  ['#ffffff', '#141118'],
  ['#d2f53c', '#141118'],
  ['#ffd43b', '#141118'],
  ['#8fd6ff', '#141118'],
  ['#ff8fd0', '#141118'],
  ['#141118', '#ffffff'],
]
const SPOTS = ['top:250px;left:-40px;--r:-8deg', 'top:100px;right:-30px;--r:7deg', 'bottom:200px;left:-20px;--r:5deg', 'bottom:110px;right:-14px;--r:-6deg']

/** Facts from the next-strongest traits, then the time of day, as sticker markup. */
export function stickers(d: Data, max = 4): string[] {
  const p = personaOf(d)
  const facts = d.persona.traits
    .map((t) => PERSONAS[t]?.fact(d))
    .filter((f): f is [string, string] => !!f)
    .slice(0, max - 1)
  const items: [string, string][] = [...facts, ['', TIME[d.persona.time]]]
  const colors = STICKERS.filter(([bg]) => bg !== p.bg)
  return items.map(([value, label], i) => {
    const [bg, ink] = colors[i % colors.length]
    return `<span class="sticker" style="--s:${bg};--s-ink:${ink}">${value ? `<b class="num">${value}</b> ` : ''}${label}</span>`
  })
}

/** The burst of rays behind a creature, like a prize being revealed. */
export function burst(className = ''): string {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const b = a + Math.PI / 16
    return `<path d="M0,0 L${(Math.cos(a) * 1000).toFixed(0)},${(Math.sin(a) * 1000).toFixed(0)} L${(Math.cos(b) * 1000).toFixed(0)},${(Math.sin(b) * 1000).toFixed(0)} Z"/>`
  }).join('')
  return `<svg class="burst ${className}" viewBox="-500 -500 1000 1000" aria-hidden="true">${rays}</svg>`
}

export const persona: Slide = {
  id: 'persona',
  theme: 'persona',
  style: (d) => {
    const p = personaOf(d)
    return `--bg:${p.bg};--ink:${p.ink}`
  },
  duration: 10,
  render: (d) => {
    const p = personaOf(d)
    const longest = Math.max(...p.name.split(' ').map((w) => w.length))
    const size = Math.min(170, Math.floor(888 / (longest * 0.6)))
    return `
      <p class="kicker">your ${d.year} era</p>
      <div class="pe-stage">
        ${burst('pe-burst')}
        ${creature(d.persona.type, p.color, 'pe-creature')}
        ${stickers(d).map((s, i) => s.replace('style="', `style="${SPOTS[i]};`)).join('')}
      </div>
      <h2 class="pe-name" style="font-size:${size}px">${p.name}</h2>
      <p class="pe-line">${p.line(d)}</p>
      <p class="note pe-rarity">1 of ${Object.keys(PERSONAS).length} agent types</p>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    const body = el.querySelector<SVGSVGElement>('.pe-creature')!
    googly(body)
    tl.from(el.querySelector('.pe-burst'), { scale: 0, opacity: 0, duration: 1.4, ease: 'expo.out' }, 0.75)
    tl.to(el.querySelector('.pe-burst'), { rotation: 60, duration: 10, ease: 'none' }, 0.75)
    // Drop in, squash on landing, wobble back.
    tl.from(body, { y: -1300, duration: 0.6, ease: 'power2.in' }, 0.15)
    tl.to(body, { scaleY: 0.7, scaleX: 1.24, transformOrigin: '50% 88%', duration: 0.11, ease: 'power1.out' }, 0.75)
    tl.to(body, { scaleY: 1, scaleX: 1, duration: 1, ease: 'elastic.out(1.1, 0.32)' }, 0.86)
    tl.to(body, { scaleY: 1.025, scaleX: 0.985, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 1.9)
    const split = SplitText.create(el.querySelector('.pe-name'), { type: 'words,chars' })
    tl.from(split.chars, { scale: 0, rotation: () => gsap.utils.random(-30, 30), duration: 0.7, ease: 'back.out(2.6)', stagger: 0.035 }, 1.05)
    reveal(tl, el.querySelector('.pe-line'), 1.6)
    slap(tl, el.querySelectorAll('.pe-stage .sticker'), 2, 0.18)
    rise(tl, [el.querySelector('.pe-rarity'), el.querySelector('.foot')], 0.2)
  },
}
