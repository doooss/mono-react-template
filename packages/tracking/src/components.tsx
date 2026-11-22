import { useContext, useEffect } from 'react';
import {
  UNSAFE_DataRouterStateContext as DataRouterStateContext,
  useLocation,
} from 'react-router';

import type { TrackingConfig } from './config';
import { pageViewEvent, pageViewKey, pushPageView } from './data-layer';
import { gtmHeadScript, gtmNoScriptSrc } from './gtm';

/** Put first in root `<head>` — the GTM snippet is rendered into the built HTML. */
export function TrackingHead({ config }: { config: TrackingConfig }) {
  const script = gtmHeadScript(config);
  if (!script) return null;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

/** Put first in root `<body>` — GTM for browsers without JS. */
export function TrackingNoScript({ config }: { config: TrackingConfig }) {
  const src = gtmNoScriptSrc(config);
  if (!src) return null;
  return (
    <noscript>
      <iframe
        src={src}
        title="Google Tag Manager"
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
}

// Last page view sent in this page load. Module-level, not a ref: React Router renders the route
// element and the ErrorBoundary in separate Layout trees, so switching between them remounts the
// tracker — the same URL must still be sent once.
let lastPageView: string | null = null;

/**
 * Pushes `page_view` when a screen for a new URL (path or query) is shown — first load and every
 * client-side navigation. Render it inside the root route element and the root ErrorBoundary,
 * NOT in `Layout`: `Layout` also wraps `HydrateFallback`, which is shown before route modules and
 * clientLoaders finish (wrong title, and URLs that immediately redirect).
 * Both apps navigate client-side after load, so GTM's own page-load trigger misses every route
 * after the first — configure GA4 to fire on the custom event `page_view` instead.
 */
export function PageViewTracker() {
  const location = useLocation();
  const key = pageViewKey(location);
  // false while the first clientLoaders run (a route's HydrateFallback is on screen, a redirect may
  // follow) — the page view waits for the real screen. No data router (tests) = ready.
  const ready = useContext(DataRouterStateContext)?.initialized ?? true;

  useEffect(() => {
    if (!ready) return;
    // Same URL again (StrictMode double effect, ErrorBoundary remount) is not a new page view.
    if (lastPageView === key) return;
    lastPageView = key;
    pushPageView(
      pageViewEvent(location, document.title, window.location.origin),
    );
    // `key` covers pathname + search; hash-only changes are not page views
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return null;
}
