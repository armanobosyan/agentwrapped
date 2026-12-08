import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { addedLines, commandName, createAcc, patchAddedLines, projectName } from '../cli/acc.js'
import { rank, timeOfDay, xpParts } from '../cli/rank.js'
import { costOf, modelName } from '../cli/pricing.js'
import { claudeFiles, collectClaude } from '../cli/sources/claude.js'
import { codexFiles, collectCodex } from '../cli/sources/codex.js'
import { collectPi, piFiles } from '../cli/sources/pi.js'

const home = mkdtempSync(join(tmpdir(), 'agentwrapped-test-'))
process.env.HOME = home
process.env.CODEX_HOME = join(home, '.codex')
process.env.PI_CODING_AGENT_DIR = join(home, '.pi', 'agent')

const write = (path, rows) => {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, rows.map((r) => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n') + '\n')
}
const at = (day, hour, minute = 0) => new Date(2026, 2, day, hour, minute).toISOString()

test('Claude Code: counts split messages once, skips synthetic replies, reads history and interrupts', async () => {
  const usage = { input_tokens: 10_000, output_tokens: 5, cache_read_input_tokens: 1_000_000, cache_creation_input_tokens: 200_000, cache_creation: { ephemeral_1h_input_tokens: 200_000 } }
  const assistant = (id, content, output, ts = at(10, 14)) => ({
    type: 'assistant',
    timestamp: ts,
    sessionId: 's1',
    cwd: '/work/app',
    requestId: `req-${id}`,
    message: { id, model: 'claude-opus-5-5', content: [content], usage: { ...usage, output_tokens: output } },
  })
  write(join(home, '.claude/projects/-work-app/s1.jsonl'), [
    assistant('m1', { type: 'thinking', thinking: '' }, 3),
    assistant('m1', { type: 'tool_use', id: 't1', name: 'Edit', input: { old_string: 'a\nb', new_string: 'a\nb\nc\nd' } }, 5),
    assistant('m1', { type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'cd /work/app && git status --short' } }, 5),
    { type: 'assistant', timestamp: at(10, 14, 5), sessionId: 's1', message: { id: 'x', model: '<synthetic>', content: [], usage } },
    { type: 'user', uuid: 'u1', timestamp: at(10, 14, 6), message: { content: [{ type: 'text', text: '[Request interrupted by user]' }] } },
    '{"type":"assistant", broken line',
  ])
  write(join(home, '.claude/history.jsonl'), [
    { display: 'an idea from before the transcripts', timestamp: Date.parse(at(2, 9)), project: '/work/app', sessionId: 's0' },
    { display: 'please fix the login bug', timestamp: Date.parse(at(10, 14)), project: '/work/app', sessionId: 's1' },
    { display: '/clear', timestamp: Date.parse(at(10, 14, 1)), project: '/work/app', sessionId: 's1' },
    { display: 'exit', timestamp: Date.parse(at(10, 14, 2)), project: '/work/app', sessionId: 's1' },
    { display: '/usage', timestamp: Date.parse(at(10, 14, 3)), project: '/work/app', sessionId: 's1' },
    { display: '/rate-limit-options', timestamp: Date.parse(at(10, 14, 4)), project: '/work/app', sessionId: 's1' },
  ])

  const acc = createAcc(2026)
  await collectClaude(acc, await claudeFiles())
  const s = acc.summary()
  assert.equal(s.totals.tokens, 1_210_005)
  assert.equal(s.totals.output, 5)
  assert.equal(s.totals.prompts, 2)
  assert.equal(s.human.please, 1)
  assert.equal(s.human.interrupts, 1)
  // The first prompt's session has no transcript, so an interrupt in it could not be seen.
  assert.equal(s.human.withTranscript, 1)
  assert.equal(s.human.usageCommand, 1)
  assert.equal(s.human.rateLimitCommand, 1)
  assert.equal(s.tools.total, 2)
  assert.equal(s.totals.lines, 2)
  assert.deepEqual(s.tools.commands, [{ name: 'git status', count: 1 }])
  assert.equal(s.projects[0].name, 'app')
  // Opus 5.5 per 1M tokens: $4 input, $20 output, $0.20 cache read, $8 for a 1-hour cache write.
  assert.equal(s.totals.cost, 1.84)
})

test('Claude Code: uses the stats cache up to its date and spreads older totals by message count', async () => {
  write(join(home, '.claude/stats-cache.json'), [
    {
      lastComputedDate: '2026-03-05',
      dailyActivity: [
        { date: '2026-03-01', messageCount: 30, toolCallCount: 4 },
        { date: '2026-03-02', messageCount: 10, toolCallCount: 1 },
        { date: '2026-03-04', messageCount: 5, toolCallCount: 2 },
      ],
      dailyModelTokens: [{ date: '2026-03-04', tokensByModel: { 'claude-opus-5-5': 600 } }],
      modelUsage: { 'claude-opus-5-5': { inputTokens: 0, outputTokens: 400, cacheReadInputTokens: 1600, cacheCreationInputTokens: 0 } },
    },
  ])
  const acc = createAcc(2026)
  await collectClaude(acc, await claudeFiles())
  const s = acc.summary()
  const day = (d) => s.days.tokens[acc.dayIndex(new Date(2026, 2, d, 12).getTime())]
  assert.equal(day(4), 600) // daily total from the cache
  assert.equal(day(1), 1050) // (2000 - 600) * 30 / 40
  assert.equal(day(2), 350)
  assert.equal(day(10), 1_210_005) // transcript day after the cache date
  assert.equal(s.estimatedUntil, '2026-03-02')
  assert.equal(s.biggestDay.date, '2026-03-10') // estimated days never count as the biggest day
  assert.equal(s.tools.total, 2 + 7)
})

test('Codex: one usage record per response, zstd files, code-mode tool calls, history prompts', async () => {
  const dir = join(home, '.codex/sessions/2026/03/12')
  const rows = [
    { timestamp: at(12, 9), type: 'session_meta', payload: { id: 'c1', cwd: '/work/api' } },
    { timestamp: at(12, 9), type: 'turn_context', payload: { turn_id: 't1', model: 'gpt-5.5', cwd: '/work/api' } },
    { timestamp: at(12, 9, 1), type: 'token_usage_record', payload: { turn_id: 't1', response_id: 'r1', usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50 } } },
    { timestamp: at(12, 9, 1), type: 'token_usage_record', payload: { turn_id: 't1', response_id: 'r1', usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50 } } },
    { timestamp: at(12, 9, 1), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 50, total_tokens: 1050 } } } },
    { timestamp: at(12, 9, 2), type: 'response_item', payload: { type: 'custom_tool_call', name: 'exec', input: 'await tools.exec_command({cmd: "npm test"}); await tools.apply_patch("*** Begin Patch\\n+one\\n+two\\n*** End Patch")' } },
    { timestamp: at(12, 9, 3), type: 'event_msg', payload: { type: 'turn_aborted', reason: 'interrupted' } },
  ]
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'rollout-2026-03-12-c1.jsonl.zst'), zstdCompressSync(rows.map((r) => JSON.stringify(r)).join('\n')))
  // An older file with running totals only.
  write(join(dir, 'rollout-2026-03-12-c2.jsonl'), [
    { timestamp: at(12, 10), type: 'session_meta', payload: { id: 'c2', cwd: '/work/api' } },
    { timestamp: at(12, 10, 1), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10, total_tokens: 110 } } } },
    { timestamp: at(12, 10, 1), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10, total_tokens: 110 } } } },
    { timestamp: at(12, 10, 2), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 300, cached_input_tokens: 100, output_tokens: 30, total_tokens: 330 } } } },
  ])
  write(join(home, '.codex/history.jsonl'), [{ session_id: 'c1', ts: Date.parse(at(12, 9)) / 1000, text: 'add rate limiting' }])

  const acc = createAcc(2026)
  await collectCodex(acc, await codexFiles())
  const s = acc.summary()
  assert.equal(s.totals.tokens, 1050 + 330)
  assert.equal(s.totals.cacheRead, 800 + 100)
  assert.equal(s.models[0].name, 'GPT-5.5')
  assert.equal(s.tools.total, 2)
  assert.equal(s.totals.lines, 2)
  assert.deepEqual(s.tools.commands, [{ name: 'npm test', count: 1 }])
  assert.equal(s.human.interrupts, 1)
  assert.equal(s.projects[0].name, 'api')
  assert.equal(s.projects[0].prompts, 1)
})

test('pi: counts entries copied into a forked session once', async () => {
  const entry = { type: 'message', id: 'a1', timestamp: at(15, 20), message: { role: 'assistant', model: 'gpt-6-sol', usage: { input: 100, output: 20, cacheRead: 900, cacheWrite: 0 }, content: [{ type: 'toolCall', name: 'write', arguments: { content: 'x\ny\nz' } }] } }
  const prompt = { type: 'message', id: 'p1', timestamp: at(15, 19, 59), message: { role: 'user', content: [{ type: 'text', text: 'build it' }] } }
  write(join(home, '.pi/agent/sessions/--work-cli--/a.jsonl'), [{ type: 'session', id: 'pa', cwd: '/work/cli' }, prompt, entry])
  write(join(home, '.pi/agent/sessions/--work-cli--/b.jsonl'), [{ type: 'session', id: 'pb', cwd: '/work/cli' }, prompt, entry])
  const acc = createAcc(2026)
  await collectPi(acc, await piFiles())
  const s = acc.summary()
  assert.equal(s.totals.tokens, 1020)
  assert.equal(s.totals.prompts, 1)
  assert.equal(s.totals.lines, 3)
})

test('summary: streaks, sessions running at once, and the time of day', () => {
  const acc = createAcc(2026)
  for (const day of [1, 2, 3, 5]) acc.prompt({ agent: 'claude', ts: new Date(2026, 0, day, 23).getTime(), session: `d${day}`, project: '/p', text: 'go' })
  for (const session of ['a', 'b', 'c']) {
    for (let m = 0; m < 30; m += 5) acc.activity({ agent: 'claude', ts: new Date(2026, 0, 10, 9, m).getTime(), session, project: '/p' })
  }
  const s = acc.summary()
  assert.equal(s.streak.days, 3)
  assert.equal(s.streak.from, '2026-01-01')
  assert.equal(s.sessions.peak.count, 3)
  assert.equal(s.sessions.longestStretch.minutes, 26)
  assert.equal(timeOfDay(s), 'midnight')
})

test('summary: Friday nights and the day with the most projects', () => {
  const acc = createAcc(2026)
  const prompt = (day, hour, project) => acc.prompt({ agent: 'claude', ts: new Date(2026, 0, day, hour).getTime(), session: project, project, text: 'go' })
  // January 2, 2026 is a Friday.
  prompt(2, 17, '/a') // too early
  prompt(2, 18, '/a')
  prompt(3, 2, '/a')
  prompt(3, 3, '/a') // too late
  for (const project of ['/a', '/b', '/c', home, '']) prompt(6, 10, project)
  const s = acc.summary()
  assert.equal(s.human.fridayNight, 2)
  assert.deepEqual(s.mostProjects, { count: 3, date: '2026-01-06' })
})

test('rank: XP from tokens, days, streak and agents at once, then tier and division', () => {
  const year = (tokens, activeDays, streak, peak) => ({ totals: { tokens, activeDays }, streak: { days: streak }, sessions: { peak: { count: peak } } })
  assert.deepEqual(xpParts(year(1e9, 100, 20, 3)), { tokens: 300, days: 100, streak: 20, parallel: 50 })
  assert.equal(xpParts(year(5e5, 0, 0, 1)).tokens, 0)
  assert.equal(xpParts(year(0, 0, 0, 40)).parallel, 300)

  const at = (xp) => rank(year(0, xp, 0, 1))
  assert.deepEqual([at(0).tier, at(0).division], [0, 4])
  assert.deepEqual([at(149).tier, at(149).division], [0, 1])
  assert.deepEqual([at(150).tier, at(150).division, at(150).from, at(150).to], [1, 4, 150, 175])
  assert.deepEqual([at(800).tier, at(800).division, at(800).to], [7, null, 950])
  assert.deepEqual([at(1300).tier, at(1300).to], [9, null])
  // A heavy year: 138B tokens, 304 days, a 190-day streak, 9 agents at once.
  assert.equal(rank(year(138e9, 304, 190, 9)).xp, 1208)
})

test('helpers', () => {
  assert.equal(addedLines('a\nb\nc', 'a\nB\nc\nd'), 2)
  assert.equal(patchAddedLines('*** Begin Patch\n+++ b/x\n+new\n-old\n context'), 1)
  assert.equal(commandName('FOO=1 npx vitest run'), 'vitest')
  assert.equal(commandName('cd ~/x; for f in *; do echo $f; done'), 'for')
  assert.equal(projectName('/Users/me/code/app/.claude/worktrees/fix-bug'), 'app')
  assert.equal(modelName('claude-haiku-4-5-20251001'), 'Haiku 4.5')
  assert.equal(modelName('claude-3-5-haiku-20241022'), 'Haiku 3.5')
  assert.equal(modelName('gpt-5.3-codex-spark'), 'GPT-5.3 Codex Spark')
  assert.equal(costOf('gpt-5.5', { input: 1e6, output: 1e6, cacheRead: 1e6 }), 5 + 30 + 0.5)
  assert.equal(costOf('claude-opus-9', { input: 1e6 }), 4) // unknown version: newest Opus price
  assert.equal(costOf('qwen3:30b', { input: 1e6 }), 0)
})
