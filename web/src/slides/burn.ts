import { int, words } from '../format'
import { foot, odometer, reveal, rise, roll } from '../fx'
import type { Slide } from '../story'
import './burn.css'

// Common word counts. One token is about three quarters of an English word.
const WORDS_PER_TOKEN = 0.75
const BOOKS: [number, string][] = [
  [1_084_170, 'Every Harry Potter book'],
  [587_287, 'War and Peace'],
  [47_094, 'The Great Gatsby'],
]
const WORDS_PER_PAGE = 300

/** "War and Peace, 676 times." or "About 40 pages." */
function compare(words: number, from: number): string {
  for (const [size, title] of BOOKS.slice(from)) {
    const times = Math.floor(words / size)
    if (times >= 2) return `${title}, ${int(times)} times over.`
  }
  return `About ${int(Math.max(1, words / WORDS_PER_PAGE))} pages.`
}

export const burn: Slide = {
  id: 'burn',
  theme: 'furnace',
  duration: 9,
  ambient: '#ff6a24',
  render: (d) => {
    const t = d.totals
    const [value, unit] = words(t.tokens).split(' ')
    const read = (t.input + t.cacheRead + t.cacheWrite) * WORDS_PER_TOKEN
    const wrote = t.output * WORDS_PER_TOKEN
    return `
      <p class="kicker">Tokens burned</p>
      <p class="lede burn-lede">This year your agents went through</p>
      <div class="hero burn-hero">${odometer(value)}</div>
      <p class="burn-unit">${unit ?? ''} tokens</p>
      <p class="label num burn-exact">${int(t.tokens)} to be exact</p>
      <div class="grow"></div>
      <div class="burn-facts">
        <div class="burn-fact">
          <span class="label">They read</span>
          <p>${words(read)} words. <em>${compare(read, 0)}</em></p>
        </div>
        <div class="burn-fact">
          <span class="label">They wrote</span>
          <p>${words(wrote)} words. <em>${compare(wrote, 1)}</em></p>
        </div>
      </div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.burn-lede'), 0)
    roll(tl, el.querySelector('.burn-hero')!, 0.25, 2.4)
    rise(tl, [el.querySelector('.burn-unit'), el.querySelector('.burn-exact')], 0.9)
    rise(tl, el.querySelectorAll('.burn-fact'), 2.2, 0.35)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.foot')], 0.2)
  },
}
