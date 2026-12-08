import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { addedLines, commandName } from '../acc.js'
import { eachLine, findFiles, parse } from '../read.js'

const ASSISTANT = Buffer.from('"type":"assistant"')
const INTERRUPT = Buffer.from('[Request interrupted by user')
const NOT_PROMPTS = /^([/!]|(exit|quit|clear|q)$)/i
const LIMIT_CHECK = /^\/(usage|rate-limit-options)\b/i

function roots() {
  const dirs = process.env.CLAUDE_CONFIG_DIR ? process.env.CLAUDE_CONFIG_DIR.split(',') : []
  dirs.push(join(homedir(), '.claude'), join(homedir(), '.config', 'claude'))
  return [...new Set(dirs)]
}

export async function claudeFiles() {
  const files = []
  for (const root of roots()) files.push(...(await findFiles(join(root, 'projects'), (n) => n.endsWith('.jsonl'))))
  return files
}

const localDate = (ts) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const noon = (date) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 12).getTime()
}

/**
 * Claude Code sources:
 * - transcripts in ~/.claude/projects (deleted after 30 days by default),
 * - typed prompts in ~/.claude/history.jsonl (kept),
 * - daily token totals in ~/.claude/stats-cache.json (written by `/stats`, kept).
 * Token usage up to the stats cache date comes from the cache; later usage comes from transcripts.
 */
export async function collectClaude(acc, files, onFile) {
  const cache = await readStatsCache()
  const cutoff = cache?.lastComputedDate ?? '' // dates up to here come from the stats cache
  const seen = new Map() // message key -> output tokens counted (one message is split over several lines)
  const toolIds = new Set()
  const interrupts = new Set()
  // Sessions that still have a transcript. Claude Code deletes old ones, and the interrupts in them.
  const kept = new Set(files.map((file) => basename(file, '.jsonl')))
  let oldest = null

  const onAssistant = (o) => {
    const m = o.message
    if (!m?.usage || m.model === '<synthetic>') return
    const ts = Date.parse(o.timestamp)
    if (Number.isNaN(ts)) return
    const date = localDate(ts)
    if (!oldest || date < oldest) oldest = date
    const fromCache = date <= cutoff
    const u = m.usage
    const key = `${m.id}:${o.requestId}`
    const prev = seen.get(key)
    const output = u.output_tokens || 0
    let tokens
    if (prev === undefined) {
      tokens = {
        input: u.input_tokens || 0,
        output,
        cacheRead: u.cache_read_input_tokens || 0,
        cacheWrite: u.cache_creation_input_tokens || 0,
        cacheWrite1h: u.cache_creation?.ephemeral_1h_input_tokens || 0,
      }
      seen.set(key, output)
    } else {
      tokens = { output: Math.max(0, output - prev) }
      if (output > prev) seen.set(key, output)
    }
    const event = { agent: 'claude', ts, model: m.model, project: o.cwd, session: o.sessionId }
    if (fromCache) acc.activity(event)
    else acc.usage({ ...event, ...tokens })

    for (const block of Array.isArray(m.content) ? m.content : []) {
      if (block.type !== 'tool_use' || toolIds.has(block.id)) continue
      toolIds.add(block.id)
      acc.tool({
        ts,
        name: block.name,
        lines: claudeLines(block.name, block.input),
        command: block.name === 'Bash' ? commandName(block.input?.command) : null,
        inTotal: !fromCache,
      })
    }
  }

  for (const file of files) {
    await eachLine(file, (line) => {
      if (line.indexOf(ASSISTANT) !== -1) {
        const o = parse(line)
        if (o?.type === 'assistant') onAssistant(o)
      } else if (line.indexOf(INTERRUPT) !== -1) {
        const o = parse(line)
        const c = o?.type === 'user' ? o.message?.content : null
        const text = typeof c === 'string' ? c : Array.isArray(c) ? c.find((b) => b.type === 'text')?.text : ''
        if (text?.startsWith('[Request interrupted by user') && !interrupts.has(o.uuid)) {
          interrupts.add(o.uuid)
          acc.interrupt({ ts: Date.parse(o.timestamp) })
        }
      }
    })
    onFile?.(file)
  }

  for (const root of roots()) {
    await eachLine(join(root, 'history.jsonl'), (line) => {
      const o = parse(line)
      const text = typeof o?.display === 'string' ? o.display.trim() : ''
      const check = LIMIT_CHECK.exec(text)
      if (check) acc.limitCheck({ ts: o.timestamp, command: check[1].toLowerCase() })
      if (!text || NOT_PROMPTS.test(text)) return
      acc.prompt({ agent: 'claude', ts: o.timestamp, session: o.sessionId ?? `history:${o.project}`, project: o.project, text, transcript: kept.has(o.sessionId) })
    }).catch(() => {})
  }

  if (cache) addStatsCache(acc, cache)
  return { oldestTranscript: oldest, statsCacheDate: cache?.lastComputedDate ?? null }
}

function claudeLines(name, input) {
  if (!input) return 0
  if (name === 'Edit') return addedLines(input.old_string, input.new_string)
  if (name === 'MultiEdit') return (input.edits ?? []).reduce((n, e) => n + addedLines(e.old_string, e.new_string), 0)
  if (name === 'Write') return input.content ? String(input.content).split('\n').length : 0
  if (name === 'NotebookEdit') return input.new_source ? String(input.new_source).split('\n').length : 0
  return 0
}

async function readStatsCache() {
  for (const root of roots()) {
    try {
      const data = JSON.parse(await readFile(join(root, 'stats-cache.json'), 'utf8'))
      if (data?.modelUsage && data.lastComputedDate) return data
    } catch {}
  }
  return null
}

/**
 * The cache has daily totals per model for recent months, and all-time totals per model.
 * Days with a daily total use it. The rest of the all-time total is spread over the older
 * active days by message count. Totals are split into input, output and cache tokens with
 * each model's all-time ratios, so cost can be estimated.
 */
function addStatsCache(acc, cache) {
  const fields = {}
  const remainder = {}
  for (const [model, u] of Object.entries(cache.modelUsage)) {
    const f = { input: u.inputTokens || 0, output: u.outputTokens || 0, cacheRead: u.cacheReadInputTokens || 0, cacheWrite: u.cacheCreationInputTokens || 0 }
    const total = f.input + f.output + f.cacheRead + f.cacheWrite
    if (!total) continue
    fields[model] = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v / total]))
    remainder[model] = total
  }
  const split = (model, tokens) => Object.fromEntries(Object.entries(fields[model]).map(([k, share]) => [k, tokens * share]))

  const daily = (cache.dailyModelTokens ?? []).filter((d) => d.date <= cache.lastComputedDate)
  for (const day of daily) {
    for (const [model, tokens] of Object.entries(day.tokensByModel ?? {})) {
      if (!fields[model] || !tokens) continue
      remainder[model] -= tokens
      acc.usage({ agent: 'claude', ts: noon(day.date), model, cached: true, ...split(model, tokens) })
    }
  }

  const firstDaily = daily.map((d) => d.date).sort()[0] ?? cache.lastComputedDate
  const older = (cache.dailyActivity ?? []).filter((d) => d.date < firstDaily)
  const weight = older.reduce((n, d) => n + (d.messageCount || 0), 0)
  if (weight) {
    for (const [model, rest] of Object.entries(remainder)) {
      if (rest <= 0) continue
      for (const d of older) {
        const tokens = (rest * (d.messageCount || 0)) / weight
        if (tokens) acc.usage({ agent: 'claude', ts: noon(d.date), model, estimated: true, ...split(model, tokens) })
      }
    }
  }

  for (const d of cache.dailyActivity ?? []) {
    if (d.date > cache.lastComputedDate || !acc.inYear(noon(d.date))) continue
    acc.extraToolCalls += d.toolCallCount || 0
    if (d.messageCount) acc.seen(noon(d.date))
  }
}
