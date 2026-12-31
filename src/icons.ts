/** Small line drawings for the aid buttons, keyed by aid id. */
const PATHS: Record<string, string> = {
  key: '<path d="M3 9h12a5 3 0 0 1 0 6H3z"/><path d="M3 11h4v2H3"/>',
  pen: '<path d="M12 3 21 19H3z"/><circle cx="12" cy="14" r="2.5"/>',
  handle: '<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M10 3v6h4V3"/>',
  zipper: '<circle cx="9" cy="12" r="6"/><circle cx="9" cy="12" r="3"/><path d="M14 9l5 1a2 2 0 0 1 0 4l-5 1"/>',
  cards: '<path d="M3 16h18v4H3z"/><path d="m7 16-2-11 6-1 1 12M13 16l1-12 6 1-2 11"/>',
  bag: '<rect x="3" y="4" width="18" height="16" rx="5"/><path d="M8 9h8M7 15h10M12 15v5"/>',
  ticket: '<rect x="5" y="11" width="14" height="10" rx="3"/><circle cx="12" cy="16" r="2.5"/><path d="M7 11V4h10v7"/>',
  tube: '<rect x="2" y="9" width="12" height="6" rx="3"/><path d="M5 12h7"/><circle cx="17" cy="12" r="5"/>',
  ringpull: '<path d="M3 15h18a3 3 0 0 0 0-6h-9z"/><circle cx="18" cy="12" r="1"/>',
  usb: '<rect x="2" y="8" width="20" height="8" rx="4"/><path d="M9 11h6v2H9z"/>',
  straw: '<path d="M14 3v18M17 3v18M5 9v11h9M9 9v7h5M5 9h4"/>',
  jar: '<circle cx="9" cy="12" r="7"/><circle cx="9" cy="12" r="4" stroke-dasharray="2 2"/><path d="M15 10h6a2 2 0 0 1 0 4h-6"/>',
  pill: '<path d="M5 3h14v4H5zM9 7l1 9h4l1-9"/><ellipse cx="12" cy="20" rx="4" ry="2"/>',
  knob: '<circle cx="8" cy="12" r="6"/><path d="M5 10h6v4H5z"/><path d="M14 10h6a2 2 0 0 1 0 4h-6"/>',
  opener: '<circle cx="8" cy="12" r="5"/><circle cx="8" cy="12" r="2.5"/><path d="M13 10h7a2 2 0 0 1 0 4h-7"/>',
};

export const icon = (id: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${PATHS[id] ?? ''}</svg>`;
