import { homedir } from 'node:os'
import { join } from 'node:path'
import { commandName, patchAddedLines } from '../acc.js'
import { eachLine, findFiles, parse } from '../read.js'

const home = () => process.env.CODEX_HOME || join(homedir(), '.codex')

export async function codexFiles() {
  const test = (n) => n.startsWith('rollout-') && (n.endsWith('.jsonl') || n.endsWith('.jsonl.zst'))
  return [...(await findFiles(join(home(), 'sessions'), test)), ...(await findFiles(join(home(), 'archived_sessions'), test))]
}

// The leading part of each line holds the event type; only these events are parsed.
const WANTED = ['session_meta', 'turn_context', 'token_usage_record', 'token_count', 'function_call"', 'custom_tool_call"', 'turn_aborted']

/**
 * Codex writes one rollout file per session in ~/.codex/sessions (optionally zstd compressed),
 * and typed prompts to ~/.codex/history.jsonl.
 * Newer versions log one `token_usage_record` per model response. Older versions only log
 * running totals in `token_count` events; there, each change of the total is one response.
 */
export async function collectCodex(acc, files, onFile) {
  const responses = new Set()
  const sessionProjects = new Map()

  for (const file of files) {
    let session = file
    let cwd = null
    let model = null
    const turnModels = new Map()
    const records = []
    const counts = []
    let lastTotal = null

    await eachLine(file, (line) => {
      const head = line.subarray(0, 160).toString()
      if (!WANTED.some((w) => head.includes(w))) return
      const o = parse(line)
      const p = o?.payload
      if (!p) return
      const ts = Date.parse(o.timestamp)
      if (o.type === 'session_meta') {
        session = p.id || p.session_id || session
        cwd = p.cwd || cwd
        sessionProjects.set(session, cwd)
      } else if (o.type === 'turn_context') {
        model = p.model || model
        cwd = p.cwd || cwd
        if (p.turn_id) turnModels.set(p.turn_id, model)
      } else if (o.type === 'token_usage_record') {
        if (p.response_id && responses.has(p.response_id)) return
        if (p.response_id) responses.add(p.response_id)
        records.push({ ts, model: turnModels.get(p.turn_id) ?? model, usage: p.usage })
      } else if (p.type === 'token_count' && p.info?.total_token_usage) {
        const total = p.info.total_token_usage
        if (total.total_tokens === lastTotal?.total_tokens) return
        counts.push({ ts, model, usage: p.info.last_token_usage ?? difference(total, lastTotal) })
        lastTotal = total
      } else if (p.type === 'turn_aborted') {
        if (p.reason === 'interrupted') acc.interrupt({ ts })
      } else if (p.type === 'function_call' || p.type === 'custom_tool_call') {
        for (const call of codexToolCalls(p)) acc.tool({ ts, ...call })
      }
      if (!Number.isNaN(ts)) acc.activity({ agent: 'codex', ts, session, project: cwd })
    })

    for (const r of records.length ? records : counts) {
      const u = r.usage ?? {}
      const cached = u.cached_input_tokens || 0
      acc.usage({
        agent: 'codex',
        ts: r.ts,
        model: r.model ?? 'gpt-5',
        project: cwd,
        session,
        input: Math.max(0, (u.input_tokens || 0) - cached),
        cacheRead: cached,
        cacheWrite: u.cache_write_input_tokens || 0,
        output: u.output_tokens || 0,
      })
    }
    onFile?.(file)
  }

  await eachLine(join(home(), 'history.jsonl'), (line) => {
    const o = parse(line)
    if (typeof o?.text !== 'string' || /^\/|^(exit|quit)$/i.test(o.text.trim())) return
    acc.prompt({ agent: 'codex', ts: o.ts * 1000, session: o.session_id, project: sessionProjects.get(o.session_id), text: o.text })
  }).catch(() => {})
}

function difference(total, previous) {
  return Object.fromEntries(Object.entries(total).map(([k, v]) => [k, Math.max(0, v - (previous?.[k] ?? 0))]))
}

/** Tool calls in one Codex call. Code-mode `exec` calls run several `tools.*` calls inside JavaScript. */
function codexToolCalls(p) {
  const name = p.name ?? ''
  const raw = p.arguments ?? p.input ?? ''
  if (name === 'exec' && typeof raw === 'string' && raw.includes('tools.')) {
    const calls = [...raw.matchAll(/tools\.(\w+)\(/g)].map((m) => ({ name: m[1] }))
    const commands = [...raw.matchAll(/\bcmd:\s*(["'`])((?:\\.|(?!\1).)*)\1/g)].map((m) => commandName(m[2]))
    let c = 0
    for (const call of calls) if (call.name === 'exec_command') call.command = commands[c++] ?? null
    const patch = calls.find((call) => call.name === 'apply_patch')
    if (patch) patch.lines = patchAddedLines(raw)
    return calls
  }
  const full = p.namespace?.startsWith('mcp__') ? `${p.namespace}__${name}` : name
  const call = { name: full }
  if (name === 'apply_patch') call.lines = patchAddedLines(typeof raw === 'string' ? raw : JSON.stringify(raw))
  if (name === 'exec_command' || name === 'shell' || name === 'local_shell') {
    const args = typeof raw === 'string' ? parse(raw) : raw
    const cmd = Array.isArray(args?.command) ? args.command.join(' ') : (args?.cmd ?? args?.command)
    call.command = commandName(String(cmd ?? '').replace(/^(bash|zsh|sh) -l?c /, ''))
  }
  return [call]
}
