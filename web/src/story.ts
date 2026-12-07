import { gsap } from 'gsap'
import { slap } from './fx'
import { ICON } from './icons'
import { openShare } from './share'
import type { Data } from './types'

/** Image sizes: story 1080 × 1920, square 1080 × 1080, wide 1920 × 1080. */
export type Format = 'story' | 'square' | 'wide'

export interface Slide {
  id: string
  /** Color theme class, for example blue, lime or paper. */
  theme: string
  /** Inline CSS variables for themes that depend on the data. */
  style?(d: Data): string
  /** Seconds on screen before moving on. */
  duration: number
  /** Markup of the finished slide. Animations only add motion on top of it. */
  render(d: Data): string
  /** Markup for the other image sizes this slide can be saved in. */
  formats?: Partial<Record<Exclude<Format, 'story'>, (d: Data) => string>>
  enter?(el: HTMLElement, d: Data, tl: gsap.core.Timeline): void
  skip?(d: Data): boolean
}

// `?at=3` opens on the fourth slide; `?still` shows finished slides without motion or timers.
const params = new URLSearchParams(location.search)
const still = params.has('still')
const reducedMotion = still || matchMedia('(prefers-reduced-motion: reduce)').matches
const HOLD_MS = 220

export function mountStory(root: HTMLElement, d: Data, all: Slide[]) {
  const slides = all.filter((s) => !s.skip?.(d))
  root.innerHTML = `
    <div class="ambient"></div>
    <div class="viewport">
      <div class="card">
        <div class="slides"></div>
        <div class="progress">${slides.map(() => '<i><b></b></i>').join('')}</div>
      </div>
    </div>
    <button class="arrow left" aria-label="Previous slide">${ICON.left}</button>
    <button class="arrow right" aria-label="Next slide">${ICON.right}</button>
    <div class="chrome bottom">
      <button class="pill" data-act="pause" aria-label="Pause">${ICON.pause}</button>
      <button class="pill" data-act="replay" hidden>${ICON.replay}<span>Replay</span></button>
      <button class="pill primary" data-act="share">${ICON.share}<span>Share this slide</span></button>
      <span class="hint">← → move · space pause</span>
    </div>`

  const card = root.querySelector<HTMLElement>('.card')!
  const stack = root.querySelector<HTMLElement>('.slides')!
  const bars = [...root.querySelectorAll<HTMLElement>('.progress b')]
  const left = root.querySelector<HTMLButtonElement>('.arrow.left')!
  const right = root.querySelector<HTMLButtonElement>('.arrow.right')!
  const pauseButton = root.querySelector<HTMLButtonElement>('[data-act="pause"]')!
  const replayButton = root.querySelector<HTMLButtonElement>('[data-act="replay"]')!

  let index = -1
  let current: { el: HTMLElement; tl: gsap.core.Timeline } | null = null
  let bar: gsap.core.Tween | null = null
  let paused = false
  let hiddenPause = false

  function fit() {
    const vw = innerWidth
    const vh = innerHeight
    const compact = vw < 640
    root.classList.toggle('compact', compact)
    card.classList.toggle('full', compact)
    // Room under the card for the buttons.
    const room = compact ? 72 : 84
    const scale = compact ? Math.min(vw / 1080, (vh - room) / 1920) : Math.min((vh - room - 48) / 1920, (vw - 220) / 1080)
    const x = (vw - 1080 * scale) / 2
    const y = compact ? Math.max(0, (vh - room - 1920 * scale) / 2) : (vh - room - 1920 * scale) / 2 + 12
    card.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    left.style.left = `${x - 76}px`
    right.style.left = `${x + 1080 * scale + 24}px`
  }

  function setPaused(value: boolean) {
    paused = value
    if (value) {
      bar?.pause()
      current?.tl.pause()
    } else {
      bar?.resume()
      current?.tl.resume()
    }
    pauseButton.innerHTML = value ? ICON.play : ICON.pause
    pauseButton.setAttribute('aria-label', value ? 'Play' : 'Pause')
  }

  /** Shows slide `next`. A new slide grows out of a circle at `from` (percent of the card). */
  function go(next: number, from?: [number, number]) {
    if (next < 0 || next >= slides.length || next === index) return
    const forward = next > index
    const slide = slides[next]
    const previous = current
    const [fx, fy] = from ?? [forward ? 86 : 14, 50]

    // Drop anything older than the slide we are leaving.
    for (const el of [...stack.children]) if (el !== previous?.el) el.remove()

    const el = document.createElement('section')
    el.className = `slide ${slide.theme}`
    el.setAttribute('style', slide.style?.(d) ?? '')
    el.innerHTML = slide.render(d)
    stack.append(el)
    card.style.setProperty('--ink', getComputedStyle(el).getPropertyValue('--ink'))
    // The light around the card on large screens is the slide's own color.
    document.documentElement.style.setProperty('--ambient', getComputedStyle(el).getPropertyValue('--bg'))

    const tl = gsap.timeline({ paused: true })
    if (!reducedMotion) {
      if (previous) {
        tl.fromTo(el, { clipPath: `circle(0% at ${fx}% ${fy}%)` }, { clipPath: `circle(150% at ${fx}% ${fy}%)`, duration: 0.8, ease: 'power3.inOut' }, 0)
        tl.to(previous.el, { scale: 0.9, transformOrigin: `${fx}% ${fy}%`, duration: 0.8, ease: 'power3.inOut' }, 0)
      }
      const inner = gsap.timeline()
      slide.enter?.(el, d, inner)
      const kicker = el.querySelector('.kicker')
      if (kicker) slap(inner, kicker, 0.05)
      tl.add(inner, previous ? 0.45 : 0.1)
    }
    tl.call(() => {
      previous?.tl.kill()
      previous?.el.remove()
    }, [], reducedMotion ? 0 : 0.9)

    current = { el, tl }
    index = next
    bars.forEach((b, i) => gsap.set(b, { scaleX: i < next ? 1 : 0 }))
    left.disabled = next === 0
    right.disabled = next === slides.length - 1
    replayButton.hidden = next !== slides.length - 1
    pauseButton.hidden = next === slides.length - 1

    bar?.kill()
    bar = gsap.fromTo(bars[next], { scaleX: 0 }, {
      scaleX: 1,
      duration: slide.duration,
      ease: 'none',
      onComplete: () => go(index + 1),
    })
    tl.play()
    if (paused) {
      bar.pause()
      tl.pause()
    }
  }

  // Tap the left third to go back, the rest to go on. Hold anywhere to pause.
  let holdTimer = 0
  let held = false
  card.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    held = false
    holdTimer = window.setTimeout(() => {
      held = true
      if (!paused) {
        bar?.pause()
        current?.tl.pause()
      }
    }, HOLD_MS)
  })
  card.addEventListener('pointerup', (e) => {
    clearTimeout(holdTimer)
    if (held) {
      if (!paused) {
        bar?.resume()
        current?.tl.resume()
      }
      return
    }
    const rect = card.getBoundingClientRect()
    const at: [number, number] = [((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100]
    if (at[0] < 32) go(index - 1, at)
    else go(index + 1, at)
  })
  card.addEventListener('pointercancel', () => clearTimeout(holdTimer))
  card.addEventListener('contextmenu', (e) => e.preventDefault())

  left.addEventListener('click', () => go(index - 1))
  right.addEventListener('click', () => go(index + 1))
  pauseButton.addEventListener('click', () => setPaused(!paused))
  replayButton.addEventListener('click', () => go(0))
  root.querySelector('[data-act="share"]')!.addEventListener('click', share)

  function share() {
    const wasPaused = paused
    setPaused(true)
    openShare(slides, index, d, () => setPaused(wasPaused))
  }

  addEventListener('keydown', (e) => {
    if (document.querySelector('.sheet')) return
    if (e.key === 'ArrowRight') go(index + 1)
    else if (e.key === 'ArrowLeft') go(index - 1)
    else if (e.key === ' ') {
      e.preventDefault()
      setPaused(!paused)
    } else if (e.key === 's') share()
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) {
      hiddenPause = true
      setPaused(true)
    } else if (!document.hidden && hiddenPause) {
      hiddenPause = false
      setPaused(false)
    }
  })

  addEventListener('resize', fit)
  fit()
  if (still) setPaused(true)
  go(Math.min(slides.length - 1, Math.max(0, Number(params.get('at')) || 0)))
}
