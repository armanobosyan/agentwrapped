import { escape, int, short } from '../format'
import { foot, reveal, rise } from '../fx'
import type { Slide } from '../story'
import './you.css'

const NOVEL_WORDS = 90_000

export const you: Slide = {
  id: 'you',
  theme: 'paper',
  duration: 9,
  ambient: '#f3ebdf',
  skip: (d) => d.human.prompts < 10,
  render: (d) => {
    const h = d.human
    const novels = h.words / NOVEL_WORDS
    const fav = h.favorite[0]
    const facts: [number, string][] = []
    if (h.please) facts.push([h.please, h.thanks < h.please / 4 ? `times you said please. Thank you? <b>${int(h.thanks)}.</b>` : 'times you said please.'])
    if (h.interrupts) facts.push([h.interrupts, 'times you stopped an agent mid-thought.'])
    if (fav && fav.count >= 5) facts.push([fav.count, `times you typed “${escape(fav.name)}”.`])
    if (h.frustrated) facts.push([h.frustrated, 'prompts that said some version of “still not working”.'])
    if (h.swear) facts.push([h.swear, 'times you swore at your agents.'])
    if (h.questions) facts.push([h.questions, 'questions you asked.'])
    if (h.longest > 50) facts.push([h.longest, 'words in your longest prompt.'])
    return `
      <p class="kicker">And you?</p>
      <p class="lede you-lede">You sent <span class="accent">${int(h.prompts)}</span> prompts. ${short(h.words)} words${novels >= 1 ? `, about ${novels >= 2 ? `${Math.round(novels)} novels` : 'one novel'}` : ''}.</p>
      <div class="grow"></div>
      <div class="you-facts">${facts.slice(0, 4).map(([n, text]) => `<div><b class="num">${int(n)}</b><p>${text}</p></div>`).join('')}</div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.you-lede'), 0)
    tl.from(el.querySelectorAll('.you-facts > div'), { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.22 }, 0.6)
    rise(tl, [el.querySelector('.kicker'), el.querySelector('.foot')], 0.6)
  },
}
