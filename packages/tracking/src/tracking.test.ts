import { describe, expect, it } from 'vitest';

import { readTrackingConfig } from './config';
import { pageViewEvent, pageViewKey } from './data-layer';
import { gtmHeadScript, gtmNoScriptSrc } from './gtm';

describe('readTrackingConfig', () => {
  it('turns tracking off when no container id is set', () => {
    const config = readTrackingConfig({ VITE_GTM_ID: '  ' });

    expect(gtmHeadScript(config)).toBeNull();
    expect(gtmNoScriptSrc(config)).toBeNull();
  });

  it('rejects values that would be interpolated into the inline script', () => {
    expect(() =>
      readTrackingConfig({ VITE_GTM_ID: "GTM-AB12';alert(1)//" }),
    ).toThrow(/VITE_GTM_ID/);
    expect(() =>
      readTrackingConfig({
        VITE_GTM_ID: 'GTM-AB12CD',
        VITE_GTM_AUTH: 'abc"def',
        VITE_GTM_PREVIEW: 'env-3',
      }),
    ).toThrow(/VITE_GTM_AUTH/);
    expect(() =>
      readTrackingConfig({ VITE_GTM_ID: 'GTM-AB12CD', VITE_GTM_AUTH: 'abc' }),
    ).toThrow(/함께/);
    expect(() => readTrackingConfig({ VITE_CONSENT_DEFAULT: 'maybe' })).toThrow(
      /VITE_CONSENT_DEFAULT/,
    );
  });
});

describe('gtm snippet', () => {
  it('sends consent defaults before loading the environment container', () => {
    const script = gtmHeadScript(
      readTrackingConfig({
        VITE_GTM_ID: 'GTM-AB12CD',
        VITE_GTM_AUTH: 'xyz_1',
        VITE_GTM_PREVIEW: 'env-3',
        VITE_CONSENT_DEFAULT: 'denied',
      }),
    )!;

    expect(script.indexOf("gtag('consent','default'")).toBeLessThan(
      script.indexOf('gtm.js?id='),
    );
    expect(script).toContain('"analytics_storage":"denied"');
    expect(script).toContain(
      'gtm.js?id=GTM-AB12CD&gtm_auth=xyz_1&gtm_preview=env-3&gtm_cookies_win=x',
    );
  });
});

describe('page view', () => {
  it('keys on path and query, not on hash', () => {
    const base = { pathname: '/plans', search: '?tab=pro' };

    expect(pageViewKey({ ...base, hash: '#faq' } as never)).toBe(
      pageViewKey(base),
    );
    expect(pageViewEvent(base, 'Plans', 'https://x.test')).toEqual({
      event: 'page_view',
      page_path: '/plans?tab=pro',
      page_location: 'https://x.test/plans?tab=pro',
      page_title: 'Plans',
    });
  });
});
