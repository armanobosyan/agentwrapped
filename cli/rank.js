// The agent rank: XP from four numbers anyone can check, placed on a ladder from Iron to Challenger.

// Minimum XP for each tier: Iron, Bronze, Silver, Gold, Platinum, Emerald, Diamond, Master, Grandmaster, Challenger.
export const TIERS = [0, 150, 250, 350, 450, 550, 650, 800, 950, 1100]
// Tiers below this one have four divisions, IV (lowest) to I.
const MASTER = 7

/** XP for each part of the year. Tokens count on a log scale: 100 XP for every 10× above a million. */
export function xpParts(s) {
  return {
    tokens: s.totals.tokens > 1e6 ? Math.round((Math.log10(s.totals.tokens) - 6) * 100) : 0,
    days: s.totals.activeDays,
    streak: s.streak.days,
    parallel: Math.min(12, Math.max(0, (s.sessions.peak?.count ?? 1) - 1)) * 25,
  }
}

/** Tier (0 to 9), division (4 to 1, or null from Master up), XP, and the XP range of the current step. */
export function rank(s) {
  const parts = xpParts(s)
  const xp = Object.values(parts).reduce((a, b) => a + b, 0)
  let tier = 0
  while (tier + 1 < TIERS.length && xp >= TIERS[tier + 1]) tier++
  const floor = TIERS[tier]
  const ceil = TIERS[tier + 1] ?? null
  if (tier >= MASTER) return { tier, division: null, xp, parts, from: floor, to: ceil }
  const step = (ceil - floor) / 4
  const done = Math.min(3, Math.floor((xp - floor) / step))
  return { tier, division: 4 - done, xp, parts, from: Math.round(floor + done * step), to: Math.round(floor + (done + 1) * step) }
}

const BANDS = [
  { id: 'dawn', from: 5, to: 9 },
  { id: 'day', from: 9, to: 17 },
  { id: 'dusk', from: 17, to: 22 },
  { id: 'midnight', from: 22, to: 29 }, // 22:00 to 05:00
]

/** The part of the day with the most prompts for its length. */
export function timeOfDay(s) {
  const total = s.hours.reduce((a, b) => a + b, 0) || 1
  let time = BANDS[1]
  let best = 0
  for (const band of BANDS) {
    let count = 0
    for (let h = band.from; h < band.to; h++) count += s.hours[h % 24]
    const ratio = count / total / ((band.to - band.from) / 24)
    if (ratio > best) [best, time] = [ratio, band]
  }
  return time.id
}
