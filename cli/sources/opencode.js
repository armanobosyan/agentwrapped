import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { addedLines, commandName } from '../acc.js'

export function opencodeDb() {
  const dir = process.env.XDG_DATA_HOME ? join(process.env.XDG_DATA_HOME, 'opencode') : join(homedir(), '.local', 'share', 'opencode')
  const file = join(dir, 'opencode.db')
  return existsSync(file) ? file : null
}

/** OpenCode keeps sessions, messages and message parts in a SQLite database. */
export async function collectOpencode(acc, file) {
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    const messages = new Map()
    const rows = db.prepare('SELECT m.id, m.session_id AS sid, m.time_created AS t, m.data, s.directory AS dir FROM message m LEFT JOIN session s ON s.id = m.session_id').all()
    for (const row of rows) {
      let data
      try {
        data = JSON.parse(row.data)
      } catch {
        continue
      }
      const project = data.path?.cwd ?? row.dir
      messages.set(row.id, { role: data.role, project, text: [] , ts: row.t, sid: row.sid })
      if (data.role !== 'assistant') continue
      const t = data.tokens ?? {}
      const ts = data.time?.created ?? row.t
      acc.usage({
        agent: 'opencode',
        ts,
        model: data.modelID ?? 'unknown',
        project,
        session: row.sid,
        input: t.input,
        output: t.output,
        cacheRead: t.cache?.read,
        cacheWrite: t.cache?.write,
      })
      if (data.error?.name === 'MessageAbortedError') acc.interrupt({ ts })
    }

    const parts = db
      .prepare(
        `SELECT message_id AS mid, time_created AS t, json_extract(data, '$.type') AS type, json_extract(data, '$.tool') AS tool,
           json_extract(data, '$.state.input') AS input, json_extract(data, '$.text') AS text, json_extract(data, '$.synthetic') AS synthetic
         FROM part WHERE json_extract(data, '$.type') IN ('tool', 'text')`,
      )
      .all()
    for (const part of parts) {
      const message = messages.get(part.mid)
      if (!message) continue
      if (part.type === 'text' && message.role === 'user' && !part.synthetic && part.text) message.text.push(part.text)
      if (part.type !== 'tool' || !part.tool) continue
      let input = {}
      try {
        input = JSON.parse(part.input ?? '{}') ?? {}
      } catch {}
      let lines = 0
      if (part.tool === 'write') lines = input.content ? String(input.content).split('\n').length : 0
      if (part.tool === 'edit') lines = addedLines(input.oldString, input.newString)
      acc.tool({ ts: part.t, name: part.tool, lines, command: part.tool === 'bash' ? commandName(input.command) : null })
    }

    for (const m of messages.values()) {
      if (m.role === 'user' && m.text.length) acc.prompt({ agent: 'opencode', ts: m.ts, session: m.sid, project: m.project, text: m.text.join('\n') })
    }
  } finally {
    db.close()
  }
}
