const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

export const ICON = {
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>'),
  share: svg('<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 19v-6.5"/>'),
  download: svg('<path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>'),
  copy: svg('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6A1.5 1.5 0 0014 4.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5"/>'),
  x: svg('<path d="M5 4.5l14 15M19 4.5l-14 15"/>'),
  post: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.7 3.5h3.1l-6.8 7.8 8 10.6h-6.3l-4.9-6.4-5.6 6.4H2.1l7.3-8.3L1.8 3.5h6.4l4.4 5.9 5.1-5.9zm-1.1 16.5h1.7L7.2 5.3H5.3z"/></svg>`,
  zip: svg('<path d="M14 3.5H7A1.5 1.5 0 005.5 5v14A1.5 1.5 0 007 20.5h10a1.5 1.5 0 001.5-1.5V8z"/><path d="M14 3.5V8h4.5M11 7h1.5M11 10h1.5M11 13h1.5"/>'),
  replay: svg('<path d="M4 12a8 8 0 108-8 8.2 8.2 0 00-5.7 2.4L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
}
