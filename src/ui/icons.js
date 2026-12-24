const icons = {
  hoof:'<path d="M10 3C6 5 3 11 3 17q0 4 6 3l2-8Z M14 3c4 2 7 8 7 14q0 4-6 3l-2-8Z"/>',
  scooter:'<circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M5 18h10l3-5-2-10h-4M15 8h3"/>',
  bike:'<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 4-8h7l-5 8H5m6 0L8 5H6m13 11-4-13h3"/>',
  camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/>',
  book: '<path d="M12 6C9 3 5 3 2 4v14c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v14"/>',
  pause: '<path stroke-width="4" d="M8 6v12M16 6v12"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15"/>',
  shop:'<path d="M4 11v10h16V11M2 10l3-7h14l3 7a3 3 0 0 1-5 1 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-1ZM9 21v-6h6v6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  arrow: '<path fill="currentColor" d="m12 2 8 19-8-4-8 4Z"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1"/>',
  sun: '<circle cx="12" cy="12" r="4.4" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path fill="currentColor" d="M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
}
export function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>'
}

export function mountIcons() {
  for (const element of document.querySelectorAll('[data-icon]')) {
    element.innerHTML = icon(element.dataset.icon)
  }
}
