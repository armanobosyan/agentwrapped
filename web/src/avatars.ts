// Pixel avatars for each agent, drawn on a 20 × 16 grid. Each letter is a color; a dot is empty.

import type { Data } from './types'

interface Sprite {
  /** The tile color behind the sprite. */
  tile: string
  colors: Record<string, string>
  rows: string[]
}

const INK = '#141118'

export const AVATARS: Record<string, Sprite> = {
  // The Claude Code mascot: a wide orange block with tall eyes, short arms and four legs.
  claude: {
    tile: '#8fd6ff',
    colors: { o: '#d97757', s: '#b4583b', k: INK },
    rows: [
      '....................',
      '....................',
      '....................',
      '....oooooooooooo....',
      '....oooooooooooo....',
      '....ookooooookoo....',
      '....ookooooookoo....',
      '..oooooooooooooooo..',
      '..oooooooooooooooo..',
      '....oooooooooooo....',
      '....ssssssssssss....',
      '.....s.s....s.s.....',
      '.....s.s....s.s.....',
      '....................',
      '....................',
      '....................',
    ],
  },
  // Codex: a little computer with a prompt for a face.
  codex: {
    tile: '#d2f53c',
    colors: { c: '#dddbe4', d: '#a9a5b4', k: INK, w: '#ffffff' },
    rows: [
      '....................',
      '....cccccccccccc....',
      '...cccccccccccccc...',
      '...cckkkkkkkkkkcc...',
      '...cckwwkkkkkkkcc...',
      '...cckkwwkkkkkkcc...',
      '...cckkkwwkkkkkcc...',
      '.cccckkwwkkkkkkcccc.',
      '.cccckwwkkkwwwkcccc.',
      '...cckkkkkkkkkkcc...',
      '...cccccccccccccc...',
      '...cccccccccccccc...',
      '....dddddddddddd....',
      '.....dd......dd.....',
      '.....dd......dd.....',
      '....................',
    ],
  },
  // pi: the letter π, walking.
  pi: {
    tile: '#ffd43b',
    colors: { p: '#2d5bff', s: '#1d3fc4', k: INK },
    rows: [
      '....................',
      '....................',
      '..pppppppppppppppp..',
      '.pppppppppppppppppp.',
      '.ppppppkppppkpppppp.',
      '.ppppppkppppkpppppp.',
      '.pppppppppppppppppp.',
      '..ssssssssssssssss..',
      '.....pp......pp.....',
      '.....pp......pp.....',
      '.....pp......pp.....',
      '.....pp......pp.....',
      '...ssss......ssss...',
      '....................',
      '....................',
      '....................',
    ],
  },
  // OpenCode: a round little block with an open mouth, holding up curly braces.
  opencode: {
    tile: '#ff8fd0',
    colors: { w: '#ffffff', g: '#c9c5d3', k: INK },
    rows: [
      '....................',
      '....................',
      '......wwwwwwww......',
      '.....wwwwwwwwww.....',
      '..kk.wwkwwwwkww.kk..',
      '..k..wwkwwwwkww..k..',
      '.k...wwwwwwwwww...k.',
      '..k..wwwwkkwwww..k..',
      '..kk.wwwwkkwwww.kk..',
      '.....wwwwwwwwww.....',
      '.....gggggggggg.....',
      '......gggggggg......',
      '.......gg..gg.......',
      '.......gg..gg.......',
      '....................',
      '....................',
    ],
  },
}

/** A sprite as SVG: one path per color, each pixel a 1 × 1 square. */
export function pixels(s: Sprite): string {
  const paths: Record<string, string> = {}
  s.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const c = row[x]
      let n = 1
      while (row[x + n] === c) n++
      if (c !== '.') paths[c] = `${paths[c] ?? ''}M${x} ${y}h${n}v1h-${n}z`
      x += n
    }
  })
  const fills = Object.entries(paths).map(([c, d]) => `<path fill="${s.colors[c]}" d="${d}"/>`)
  return `<svg viewBox="0 0 20 16" shape-rendering="crispEdges" aria-hidden="true">${fills.join('')}</svg>`
}

/** The avatar of the agent with the most tokens. The CLI only writes a page when some agent was used. */
export const avatarOf = (d: Data): Sprite => AVATARS[d.agents[0].id]
