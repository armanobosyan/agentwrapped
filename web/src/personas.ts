import { dayShort, duration, escape, int, short } from './format'
import type { Data, PersonaId } from './types'

export interface Persona {
  name: string
  /** The creature's color. */
  color: string
  /** The background behind the creature, and the text color on it. */
  bg: string
  ink: string
  /** One line about the year, with the number that earned the persona. */
  line(d: Data): string
  /** That number as a sticker: value and label. Null when there is no number to show. */
  fact(d: Data): [string, string] | null
}

const perDay = (d: Data) => d.totals.tokens / Math.max(1, d.totals.activeDays)

export const PERSONAS: Record<PersonaId, Persona> = {
  whale: {
    name: 'Token Whale',
    color: '#2d5bff',
    bg: '#d2f53c',
    ink: '#141118',
    line: (d) => `${short(perDay(d))} tokens a day. The GPUs know you by name.`,
    fact: (d) => (d.totals.tokens ? [short(perDay(d)), 'tokens a day'] : null),
  },
  swarm: {
    name: 'Swarm Lord',
    color: '#7c5cff',
    bg: '#ffd43b',
    ink: '#141118',
    line: (d) => `${d.sessions.peak.count} agents at once. Who's managing who?`,
    fact: (d) => (d.sessions.peak.count > 1 ? [String(d.sessions.peak.count), 'agents at once'] : null),
  },
  lockedin: {
    name: 'Locked In',
    color: '#ff4127',
    bg: '#8fd6ff',
    ink: '#141118',
    line: (d) => {
      const s = d.sessions.longestStretch
      return s ? `${duration(s.minutes)} straight on ${dayShort(s.date)}. Touching grass can wait.` : 'Once you start, nobody can stop you.'
    },
    fact: (d) => (d.sessions.longestStretch ? [duration(d.sessions.longestStretch.minutes), 'in one sitting'] : null),
  },
  golden: {
    name: 'Golden Retriever',
    color: '#ffbe2e',
    bg: '#2d5bff',
    ink: '#ffffff',
    line: (d) => `You said please ${int(d.human.please)} times. When the robots take over, you're safe.`,
    fact: (d) => (d.human.please ? [int(d.human.please), d.human.please === 1 ? 'please' : 'pleases'] : null),
  },
  goblin: {
    name: 'Side Quest Goblin',
    color: '#38c96a',
    bg: '#ff8fd0',
    ink: '#141118',
    line: (d) => `${int(d.totals.projects)} projects. The main quest can wait.`,
    fact: (d) => (d.totals.projects > 1 ? [int(d.totals.projects), 'projects'] : null),
  },
  shipper: {
    name: 'Ship Machine',
    color: '#ff7a1a',
    bg: '#7c5cff',
    ink: '#ffffff',
    line: (d) => `${short(d.totals.lines)} lines of code. Ship first, ask questions never.`,
    fact: (d) => (d.totals.lines ? [short(d.totals.lines), 'lines written'] : null),
  },
  backseat: {
    name: 'Backseat Driver',
    color: '#ff8fd0',
    bg: '#141118',
    ink: '#ffffff',
    line: (d) => `You stopped your agents ${int(d.human.interrupts)} times. Hands off the wheel? Never.`,
    fact: (d) => (d.human.interrupts ? [int(d.human.interrupts), 'interruptions'] : null),
  },
  yapper: {
    name: 'Professional Yapper',
    color: '#3fb5ff',
    bg: '#ff4127',
    ink: '#ffffff',
    line: (d) => `${int(d.human.avgWords)} words per prompt. Your prompts have chapters.`,
    fact: (d) => (d.human.avgWords ? [int(d.human.avgWords), 'words a prompt'] : null),
  },
  dry: {
    name: 'Dry Texter',
    color: '#e6d3a8',
    bg: '#2d5bff',
    ink: '#ffffff',
    line: (d) => {
      const f = d.human.favorite[0]
      const opener = f && f.count >= 10 ? `You typed “${escape(f.name)}” ${int(f.count)} times.` : `${int(d.human.avgWords)} words per prompt.`
      return `${opener} Your agents learned to read the room.`
    },
    fact: (d) => (d.human.avgWords ? [int(d.human.avgWords), d.human.avgWords === 1 ? 'word a prompt' : 'words a prompt'] : null),
  },
  nodaysoff: {
    name: 'No Days Off',
    color: '#d2f53c',
    bg: '#141118',
    ink: '#ffffff',
    line: (d) => `${int(d.streak.days)} days in a row. Rest days are a myth.`,
    fact: (d) => (d.streak.days > 1 ? [int(d.streak.days), 'days in a row'] : null),
  },
}

/** When most prompts were sent, as a sticker. */
export const TIME: Record<Data['persona']['time'], string> = {
  dawn: 'early bird',
  day: '9-to-5 energy',
  dusk: 'after hours',
  midnight: 'night owl',
}

export const personaOf = (d: Data) => PERSONAS[d.persona.type] ?? PERSONAS.goblin
