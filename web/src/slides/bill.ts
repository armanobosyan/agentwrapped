import { escape, int, money, short } from '../format'
import { foot, odometer, reveal, rise, roll } from '../fx'
import type { Slide } from '../story'
import './bill.css'

export const bill: Slide = {
  id: 'bill',
  theme: 'oxblood',
  duration: 9,
  ambient: '#93200f',
  skip: (d) => d.totals.cost < 1,
  render: (d) => {
    const t = d.totals
    const cost = money(t.cost)
    const top = d.models.slice(0, 5)
    const rest = d.models.slice(5).reduce((n, m) => n + m.cost, 0) + Math.max(0, t.cost - d.models.reduce((n, m) => n + m.cost, 0))
    const others = d.modelCount - top.length
    const generated = new Date(d.generatedAt)
    // The barcode is the year: one bar per week, thicker when the week burned more.
    const weeks: number[] = []
    d.days.tokens.forEach((v, i) => (weeks[Math.floor(i / 7)] = (weeks[Math.floor(i / 7)] ?? 0) + v))
    const max = Math.max(...weeks, 1)
    const bars = weeks.map((w) => `<i style="width:${2 + Math.round((w / max) * 9)}px"></i>`).join('')
    const row = (name: string, tokens: string, price: string) =>
      `<div class="r-row"><span>${escape(name)}</span><span>${tokens}</span><span>${price}</span></div>`
    return `
      <p class="kicker">The bill</p>
      <p class="lede bill-lede">At API prices, your year would cost</p>
      <div class="hero bill-hero" style="font-size:${Math.min(300, Math.floor(1500 / cost.length))}px">${odometer(cost)}</div>
      <p class="note bill-note">${money(t.cost / Math.max(1, t.activeDays))} for every day you showed up</p>
      <div class="grow"></div>
      <div class="receipt">
        <div class="r-head">AGENT WRAPPED<br>RECEIPT ${d.year}-${String(generated.getMonth() + 1).padStart(2, '0')}-${String(generated.getDate()).padStart(2, '0')}</div>
        <div class="r-rule"></div>
        ${top.map((m) => row(m.name, short(m.tokens), money(m.cost))).join('')}
        ${others > 0 ? row(`${others} more model${others === 1 ? '' : 's'}`, '', money(rest)) : ''}
        <div class="r-rule"></div>
        <div class="r-row r-total"><span>TOTAL</span><span>${short(t.tokens)}</span><span>${cost}</span></div>
        <div class="r-rule"></div>
        <div class="r-small">${int(t.sessions)} SESSIONS · ${int(t.prompts)} PROMPTS<br>API LIST PRICES. YOUR PLAN MAY DIFFER.</div>
        <div class="r-barcode">${bars}</div>
      </div>
      ${foot(d)}`
  },
  enter(el, _d, tl) {
    reveal(tl, el.querySelector('.bill-lede'), 0)
    roll(tl, el.querySelector('.bill-hero')!, 0.2, 2.2)
    rise(tl, [el.querySelector('.bill-note'), el.querySelector('.kicker')], 0.8)
    const receipt = el.querySelector('.receipt')!
    tl.from(receipt, { yPercent: 70, rotation: 3, duration: 1.6, ease: 'expo.out' }, 1.2)
    tl.from(receipt, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.6, ease: 'expo.out' }, 1.2)
    tl.from(receipt.querySelectorAll('.r-row, .r-small, .r-barcode i'), { opacity: 0, duration: 0.3, stagger: 0.03 }, 1.5)
    rise(tl, el.querySelector('.foot'), 1)
  },
}
