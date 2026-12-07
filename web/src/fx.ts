import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { WEBSITE } from './links'
import type { Data } from './types'

gsap.registerPlugin(SplitText)

/**
 * Heat levels 1-6 split the non-zero values into equal-sized groups (quantiles), so a few huge
 * days do not wash out the rest. Level 7 is kept for the top `hottest` values. Zero stays 0.
 */
export function heatLevels(values: number[], hottest = 0): number[] {
  const nonZero = values.filter((v) => v > 0).sort((a, b) => a - b)
  if (!nonZero.length) return values.map(() => 0)
  const cut = (q: number) => nonZero[Math.min(nonZero.length - 1, Math.floor(q * nonZero.length))]
  const edges = [1, 2, 3, 4, 5].map((i) => cut(i / 6))
  const top = hottest ? nonZero[Math.max(0, nonZero.length - hottest)] : Infinity
  return values.map((v) => {
    if (v <= 0) return 0
    if (v >= top) return 7
    let level = 1
    for (const edge of edges) if (v > edge) level++
    return level
  })
}

/** The color for a heat level: the slide's `--heat` color at rising strength, and `--heat-top` for level 7. */
export function heat(level: number): string {
  if (!level) return 'var(--faint)'
  if (level >= 7) return 'var(--heat-top, #fff)'
  return `color-mix(in oklab, var(--heat) ${Math.round(24 + ((level - 1) / 5) * 76)}%, transparent)`
}

/** A burst of rays, like a prize being revealed. */
export function burst(className = ''): string {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const b = a + Math.PI / 16
    return `<path d="M0,0 L${(Math.cos(a) * 1000).toFixed(0)},${(Math.sin(a) * 1000).toFixed(0)} L${(Math.cos(b) * 1000).toFixed(0)},${(Math.sin(b) * 1000).toFixed(0)} Z"/>`
  }).join('')
  return `<svg class="burst ${className}" viewBox="-500 -500 1000 1000" aria-hidden="true">${rays}</svg>`
}

// Sparkle spots: left and top in percent, and size in pixels. They stay on the edges and the top
// band, away from text. Fixed, so every saved image matches.
const SPARKS = [
  [4, 2.5, 52], [62, 1.5, 30], [30, 1.2, 24], [96.5, 9, 26], [93, 22, 40], [2.5, 40, 34],
  [97.5, 48, 46], [2, 72, 30], [97, 80, 34], [50, 99, 30], [80, 99.2, 26], [22, 99.3, 22],
]

/** Four-point sparkles scattered over the slide. */
export function sparkles(className = ''): string {
  return `<div class="sparkles ${className}" aria-hidden="true">${SPARKS.map(([x, y, s]) => `<i style="left:${x}%;top:${y}%;--s:${s}px"></i>`).join('')}</div>`
}

/** An odometer: each digit is a column that rolls to its value. The markup rests on the final value. */
export function odometer(text: string, className = ''): string {
  const chars = [...text].map((ch) => {
    if (!/\d/.test(ch)) return `<span class="odo-sym">${ch}</span>`
    const strip = Array.from({ length: 30 }, (_, i) => `<span>${i % 10}</span>`).join('')
    return `<span class="odo"><span class="odo-strip" style="transform:translateY(-${20 + Number(ch)}em)" data-d="${ch}">${strip}</span></span>`
  })
  return `<span class="odometer ${className}">${chars.join('')}</span>`
}

export function roll(tl: gsap.core.Timeline, root: Element, at: gsap.Position = 0, length = 2.2) {
  const strips = root.querySelectorAll<HTMLElement>('.odo-strip')
  strips.forEach((strip, i) => {
    const digit = Number(strip.dataset.d)
    tl.fromTo(strip, { y: 0, yPercent: 0 }, { y: 0, yPercent: (-(20 + digit) / 30) * 100, duration: length + i * 0.12, ease: 'expo.out' }, at)
  })
  const syms = root.querySelectorAll('.odo-sym')
  if (syms.length) tl.from(syms, { opacity: 0, duration: 0.6, ease: 'power2.out' }, typeof at === 'number' ? at + 0.5 : at)
}

/** Lines slide up out of a mask, one after another. */
export function reveal(tl: gsap.core.Timeline, el: Element | null, at: gsap.Position = 0, stagger = 0.09) {
  if (!el) return
  const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' })
  tl.from(split.lines, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger }, at)
}

/** Elements rise and fade in. */
export function rise(tl: gsap.core.Timeline, targets: gsap.TweenTarget, at: gsap.Position = 0, stagger = 0.08, y = 40) {
  tl.from(targets, { y, opacity: 0, duration: 1, ease: 'expo.out', stagger }, at)
}

/** Counts a number up inside `el`, showing it with `format`. */
export function count(tl: gsap.core.Timeline, el: Element | null, to: number, format: (n: number) => string, at: gsap.Position = 0, duration = 1.8) {
  if (!el) return
  const state = { v: 0 }
  tl.fromTo(state, { v: 0 }, { v: to, duration, ease: 'expo.out', onUpdate: () => void (el.textContent = format(state.v)) }, at)
}

/** Pops in from small with a springy overshoot. */
export function pop(tl: gsap.core.Timeline, targets: gsap.TweenTarget, at: gsap.Position = 0, stagger = 0.08) {
  tl.from(targets, { scale: 0.3, opacity: 0, duration: 0.8, ease: 'back.out(2.4)', stagger }, at)
}

/** Stickers land on the slide: big and turned, then pressed flat. */
export function slap(tl: gsap.core.Timeline, targets: gsap.TweenTarget, at: gsap.Position = 0, stagger = 0.14) {
  tl.from(targets, { scale: 1.9, rotation: 14, opacity: 0, duration: 0.6, ease: 'back.out(1.7)', stagger }, at)
}

/** Sparkles pop in, then keep twinkling. */
export function twinkle(tl: gsap.core.Timeline, sparks: gsap.TweenTarget, at: gsap.Position = 0) {
  tl.from(sparks, { scale: 0, rotation: -90, duration: 0.6, ease: 'back.out(3)', stagger: 0.05 }, at)
  tl.to(sparks, { scale: 0.45, opacity: 0.5, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: 9, stagger: { each: 0.2, from: 'random' } }, typeof at === 'number' ? at + 0.9 : at)
}

/** Footer on every slide: the website, so a shared slide leads back here, and the year's twelve months as dots. */
export function foot(d: Data): string {
  const levels = heatLevels(d.months.map((m) => m.tokens || m.prompts))
  const dots = levels.map((l) => `<i style="opacity:${l ? (0.22 + l * 0.13).toFixed(2) : 0.12}"></i>`).join('')
  return `<footer class="foot"><span class="site">${WEBSITE}</span><span class="strip">${dots}</span></footer>`
}
