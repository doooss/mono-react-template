import { GTM_ID_RE, type TrackingConfig } from './config';

const GTM_ORIGIN = 'https://www.googletagmanager.com';

function envQuery(config: TrackingConfig): string {
  if (!config.gtmAuth || !config.gtmPreview) return '';
  const params = new URLSearchParams({
    gtm_auth: config.gtmAuth,
    gtm_preview: config.gtmPreview,
    gtm_cookies_win: 'x',
  });
  return `&${params.toString()}`;
}

/**
 * Inline <head> script: dataLayer + gtag stub, Consent Mode default (if any), then the GTM loader.
 * Rendered into the HTML at build time (prerender / SPA shell), so GTM starts before the app's JS.
 * `null` when no container is configured.
 */
export function gtmHeadScript(config: TrackingConfig): string | null {
  const id = config.gtmId;
  if (!id) return null;
  // Defense in depth: readTrackingConfig already validated, but this string becomes code.
  if (!GTM_ID_RE.test(id)) throw new Error(`invalid GTM id: ${id}`);
  const src = `${GTM_ORIGIN}/gtm.js?id=${id}${envQuery(config)}`;
  const lines = [
    'window.dataLayer=window.dataLayer||[];',
    'function gtag(){dataLayer.push(arguments);}',
  ];
  if (config.consentDefault)
    lines.push(
      `gtag('consent','default',${JSON.stringify(config.consentDefault)});`,
    );
  lines.push(
    "dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});",
    `(function(d){var f=d.getElementsByTagName('script')[0],j=d.createElement('script');j.async=true;j.src=${JSON.stringify(src)};f.parentNode.insertBefore(j,f);})(document);`,
  );
  return lines.join('');
}

/** `<noscript>` iframe src for browsers without JS. `null` when no container is configured. */
export function gtmNoScriptSrc(config: TrackingConfig): string | null {
  if (!config.gtmId) return null;
  return `${GTM_ORIGIN}/ns.html?id=${config.gtmId}${envQuery(config)}`;
}
