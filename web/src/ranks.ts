import bronze from './art/ranks/bronze.svg'
import challenger from './art/ranks/challenger.svg'
import diamond from './art/ranks/diamond.svg'
import emerald from './art/ranks/emerald.svg'
import gold from './art/ranks/gold.svg'
import grandmaster from './art/ranks/grandmaster.svg'
import iron from './art/ranks/iron.svg'
import master from './art/ranks/master.svg'
import platinum from './art/ranks/platinum.svg'
import silver from './art/ranks/silver.svg'
import type { Data } from './types'

export interface Tier {
  name: string
  /** The rank badge image, and how much to enlarge it: simple badges fill less of their box. */
  badge: string
  zoom: number
  /** The rank slide color. */
  bg: string
  /** A painted background that replaces the plain color, for the top tier. */
  paint?: string
  /** A light tint for the rays on the rank slide. */
  light: string
  /** One line for the card. */
  line: string
}

// Bump's electric blue, darker at the top and lighter at the bottom like its app icon.
const BUMP = 'radial-gradient(90% 45% at 50% 100%, rgba(64, 161, 249, 0.55), rgba(64, 161, 249, 0) 70%), linear-gradient(165deg, #0520f6, #0a55fc)'

// Same order and XP thresholds as TIERS in cli/rank.js. The badges are the Shield set from
// Vector Ranks by RhosGFX (CC0), one colorway and level per tier. Emerald is the Sapphire badge
// recolored green.
export const TIERS: Tier[] = [
  { name: 'Iron', badge: iron, zoom: 1.5, bg: '#5f6874', light: '#d5dbe3', line: 'Everyone starts somewhere.' },
  { name: 'Bronze', badge: bronze, zoom: 1.2, bg: '#a9592f', light: '#f5c9a6', line: 'Warming up.' },
  { name: 'Silver', badge: silver, zoom: 1.2, bg: '#9aa7bb', light: '#e8edf5', line: 'Getting the hang of it.' },
  { name: 'Gold', badge: gold, zoom: 1.2, bg: '#f2b632', light: '#fff0b8', line: 'Certified agent enjoyer.' },
  { name: 'Platinum', badge: platinum, zoom: 1.2, bg: '#2fb5a8', light: '#c4f2ec', line: 'Agents on speed dial.' },
  { name: 'Emerald', badge: emerald, zoom: 1.2, bg: '#24a85e', light: '#c2f0d4', line: 'Locked in.' },
  { name: 'Diamond', badge: diamond, zoom: 1.2, bg: '#2f9bff', light: '#d3ebff', line: 'The agents work for you now.' },
  { name: 'Master', badge: master, zoom: 1, bg: '#7a4fe8', light: '#dccfff', line: 'Main character energy.' },
  { name: 'Grandmaster', badge: grandmaster, zoom: 1, bg: '#d63a2b', light: '#ffd2cb', line: 'One step from the top.' },
  { name: 'Challenger', badge: challenger, zoom: 1, bg: '#0339fe', paint: BUMP, light: '#d2f53c', line: 'Final boss of agents.' },
]

const ROMAN = ['', 'I', 'II', 'III', 'IV']

export const tierOf = (d: Data) => TIERS[Math.min(TIERS.length - 1, Math.max(0, d.rank.tier))]

/** "Diamond II", or "Challenger" from Master up. */
export const rankLabel = (d: Data) => `${tierOf(d).name}${d.rank.division ? ` ${ROMAN[d.rank.division]}` : ''}`

export const roman = (division: number) => ROMAN[division]

/** When most prompts were sent, as a sticker. */
export const TIME: Record<Data['time'], string> = {
  dawn: 'early bird',
  day: '9-to-5 energy',
  dusk: 'after hours',
  midnight: 'night owl',
}
