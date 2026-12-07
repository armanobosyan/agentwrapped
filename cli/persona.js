// A persona is the working style where a year stands out most, plus the time of day of most prompts.
// Each score is about 1 for a heavy user on that trait. The highest score wins.

const BANDS = [
  { id: 'dawn', from: 5, to: 9 },
  { id: 'day', from: 9, to: 17 },
  { id: 'dusk', from: 17, to: 22 },
  { id: 'midnight', from: 22, to: 29 }, // 22:00 to 05:00
]

// Ratios of prompts mean little below this many prompts.
const MIN_PROMPTS = 50

export function persona(s) {
  const total = s.hours.reduce((a, b) => a + b, 0) || 1
  let time = BANDS[1]
  let best = 0
  for (const band of BANDS) {
    let count = 0
    for (let h = band.from; h < band.to; h++) count += s.hours[h % 24]
    const ratio = count / total / ((band.to - band.from) / 24)
    if (ratio > best) [best, time] = [ratio, band]
  }

  const h = s.human
  const talks = h.prompts >= MIN_PROMPTS
  const perDay = s.totals.activeDays ? s.totals.tokens / s.totals.activeDays : 0
  const scores = {
    whale: perDay / 300e6,
    swarm: (s.sessions.peak?.count ?? 0) / 5,
    lockedin: (s.sessions.longestStretch?.minutes ?? 0) / 360,
    golden: talks ? (h.please + h.thanks) / h.prompts / 0.05 : 0,
    goblin: s.totals.projects / 40,
    shipper: s.totals.lines / 500_000,
    backseat: talks ? h.interrupts / h.prompts / 0.03 : 0,
    yapper: talks ? h.avgWords / 45 : 0,
    dry: talks && h.avgWords ? 7 / h.avgWords : 0,
    nodaysoff: s.streak.days / 60,
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([id]) => id)
  return { type: ranked[0], time: time.id, traits: ranked.slice(1, 4) }
}
