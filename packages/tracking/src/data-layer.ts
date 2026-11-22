import type { ConsentState } from './config';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * App events and their parameters. Each app declares its own:
 *
 *   declare module '@repo/tracking' {
 *     interface TrackEvents { cta_click: { location: string } }
 *   }
 *
 * `track()` only accepts declared events — the dataLayer contract is typed per app.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- filled by module augmentation
export interface TrackEvents {}

function push(entry: unknown): void {
  // Render runs in Node at build time (prerender / SPA shell) — only push in the browser.
  if (typeof window === 'undefined') return;
  (window.dataLayer ??= []).push(entry);
}

export function track<E extends keyof TrackEvents>(
  event: E,
  params: TrackEvents[E],
): void {
  // TrackEvents values are param objects (declared per app); the generic just can't prove it.
  push({ event, ...(params as object) });
}

/** Consent Mode v2 update (e.g. after the user answers a cookie banner). */
export function updateConsent(state: ConsentState): void {
  if (typeof window === 'undefined') return;
  // gtag() signature: GTM reads `arguments` objects, not plain arrays.
  (function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    push(arguments);
  })('consent', 'update', state);
}

export interface PageLocation {
  pathname: string;
  search: string;
}

export interface PageViewEvent {
  event: 'page_view';
  page_path: string;
  page_location: string;
  page_title: string;
}

/** Same key = same page view. Hash-only changes are not page views. */
export function pageViewKey(location: PageLocation): string {
  return `${location.pathname}${location.search}`;
}

export function pageViewEvent(
  location: PageLocation,
  title: string,
  origin: string,
): PageViewEvent {
  const path = pageViewKey(location);
  return {
    event: 'page_view',
    page_path: path,
    page_location: `${origin}${path}`,
    page_title: title,
  };
}

export function pushPageView(event: PageViewEvent): void {
  push(event);
}
