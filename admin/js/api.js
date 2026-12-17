// ESMAIRO Hub — Admin API Client
// Stores ONLY the revocable opaque session token & CSRF token in sessionStorage.
// The raw ADMIN_KEY is never persisted in browser storage.

import { getApiBase } from './config.js';
import { t } from './i18n.js';

const SESSION_STORAGE_KEY = 'esmairo_hub_admin_session';
let onUnauthorizedCb = null;

// Optional origin-free HTTPS transport provided only by the thin Android WebView shell
// when hosting the bundled web admin panel locally.
function createNativeTransport() {
  if (typeof window === 'undefined' || !window.EsmairoNative || typeof window.EsmairoNative.request !== 'function') {
    return null;
  }
  const pending = new Map();
  let seq = 0;
  window.__esmairoNativeResolve = (id, payloadJson) => {
    const entry = pending.get(id);
    if (!entry) return;
    pending.delete(id);
    clearTimeout(entry.timer);
    try {
      const res = JSON.parse(payloadJson);
      if (res && res.networkError) {
        entry.reject(new Error(res.error || 'Network error'));
        return;
      }
      entry.resolve(res);
    } catch (err) {
      entry.reject(err);
    }
  };
  return (path, { method, headers, body, timeoutMs }) =>
    new Promise((resolve, reject) => {
      const id = String(++seq);
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Request timed out'));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      try {
        window.EsmairoNative.request(id, method, path, JSON.stringify(headers || {}), body ?? '');
      } catch (err) {
        clearTimeout(timer);
        pending.delete(id);
        reject(err);
      }
    });
}

const nativeRequest = createNativeTransport();

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== 'string' || typeof parsed.csrfToken !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(sess) {
  try {
    if (!sess) sessionStorage.removeItem(SESSION_STORAGE_KEY);
    else sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sess));
  } catch {
    // ignore storage errors
  }
}

export function getSession() {
  return readSession();
}

export function clearSession() {
  writeSession(null);
}

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCb = fn;
}

export function mapErrorMessage(status, data) {
  if (status === 0) return t('errNetwork');
  if (status === 429) {
    const sec = (data && data.retryAfter) || 60;
    return t('errRateLimited', { sec });
  }
  if (status === 401) {
    if (data && data.code === 'INVALID_CREDENTIALS') {
      if (typeof data.remainingAttempts === 'number') {
        return t('errInvalidCredentials', { n: data.remainingAttempts });
      }
      if (data.error) return data.error;
    }
    return t('errUnauthorized');
  }
  if (status === 403) return (data && data.error) || t('errForbidden');
  if (status === 503) return (data && data.error) || t('errUnavailable');
  if (status >= 500) return t('errServer');
  return (data && data.error) || t('errGeneric');
}

async function rawFetch(path, { method = 'GET', body, auth = true, csrf = false, timeoutMs = 15000 } = {}) {
  const base = getApiBase();
  const url = base + path;
  const headers = {
    'Accept': 'application/json',
  };
  if (auth) {
    const sess = readSession();
    if (sess && sess.token) {
      headers['Authorization'] = `Bearer ${sess.token}`;
      if (csrf && sess.csrfToken) {
        headers['X-CSRF-Token'] = sess.csrfToken;
      }
    }
  }
  let payload;
  if (body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let status = 0;
  let data = null;
  let retryAfterHeader = null;

  if (nativeRequest) {
    try {
      const nr = await nativeRequest(path, { method, headers, body: payload, timeoutMs });
      status = Number(nr.status) || 0;
      retryAfterHeader = (nr.headers && (nr.headers['retry-after'] || nr.headers['Retry-After'])) || null;
      try {
        data = nr.body ? JSON.parse(nr.body) : null;
      } catch {
        data = null;
      }
    } catch {
      return { ok: false, status: 0, error: t('errNetwork'), code: 'NETWORK_ERROR' };
    }
  } else {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: payload,
        cache: 'no-store',
        credentials: 'omit',
        signal: ctl.signal,
      });
    } catch {
      return { ok: false, status: 0, error: t('errNetwork'), code: 'NETWORK_ERROR' };
    } finally {
      clearTimeout(timer);
    }
    status = res.status;
    retryAfterHeader = res.headers.get('retry-after');
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (status === 401 && auth) {
    clearSession();
    if (onUnauthorizedCb) onUnauthorizedCb();
  }

  if (status < 200 || status >= 300 || !data || data.ok === false) {
    const retryAfter = (data && data.retryAfter) || (retryAfterHeader ? Number(retryAfterHeader) : undefined);
    const enriched = data ? { ...data, retryAfter } : { retryAfter };
    return {
      ok: false,
      status,
      code: (data && data.code) || 'ERROR',
      retryAfter,
      error: mapErrorMessage(status, enriched),
      data,
    };
  }

  return { ok: true, status, data };
}

// Public endpoints
export const checkHealth = () => rawFetch('/health', { auth: false, timeoutMs: 9000 });
export const publicCheckKey = key => rawFetch(`/check?key=${encodeURIComponent(key)}`, { auth: false, timeoutMs: 10000 });

// Auth endpoints
export async function login(adminKey) {
  const res = await rawFetch('/admin/auth/login', {
    method: 'POST',
    auth: false,
    body: { adminKey },
  });
  if (res.ok && res.data && res.data.token) {
    writeSession({
      token: res.data.token,
      csrfToken: res.data.csrfToken,
      meta: res.data.session,
    });
  }
  return res;
}

export async function verifySession() {
  return rawFetch('/admin/auth/session', { auth: true });
}

export async function logout() {
  const res = await rawFetch('/admin/auth/logout', { method: 'POST', auth: true, csrf: true });
  clearSession();
  return res;
}

export const listSessions = () => rawFetch('/admin/auth/sessions');
export const revokeSession = id => rawFetch(`/admin/auth/sessions/${encodeURIComponent(id)}`, { method: 'DELETE', csrf: true });
export const revokeAllSessions = (includeCurrent = false) =>
  rawFetch('/admin/auth/revoke-all', { method: 'POST', csrf: true, body: { includeCurrent } });

// Overview
export const fetchOverview = () => rawFetch('/admin/overview');

// Licenses
export function listKeys(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  return rawFetch(`/admin/keys?${qs.toString()}`);
}

export const getKey = key => rawFetch(`/admin/keys/${encodeURIComponent(key)}`);
export const createKey = body => rawFetch('/admin/keys', { method: 'POST', csrf: true, body });
export const updateKey = (key, body) => rawFetch(`/admin/keys/${encodeURIComponent(key)}`, { method: 'PATCH', csrf: true, body });
export const extendKey = (key, body) => rawFetch(`/admin/keys/${encodeURIComponent(key)}/extend`, { method: 'POST', csrf: true, body });
export const suspendKey = (key, body) => rawFetch(`/admin/keys/${encodeURIComponent(key)}/suspend`, { method: 'POST', csrf: true, body });
export const unsuspendKey = key => rawFetch(`/admin/keys/${encodeURIComponent(key)}/unsuspend`, { method: 'POST', csrf: true, body: {} });
export const unlimitedKey = key => rawFetch(`/admin/keys/${encodeURIComponent(key)}/unlimited`, { method: 'POST', csrf: true, body: {} });
export const limitKey = (key, body) => rawFetch(`/admin/keys/${encodeURIComponent(key)}/limit`, { method: 'POST', csrf: true, body });
export const verifyKeyAdmin = key => rawFetch(`/admin/keys/${encodeURIComponent(key)}/verify`, { method: 'POST', csrf: true, body: {} });
export const resetDevicesKey = (key, slot = 'all') => rawFetch(`/admin/keys/${encodeURIComponent(key)}/reset-devices`, { method: 'POST', csrf: true, body: { slot } });
export const deleteKey = key => rawFetch(`/admin/keys/${encodeURIComponent(key)}`, { method: 'DELETE', csrf: true });

// Audit log
export function listAudit(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  return rawFetch(`/admin/audit?${qs.toString()}`);
}

// Settings
export const getSettings = () => rawFetch('/admin/settings');
export const updateSettings = body => rawFetch('/admin/settings', { method: 'PATCH', csrf: true, body });

// Export download with Bearer auth header
export async function downloadExport({ format = 'csv', includeContact = false } = {}) {
  const sess = readSession();
  if (!sess || !sess.token) return { ok: false, error: t('errUnauthorized') };
  const qs = new URLSearchParams({ format, includeContact: String(includeContact) });
  const exportPath = `/admin/export?${qs.toString()}`;

  if (nativeRequest && window.EsmairoNative && typeof window.EsmairoNative.saveFile === 'function') {
    let nr;
    try {
      nr = await nativeRequest(exportPath, {
        method: 'GET',
        headers: { Authorization: `Bearer ${sess.token}` },
        body: '',
        timeoutMs: 20000,
      });
    } catch {
      return { ok: false, error: t('errNetwork') };
    }
    const status = Number(nr.status) || 0;
    if (status === 401) {
      clearSession();
      if (onUnauthorizedCb) onUnauthorizedCb();
      return { ok: false, error: t('errUnauthorized') };
    }
    if (status < 200 || status >= 300) {
      let data = null;
      try { data = nr.body ? JSON.parse(nr.body) : null; } catch { /* ignore */ }
      return { ok: false, error: mapErrorMessage(status, data) };
    }
    const disp = (nr.headers && (nr.headers['content-disposition'] || nr.headers['Content-Disposition'])) || '';
    const m = /filename="?([^";]+)"?/i.exec(disp);
    const filename = m ? m[1] : `esmairo-hub-licenses.${format}`;
    const mime = format === 'json' ? 'application/json' : 'text/csv';
    const bytes = new TextEncoder().encode(nr.body || '');
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const saved = window.EsmairoNative.saveFile(filename, mime, btoa(bin));
    return saved ? { ok: true, filename } : { ok: false, error: t('errGeneric') };
  }

  const base = getApiBase();
  let res;
  try {
    res = await fetch(`${base}${exportPath}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${sess.token}` },
      cache: 'no-store',
    });
  } catch {
    return { ok: false, error: t('errNetwork') };
  }
  if (res.status === 401) {
    clearSession();
    if (onUnauthorizedCb) onUnauthorizedCb();
    return { ok: false, error: t('errUnauthorized') };
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    return { ok: false, error: mapErrorMessage(res.status, data) };
  }
  const blob = await res.blob();
  const disp = res.headers.get('content-disposition') || '';
  const m = /filename="?([^";]+)"?/i.exec(disp);
  const filename = m ? m[1] : `esmairo-hub-licenses.${format}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, filename };
}
