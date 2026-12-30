import {
  decodeShareView,
  encodeShareView,
  withoutShareView,
  type ShareView,
} from './share-view';

const storageKey = 'orbit.events.return';

/** Save the live framing as the explorer's history entry as well as the
 * return destination for this tab's trip through the event guide. */
export function rememberEventView(view: ShareView) {
  if (!view.camera || view.sandbox) return;
  const params = encodeShareView(view);
  if (view.selected) params.set('body', view.selected);
  try {
    sessionStorage.setItem(storageKey, params.toString());
  } catch {
    // The browser's Back action still works when tab storage is disabled.
  }
  const url = new URL(window.location.href);
  url.search = withoutShareView(url.search);
  for (const [name, value] of params) {
    if (name !== 'body') url.searchParams.set(name, value);
  }
  url.hash = view.selected ?? '';
  window.history.replaceState(window.history.state, '', url);
}

export function eventReturnUrl(
  current: URL,
  referrer: string,
  saved: string | null,
) {
  if (!saved || !referrer || current.hash) return null;
  const from = new URL(referrer);
  if (
    from.origin !== current.origin ||
    !/^\/[^/]+\/events(?:\/|$)/.test(from.pathname)
  )
    return null;
  const planner = current.searchParams.getAll('planner');
  // The conjunction guide can reopen its planner on the saved simulation view.
  const conjunctionReturn =
    planner.length === 1 &&
    planner[0] === 'conjunction' &&
    /^\/[^/]+\/events\/conjunction$/.test(from.pathname);
  if (
    [...current.searchParams.keys()].some(
      (key) => key !== 'lang' && !(key === 'planner' && conjunctionReturn),
    )
  )
    return null;
  const params = new URLSearchParams(saved);
  const view = decodeShareView(params, params.get('body'));
  if (!view.camera || view.sandbox) return null;
  const url = new URL(current);
  for (const [name, value] of encodeShareView(view))
    url.searchParams.set(name, value);
  url.hash = view.selected ?? '';
  return url;
}

export function restoreEventView() {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (!saved) return;
    sessionStorage.removeItem(storageKey);
    const url = eventReturnUrl(
      new URL(window.location.href),
      document.referrer,
      saved,
    );
    if (url) window.history.replaceState(window.history.state, '', url);
  } catch {
    // Keep the ordinary explorer link usable with restricted browser storage.
  }
}
