import './styles.css'
import { slides } from './slides'
import { mountStory } from './story'
import type { Data } from './types'

async function load(): Promise<Data> {
  if (window.__WRAPPED__) return window.__WRAPPED__
  if (import.meta.env.DEV) return (await import('../dev/sample.json')).default as unknown as Data
  throw new Error('This page has no data. Run `npx try-agent-wrapped` to make yours.')
}

const app = document.getElementById('app')!
try {
  const data = await load()
  document.title = `Agent Wrapped ${data.year}`
  await Promise.all([
    document.fonts.load('800 100px Fraunces'),
    document.fonts.load('italic 400 100px Fraunces'),
    document.fonts.load('500 20px "JetBrains Mono"'),
  ])
  mountStory(app, data, slides)
} catch (error) {
  app.innerHTML = `<p style="padding:40px;font-size:14px">${(error as Error).message}</p>`
}
