// A persona is a time of day plus a working style, for example "Midnight Orchestrator".
// Each style score is about 1 for a typical heavy user; the highest score wins.

const BANDS = [
  { id: 'dawn', from: 5, to: 9 },
  { id: 'day', from: 9, to: 17 },
  { id: 'dusk', from: 17, to: 22 },
  { id: 'midnight', from: 22, to: 29 }, // 22:00 to 05:00
]

export function persona(s) {
  const prompts = s.hours.reduce((a, b) => a + b, 0) || 1
  let time = BANDS[1]
  let best = 0
  for (const band of BANDS) {
    let count = 0
    for (let h = band.from; h < band.to; h++) count += s.hours[h % 24]
    const ratio = count / prompts / ((band.to - band.from) / 24)
    if (ratio > best) [best, time] = [ratio, band]
  }

  const perDay = s.totals.activeDays ? s.totals.tokens / s.totals.activeDays : 0
  const scores = {
    furnace: perDay / 250e6,
    orchestrator: (s.sessions.peak?.count ?? 0) / 4,
    marathoner: (s.sessions.longestStretch?.minutes ?? 0) / 480,
    diplomat: s.human.prompts > 50 ? (s.human.please + s.human.thanks) / s.human.prompts / 0.08 : 0,
    explorer: s.totals.projects / 60,
    builder: s.totals.lines / 1_000_000,
    director: s.human.prompts > 50 ? s.human.interrupts / s.human.prompts / 0.04 : 0,
  }
  const traits = Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([id]) => id)
  return { time: time.id, style: traits[0], traits: traits.slice(0, 3) }
}
