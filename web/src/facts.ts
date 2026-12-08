// Confessions for the last card: facts about how someone works with their agents. Each fact gets a score for
// how unusual it is, so the card can show the four that stand out. A wrap never leaves the computer, so there
// is no one to compare with, and the typical shares below are guesses.
import { clock, day, duration, int, short } from './format'
import type { Data } from './types'

/** A card shows at most one fact of each group. */
type Group = 'manners' | 'hours' | 'weekend' | 'temper' | 'typing' | 'projects'

export interface Fact {
  id: string
  group: Group
  /** The big value, like "726" or "4:59". */
  value: string
  /** A small unit after the value, like "AM" or "%". */
  unit?: string
  /** Completes the value: "times you said please". */
  label: string
  /** A second, quieter line. */
  note?: string
  /** How unusual it is: about 1 is typical. */
  score: number
}

// Guesses of a typical share of prompts.
const TYPICAL = {
  please: 0.02,
  swear: 0.004,
  sorry: 0.005,
  interrupts: 0.02,
  frustrated: 0.008,
  questions: 0.1,
  ultrathink: 0.003,
  midnight: 0.04,
  fridayNight: 0.03,
  limitChecks: 0.005,
}

// A count below this looks like noise on a card. Rare events need fewer.
const MIN = 10
const MIN_RARE = 5

const times = (n: number) => (n === 1 ? 'time' : 'times')
const sum = (values: number[]) => values.reduce((n, v) => n + v, 0)

/** Typed words as something to read. The Lord of the Rings is about 480,000 words, a novel about 80,000, a page 250. */
function book(words: number): string {
  if (words >= 400_000) {
    const n = Math.round(words / 480_000)
    return n <= 1 ? 'About The Lord of the Rings.' : `About The Lord of the Rings, ${n} times over.`
  }
  if (words >= 80_000) {
    const n = Math.round(words / 80_000)
    return n === 1 ? 'About one novel.' : `About ${n} novels.`
  }
  return `About ${int(Math.max(1, Math.round(words / 250)))} pages.`
}

/** The prompts sent between midnight and 5 AM, and their share of all prompts. */
function afterMidnight(d: Data) {
  const count = sum(d.hours.slice(0, 5))
  return { count, share: count / Math.max(1, sum(d.hours)) }
}

/** All facts with something to say, most unusual first. */
export function facts(d: Data): Fact[] {
  const h = d.human
  const share = (n: number, typical: number, base = h.prompts) => n / Math.max(1, base) / typical
  const all: Fact[] = []
  const add = (f: Fact) => {
    if (f.score > 0) all.push(f)
  }

  if (h.please >= MIN) {
    add({
      id: 'please', group: 'manners', value: int(h.please), label: `${times(h.please)} you said please`,
      note: h.thanks < h.please ? `Thank you: ${h.thanks ? `${int(h.thanks)} ${times(h.thanks)}` : 'never'}.` : undefined,
      score: share(h.please, TYPICAL.please),
    })
  } else if (!h.please && h.prompts >= 100) {
    add({ id: 'please', group: 'manners', value: '0', label: 'times you said please', score: 2 })
  }
  if (h.swear >= MIN_RARE) {
    add({ id: 'swear', group: 'manners', value: int(h.swear), label: 'times you swore at your agents', score: share(h.swear, TYPICAL.swear) })
  }
  if (h.sorry >= MIN_RARE) {
    add({ id: 'sorry', group: 'manners', value: int(h.sorry), label: 'times you said sorry to a computer', score: share(h.sorry, TYPICAL.sorry) })
  }

  if (h.latest) {
    const [hh, mm] = h.latest.time.split(':').map(Number)
    // Minutes after 5 AM, so 3 AM counts as later than 11 PM.
    const late = (hh * 60 + mm - 300 + 1440) % 1440
    const [value, unit] = clock(h.latest.time).split(' ')
    add({
      id: 'latest', group: 'hours', value, unit, label: 'your latest prompt', note: day(h.latest.date),
      // Only past 10 PM is late, and past midnight is very late.
      score: late >= 1140 ? 1 + (late - 1140) / 60 : late >= 1020 ? (late - 1020) / 120 : 0,
    })
  }
  const night = afterMidnight(d)
  if (night.count >= MIN && night.share >= 0.08) {
    add({
      id: 'midnight', group: 'hours', value: String(Math.round(night.share * 100)), unit: '%',
      label: 'of your prompts came after midnight', note: 'Midnight to 5 AM.', score: share(night.count, TYPICAL.midnight),
    })
  }
  const stretch = d.sessions.longestStretch
  if (stretch) {
    add({
      id: 'stretch', group: 'hours', value: duration(stretch.minutes), label: 'your longest stretch without a break',
      note: day(stretch.date), score: stretch.minutes / 180,
    })
  }

  if (h.fridayNight >= MIN) {
    add({
      id: 'friday', group: 'weekend', value: int(h.fridayNight), label: 'prompts sent on Friday nights',
      note: 'Fri 6 PM to Sat 3 AM.', score: share(h.fridayNight, TYPICAL.fridayNight),
    })
  }

  if (h.interrupts >= MIN) {
    add({
      id: 'interrupts', group: 'temper', value: int(h.interrupts), label: 'times you stopped your agent mid-answer',
      // Interrupts are only known while a session's transcript exists.
      score: share(h.interrupts, TYPICAL.interrupts, h.withTranscript),
    })
  }
  if (h.frustrated >= MIN) {
    add({
      id: 'frustrated', group: 'temper', value: int(h.frustrated), label: "times you said it still doesn't work",
      score: share(h.frustrated, TYPICAL.frustrated),
    })
  }
  const checks = h.usageCommand + h.rateLimitCommand
  if (checks >= MIN_RARE) {
    const claude = d.agents.find((a) => a.id === 'claude')?.prompts ?? h.prompts
    add({
      id: 'limits', group: 'temper', value: int(checks), label: `${times(checks)} you checked your rate limit`,
      note: [h.usageCommand && `${int(h.usageCommand)} /usage`, h.rateLimitCommand && `${int(h.rateLimitCommand)} /rate-limit-options`]
        .filter(Boolean)
        .join(' · '),
      score: share(checks, TYPICAL.limitChecks, claude),
    })
  }

  if (h.words) {
    add({ id: 'words', group: 'typing', value: short(h.words), label: 'words you typed', note: book(h.words), score: Math.log10(h.words / 1000) })
  }
  const per = d.totals.toolCalls / Math.max(1, h.prompts)
  if (per >= 2) {
    add({ id: 'per', group: 'typing', value: int(per), label: 'tool calls for every prompt you typed', score: per / 10 })
  }
  if (h.questions >= MIN) {
    add({ id: 'questions', group: 'typing', value: int(h.questions), label: 'questions you asked', score: share(h.questions, TYPICAL.questions) })
  }
  if (h.longest) {
    add({ id: 'longest', group: 'typing', value: int(h.longest), label: 'words in your longest prompt', score: h.longest / 600 })
  }
  if (h.ultrathink >= MIN_RARE) {
    add({ id: 'ultrathink', group: 'typing', value: int(h.ultrathink), label: 'times you typed ultrathink', score: share(h.ultrathink, TYPICAL.ultrathink) })
  }

  if (d.mostProjects && d.mostProjects.count >= 4) {
    add({
      id: 'hopper', group: 'projects', value: int(d.mostProjects.count), label: 'projects in a single day',
      note: day(d.mostProjects.date), score: d.mostProjects.count / 4,
    })
  }
  // The home folder isn't a project.
  const top = d.projects.find((p) => p.name !== '~' && p.name !== 'unknown')
  const focus = top ? top.prompts / Math.max(1, h.prompts) : 0
  if (d.totals.projects >= 2 && focus >= 0.5) {
    add({
      id: 'focus', group: 'projects', value: String(Math.round(focus * 100)), unit: '%',
      label: 'of your prompts went to one project', note: 'Locked in.', score: focus / 0.25,
    })
  }

  return all.sort((a, b) => b.score - a.score)
}

/** The `n` facts for a card: the best of each group first, then the next most unusual. */
export function pick(d: Data, n: number): Fact[] {
  const all = facts(d)
  const best = new Map<Group, Fact>()
  for (const f of all) if (!best.has(f.group)) best.set(f.group, f)
  const chosen = [...best.values()].slice(0, n)
  for (const f of all) if (chosen.length < n && !chosen.includes(f)) chosen.push(f)
  return chosen.sort((a, b) => b.score - a.score)
}

/** What the agent says about a fact the tiles don't show, or null when nothing stands out. */
export function remark(d: Data, shown: Fact[]): string | null {
  const ids = new Set(shown.map((f) => f.id))
  const h = d.human
  if (!ids.has('please') && h.please >= 20 && h.thanks < h.please / 5) {
    return `You said please ${int(h.please)} times and thank you ${h.thanks ? `${int(h.thanks)} ${times(h.thanks)}` : 'never'}. I kept count.`
  }
  if (ids.has('midnight') || ids.has('latest')) return null
  const night = afterMidnight(d)
  if (night.share >= 0.15) return `${Math.round(night.share * 100)}% of your prompts came after midnight. Go to bed.`
  if (h.latest && h.latest.time >= '02:00' && h.latest.time < '05:00') return `Your latest prompt came at ${clock(h.latest.time)}. Go to bed.`
  return null
}
