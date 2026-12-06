import { homedir } from 'node:os'
import { join } from 'node:path'
import { addedLines, commandName } from '../acc.js'
import { eachLine, findFiles, parse } from '../read.js'

export async function piFiles() {
  const dir = process.env.PI_CODING_AGENT_DIR || join(homedir(), '.pi', 'agent')
  return findFiles(join(dir, 'sessions'), (n) => n.endsWith('.jsonl'))
}

/**
 * pi writes one JSONL file per session in ~/.pi/agent/sessions. A forked session copies the
 * entries of its parent, so entries are counted once by id and timestamp.
 */
export async function collectPi(acc, files, onFile) {
  const seen = new Set()
  for (const file of files) {
    let session = file
    let cwd = null
    await eachLine(file, (line) => {
      const o = parse(line)
      if (!o) return
      if (o.type === 'session') {
        session = o.id || session
        cwd = o.cwd || cwd
        return
      }
      const m = o.message
      if (o.type !== 'message' || !m) return
      const key = `${o.id}:${o.timestamp}`
      if (seen.has(key)) return
      seen.add(key)
      const ts = Date.parse(o.timestamp)
      if (Number.isNaN(ts)) return

      if (m.role === 'user') {
        const text = typeof m.content === 'string' ? m.content : (m.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n')
        acc.prompt({ agent: 'pi', ts, session, project: cwd, text })
      } else if (m.role === 'assistant') {
        const u = m.usage ?? {}
        acc.usage({ agent: 'pi', ts, model: m.model, project: cwd, session, input: u.input, output: u.output, cacheRead: u.cacheRead, cacheWrite: u.cacheWrite })
        if (m.stopReason === 'aborted') acc.interrupt({ ts })
        for (const c of m.content ?? []) {
          if (c.type !== 'toolCall') continue
          const args = c.arguments ?? {}
          let lines = 0
          if (c.name === 'write') lines = args.content ? String(args.content).split('\n').length : 0
          if (c.name === 'edit') lines = (args.edits ?? [args]).reduce((n, e) => n + addedLines(e.oldText, e.newText), 0)
          acc.tool({ ts, name: c.name, lines, command: c.name === 'bash' ? commandName(args.command) : null })
        }
      }
    })
    onFile?.(file)
  }
}
