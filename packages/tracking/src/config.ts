// Tracking config shared by every app. Values come from the repo-root `.env*` (both apps set
// `envDir` to the root), so one place configures GTM for the static site and the CSR app alike.
//
//   VITE_GTM_ID            GTM-XXXXXXX — empty = tracking off (no script; track() still fills dataLayer)
//   VITE_GTM_AUTH          GTM environment (Admin → Environments) — staging / dev containers
//   VITE_GTM_PREVIEW       env-N, together with VITE_GTM_AUTH
//   VITE_CONSENT_DEFAULT   granted | denied — Consent Mode v2 default sent before GTM loads

export type ConsentValue = 'granted' | 'denied';

/** Consent Mode v2 keys. */
export interface ConsentState {
  ad_storage?: ConsentValue;
  ad_user_data?: ConsentValue;
  ad_personalization?: ConsentValue;
  analytics_storage?: ConsentValue;
}

export interface TrackingConfig {
  gtmId?: string;
  gtmAuth?: string;
  gtmPreview?: string;
  consentDefault?: ConsentState;
}

// Values end up inside an inline <script> — only these shapes are ever interpolated.
export const GTM_ID_RE = /^GTM-[A-Z0-9]{4,12}$/;
const GTM_ENV_RE = /^[A-Za-z0-9_-]{1,64}$/;

type Env = Record<string, string | boolean | undefined>;

function value(env: Env, key: string): string | undefined {
  const raw = env[key];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}

/**
 * Reads and validates the tracking env. Throws on malformed values so a typo fails the build
 * (prerender renders the root at build time) instead of shipping a broken or injectable tag.
 */
export function readTrackingConfig(env: Env = import.meta.env): TrackingConfig {
  const gtmId = value(env, 'VITE_GTM_ID');
  const gtmAuth = value(env, 'VITE_GTM_AUTH');
  const gtmPreview = value(env, 'VITE_GTM_PREVIEW');
  const consent = value(env, 'VITE_CONSENT_DEFAULT');

  const errors: string[] = [];
  if (gtmId && !GTM_ID_RE.test(gtmId))
    errors.push(`VITE_GTM_ID 형식 오류 (GTM-XXXXXXX): ${gtmId}`);
  if (Boolean(gtmAuth) !== Boolean(gtmPreview))
    errors.push('VITE_GTM_AUTH 와 VITE_GTM_PREVIEW 는 함께 지정한다');
  for (const [key, v] of [
    ['VITE_GTM_AUTH', gtmAuth],
    ['VITE_GTM_PREVIEW', gtmPreview],
  ] as const)
    if (v && !GTM_ENV_RE.test(v)) errors.push(`${key} 형식 오류: ${v}`);
  if (consent && consent !== 'granted' && consent !== 'denied')
    errors.push(`VITE_CONSENT_DEFAULT 는 granted | denied: ${consent}`);
  if (errors.length > 0) throw new Error(errors.join('\n'));

  return {
    gtmId,
    gtmAuth,
    gtmPreview,
    consentDefault: consent
      ? {
          ad_storage: consent as ConsentValue,
          ad_user_data: consent as ConsentValue,
          ad_personalization: consent as ConsentValue,
          analytics_storage: consent as ConsentValue,
        }
      : undefined,
  };
}
