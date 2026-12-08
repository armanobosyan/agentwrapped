// The yearly summary written by the CLI (cli/acc.js `summary()` plus the rank and time of day).

export interface Named {
  name: string
  count: number
}

export interface Data {
  v: number
  year: number
  generatedAt: string
  timeZone: string
  range: { first: string; last: string } | null
  estimatedUntil: string | null
  totals: {
    tokens: number
    input: number
    output: number
    cacheRead: number
    cacheWrite: number
    cost: number
    sessions: number
    prompts: number
    words: number
    activeDays: number
    activeHours: number
    toolCalls: number
    lines: number
    projects: number
  }
  days: { tokens: number[]; cost: number[]; prompts: number[] }
  months: { tokens: number; cost: number; prompts: number }[]
  hours: number[]
  weekdays: number[]
  agents: { id: string; name: string; tokens: number; cost: number; prompts: number; sessions: number }[]
  models: { id: string; name: string; agent: string; tokens: number; output: number; cost: number; days: number }[]
  modelCount: number
  projects: { name: string; tokens: number; cost: number; prompts: number; sessions: number; days: number }[]
  tools: {
    total: number
    categories: Record<string, number>
    top: Named[]
    commands: Named[]
    mcp: Named[]
  }
  biggestDay: {
    date: string
    tokens: number
    cost: number
    prompts: number
    sessions: number
    lines: number
    project: string | null
    hours: number[]
    first: string | null
    last: string | null
  } | null
  topDays: { date: string; tokens: number }[]
  /** The day with prompts in the most projects, not counting the home folder. */
  mostProjects: { count: number; date: string } | null
  streak: { days: number; from: string | null; to: string | null; current: number }
  sessions: {
    count: number
    avgMinutes: number
    longestStretch: { minutes: number; date: string; project: string; agent: string } | null
    peak: { count: number; at: string | null; lanes?: [number, number][] }
  }
  human: {
    prompts: number
    words: number
    avgWords: number
    longest: number
    questions: number
    interrupts: number
    /** Prompts whose transcript still exists: the base for `interrupts`. */
    withTranscript: number
    /** Prompts from Friday 6 PM to Saturday 3 AM. */
    fridayNight: number
    /** Times the person typed /usage and /rate-limit-options in Claude Code. */
    usageCommand: number
    rateLimitCommand: number
    please: number
    thanks: number
    sorry: number
    swear: number
    frustrated: number
    ultrathink: number
    favorite: Named[]
    latest: { time: string; date: string } | null
  }
  /** Tier 0 (Iron) to 9 (Challenger), division 4 (IV) to 1 (I) below Master, and the XP range of this step. */
  rank: {
    tier: number
    division: number | null
    xp: number
    parts: { tokens: number; days: number; streak: number; parallel: number }
    from: number
    to: number | null
  }
  /** When most prompts were sent. */
  time: 'dawn' | 'day' | 'dusk' | 'midnight'
}

declare global {
  interface Window {
    __WRAPPED__?: Data
  }
}
