// ESMAIRO Hub — Admin Panel Configuration

export const APP_NAME = 'ESMAIRO Hub';
export const DEFAULT_WORKER_URL = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
export const BUILT_IN_DEMO_KEY = 'ESMAIRO-DEMO-0000-0000-0000';

/**
 * Resolves the License Worker base URL from <meta name="esmairo-api-base">.
 * An empty string means same-origin relative requests (used by the local preview server).
 */
export function getApiBase() {
  const meta = document.querySelector('meta[name="esmairo-api-base"]');
  if (meta) {
    const val = meta.getAttribute('content');
    if (val !== null) return val.trim().replace(/\/+$/, '');
  }
  return DEFAULT_WORKER_URL;
}
