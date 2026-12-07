import type { Data } from './types'

export interface Tier {
  name: string
  /** The card background. */
  bg: string
  /** A light tint: tiles, bars and the hottest days. */
  light: string
  /** The creature's color. */
  body: string
  /** The badge metal: highlight, base and shadow. */
  metal: [string, string, string]
  /** One line for the card. */
  line: string
}

// Same order and XP thresholds as TIERS in cli/rank.js.
export const TIERS: Tier[] = [
  { name: 'Iron', bg: '#6f6c7e', light: '#d9d7e2', body: '#aba8b8', metal: ['#e6e4ec', '#8f8c9c', '#4a4757'], line: 'Everyone starts somewhere.' },
  { name: 'Bronze', bg: '#a9592f', light: '#f5c9a6', body: '#e3925c', metal: ['#f9d4b2', '#c77a45', '#6e3a1c'], line: 'Warming up.' },
  { name: 'Silver', bg: '#9aa7bb', light: '#e8edf5', body: '#d3dbe8', metal: ['#ffffff', '#b6c2d4', '#66738a'], line: 'Getting the hang of it.' },
  { name: 'Gold', bg: '#f2b632', light: '#fff0b8', body: '#ffd24a', metal: ['#fff4c2', '#efb22a', '#9e690a'], line: 'Certified agent enjoyer.' },
  { name: 'Platinum', bg: '#2fb5a8', light: '#c4f2ec', body: '#65ddd0', metal: ['#dffcf8', '#45c6b9', '#1a7068'], line: 'Agents on speed dial.' },
  { name: 'Emerald', bg: '#24a85e', light: '#c2f0d4', body: '#50d48a', metal: ['#d8f9e6', '#31bd6c', '#136a38'], line: 'Locked in.' },
  { name: 'Diamond', bg: '#3567f0', light: '#cddcff', body: '#7ba6ff', metal: ['#e8efff', '#5a8bff', '#2042ad'], line: 'The agents work for you now.' },
  { name: 'Master', bg: '#7a4fe8', light: '#dccfff', body: '#ae91ff', metal: ['#f0eaff', '#9a74ff', '#4a2aa6'], line: 'Main character energy.' },
  { name: 'Grandmaster', bg: '#d63a2b', light: '#ffd2cb', body: '#ff7360', metal: ['#ffe4de', '#ff5a45', '#951b0e'], line: 'One step from the top.' },
  { name: 'Challenger', bg: '#141118', light: '#ffc933', body: '#ffc933', metal: ['#fff6cc', '#f4b92a', '#94650a'], line: 'Final boss of vibe coding.' },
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
