import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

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

/**
 * Pushes `page_view` on the first render and on every client-side navigation (path or query).
 * Both apps navigate client-side after load, so GTM's own page-load trigger misses every
 * route after the first — configure GA4 to fire on the custom event `page_view` instead.
 */
export function PageViewTracker() {
  const location = useLocation();
  const last = useRef<string | null>(null);
  const key = pageViewKey(location);

  useEffect(() => {
    // StrictMode runs effects twice in dev; refs survive, so the same page is sent once.
    if (last.current === key) return;
    last.current = key;
    pushPageView(
      pageViewEvent(location, document.title, window.location.origin),
    );
    // `key` covers pathname + search; hash-only changes are not page views
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
