import { zipSync } from 'fflate'
import { domToBlob } from 'modern-screenshot'
import { short } from './format'
import { ICON } from './icons'
import type { Slide } from './story'
import type { Data } from './types'

/** Renders a slide in its finished state: 1080 × 1920 for stories, or 1080 × 1350 for posts. */
export async function renderPng(slide: Slide, d: Data, post = false): Promise<Blob> {
  const host = document.createElement('div')
  host.className = 'export-host'
  const el = document.createElement('section')
  el.className = `slide ${slide.theme}${post ? ' post' : ''}`
  el.innerHTML = post && slide.post ? slide.post(d) : slide.render(d)
  host.append(el)
  document.body.append(host)
  try {
    await document.fonts.ready
    return await domToBlob(el, { width: 1080, height: post ? 1350 : 1920, scale: 1, type: 'image/png' })
  } finally {
    host.remove()
  }
}

/** The same data with project names replaced, for sharing in public. */
export function withoutProjects(d: Data): Data {
  const names = new Map(d.projects.map((p, i) => [p.name, `Project ${String.fromCharCode(65 + i)}`]))
  const hide = (name: string | null | undefined) => (name ? (names.get(name) ?? 'a side project') : name)
  return {
    ...d,
    projects: d.projects.map((p) => ({ ...p, name: names.get(p.name)! })),
    biggestDay: d.biggestDay && { ...d.biggestDay, project: hide(d.biggestDay.project) ?? null },
    sessions: {
      ...d.sessions,
      longestStretch: d.sessions.longestStretch && { ...d.sessions.longestStretch, project: hide(d.sessions.longestStretch.project)! },
    },
  }
}

const fileName = (d: Data, i: number, slide: Slide, post = false) =>
  `agent-wrapped-${d.year}-${String(i + 1).padStart(2, '0')}-${slide.id}${post ? '-post' : ''}.png`

function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

let toastTimer = 0
export function toast(message: string) {
  let el = document.querySelector<HTMLElement>('.toast')
  if (!el) {
    el = document.createElement('div')
    el.className = 'toast'
    el.setAttribute('role', 'status')
    document.body.append(el)
  }
  el.textContent = message
  requestAnimationFrame(() => el!.classList.add('show'))
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => el!.classList.remove('show'), 2200)
}

export function openShare(slides: Slide[], index: number, data: Data, onClose: () => void) {
  const slide = slides[index]
  const hasProjects = data.projects.length > 0
  const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })

  const sheet = document.createElement('div')
  sheet.className = 'sheet'
  sheet.innerHTML = `
    <div class="sheet-panel" role="dialog" aria-label="Share this slide">
      <div class="sheet-preview"><div class="spinner"></div></div>
      <div class="sheet-actions">
        <h2>Share this slide</h2>
        ${slide.post ? '<div class="sizes" role="radiogroup" aria-label="Image size"><button class="on" data-size="story" role="radio" aria-checked="true">Story 9:16</button><button data-size="post" role="radio" aria-checked="false">Post 4:5</button></div>' : ''}
        <p class="size-note">1080 × 1920 PNG, sized for stories.<br>Made on your computer. Nothing is uploaded.</p>
        <button class="pill primary" data-act="save">${ICON.download}<span>Save image</span></button>
        <button class="pill" data-act="copy">${ICON.copy}<span>Copy image</span></button>
        ${canShareFiles ? `<button class="pill" data-act="native">${ICON.share}<span>Share…</span></button>` : ''}
        <button class="pill" data-act="post">${ICON.post}<span>Copy and post on X</span></button>
        <button class="pill" data-act="zip">${ICON.zip}<span>Save all ${slides.length} slides</span></button>
        ${hasProjects ? '<label class="toggle"><input type="checkbox" data-act="hide"> Hide project names</label>' : ''}
      </div>
    </div>`
  document.body.append(sheet)
  requestAnimationFrame(() => sheet.classList.add('open'))

  const preview = sheet.querySelector<HTMLElement>('.sheet-preview')!
  const hide = sheet.querySelector<HTMLInputElement>('[data-act="hide"]')
  const current = () => (hide?.checked ? withoutProjects(data) : data)
  let post = false
  let png: Promise<Blob>

  for (const button of sheet.querySelectorAll<HTMLButtonElement>('[data-size]')) {
    button.addEventListener('click', () => {
      post = button.dataset.size === 'post'
      for (const b of sheet.querySelectorAll<HTMLButtonElement>('[data-size]')) {
        b.classList.toggle('on', b === button)
        b.setAttribute('aria-checked', String(b === button))
      }
      preview.classList.toggle('post', post)
      sheet.querySelector('.size-note')!.innerHTML = `1080 × ${post ? '1350 PNG, sized for feed posts' : '1920 PNG, sized for stories'}.<br>Made on your computer. Nothing is uploaded.`
      refresh()
    })
  }

  const refresh = () => {
    preview.innerHTML = '<div class="spinner"></div>'
    png = renderPng(slide, current(), post)
    png
      .then((blob) => {
        const img = new Image()
        img.alt = 'Preview of the slide image'
        img.src = URL.createObjectURL(blob)
        preview.replaceChildren(img)
      })
      .catch(() => (preview.textContent = 'Could not draw the image.'))
  }
  refresh()
  hide?.addEventListener('change', refresh)

  const close = () => {
    sheet.classList.remove('open')
    removeEventListener('keydown', onKey)
    setTimeout(() => sheet.remove(), 200)
    onClose()
  }
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
  addEventListener('keydown', onKey)
  sheet.addEventListener('click', (e) => e.target === sheet && close())

  const copy = async () => {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
  }

  sheet.querySelector('[data-act="save"]')!.addEventListener('click', async () => {
    download(await png, fileName(data, index, slide, post))
    toast('Saved')
  })
  sheet.querySelector('[data-act="copy"]')!.addEventListener('click', async () => {
    try {
      await copy()
      toast('Copied. Paste it anywhere.')
    } catch {
      toast('This browser blocked copying. Use Save image.')
    }
  })
  sheet.querySelector('[data-act="native"]')?.addEventListener('click', async () => {
    const file = new File([await png], fileName(data, index, slide, post), { type: 'image/png' })
    await navigator.share({ files: [file] }).catch(() => {})
  })
  sheet.querySelector('[data-act="post"]')!.addEventListener('click', async () => {
    const text = `${short(data.totals.tokens)} tokens through my AI agents in ${data.year}. This is my Agent Wrapped.`
    const intent = window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    try {
      await copy()
      toast('Image copied. Paste it into your post.')
    } catch {
      download(await png, fileName(data, index, slide, post))
      toast('Image saved. Attach it to your post.')
    }
    intent?.focus()
  })
  sheet.querySelector('[data-act="zip"]')!.addEventListener('click', async (e) => {
    const button = e.currentTarget as HTMLButtonElement
    const label = button.querySelector('span')!
    button.disabled = true
    const files: Record<string, Uint8Array> = {}
    const d = current()
    for (const [i, s] of slides.entries()) {
      label.textContent = `Drawing ${i + 1} of ${slides.length}…`
      files[fileName(d, i, s)] = new Uint8Array(await (await renderPng(s, d)).arrayBuffer())
    }
    download(new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), `agent-wrapped-${d.year}.zip`)
    label.textContent = `Save all ${slides.length} slides`
    button.disabled = false
    toast('Saved all slides')
  })
}
