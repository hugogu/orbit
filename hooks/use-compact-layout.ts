import { useSyncExternalStore } from 'react';

// Match the breakpoints that hide .info-panel in globals.css.
export const compactQuery =
  '(max-width: 900px), (orientation: landscape) and (max-height: 600px)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getSnapshot() {
  return window.matchMedia(compactQuery).matches;
}

export function useCompactLayout() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
