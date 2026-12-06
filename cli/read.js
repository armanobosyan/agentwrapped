import { createReadStream } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createZstdDecompress } from 'node:zlib'

/** Calls `onLine(buffer)` for every line of a JSONL file. Handles `.zst` files. */
export async function eachLine(file, onLine) {
  let stream = createReadStream(file, { highWaterMark: 1 << 20 })
  if (file.endsWith('.zst')) stream = stream.pipe(createZstdDecompress())
  let pending = []
  for await (const chunk of stream) {
    let start = 0
    let nl
    while ((nl = chunk.indexOf(10, start)) !== -1) {
      const piece = chunk.subarray(start, nl)
      const line = pending.length ? Buffer.concat([...pending, piece]) : piece
      pending = []
      if (line.length) onLine(line)
      start = nl + 1
    }
    if (start < chunk.length) pending.push(chunk.subarray(start))
  }
  if (pending.length) onLine(Buffer.concat(pending))
}

/** Parses a line, or returns null when it is not valid JSON (for example a half-written last line). */
export function parse(line) {
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}

/** Lists files under `dir` (recursively) whose names pass `test`. Missing folders give an empty list. */
export async function findFiles(dir, test) {
  let entries
  try {
    entries = await readdir(dir, { recursive: true, withFileTypes: true })
  } catch {
    return []
  }
  return entries.filter((e) => e.isFile() && test(e.name)).map((e) => join(e.parentPath, e.name))
}
