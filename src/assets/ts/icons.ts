const svg = (paths: string, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`

export const icons: Record<
  | 'mark'
  | 'minimize'
  | 'close'
  | 'search'
  | 'alert'
  | 'chevronLeft'
  | 'chevronRight'
  | 'arrowUp'
  | 'arrowDown',
  string
> = {
  mark: svg('<path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M12 8v8M8 10l4 2 4-2"/>'),
  minimize: svg('<path d="M5 12h14"/>', 14),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 14),
  chevronLeft: svg('<path d="M15 6l-6 6 6 6"/>', 20),
  chevronRight: svg('<path d="M9 6l6 6-6 6"/>', 20),
  arrowUp: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 14),
  arrowDown: svg('<path d="M12 5v14M6 13l6 6 6-6"/>', 14),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 14),
  alert: svg(
    '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    56
  )
}
