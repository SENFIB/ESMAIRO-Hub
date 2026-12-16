// ESMAIRO Hub — Safe DOM & Formatting Utilities
// All DOM nodes are constructed via createElement / textContent (zero innerHTML).

import { getLangMeta, t } from './i18n.js';
import { icon } from './icons.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v === null || v === undefined) continue;
      if (k === 'class') {
        el.className = String(v);
      } else if (k === 'dataset' && typeof v === 'object') {
        for (const [dk, dv] of Object.entries(v)) {
          if (dv !== undefined && dv !== null) el.dataset[dk] = String(dv);
        }
      } else if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) {
        el.setAttribute(k, '');
      } else {
        el.setAttribute(k, String(v));
      }
    }
  }
  appendChildren(el, children);
  return el;
}

function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child.nodeType) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** Wraps an LTR code/key/hash/origin token safely inside RTL or LTR prose. */
export function ltr(text, extraClass = '') {
  return h('bdi', { class: extraClass ? `mono ${extraClass}` : 'mono', dir: 'ltr' }, text);
}

export function fmtDateTime(ts) {
  if (!ts) return '—';
  try {
    const meta = getLangMeta();
    return new Intl.DateTimeFormat(meta.locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function fmtDate(ts) {
  if (!ts) return '—';
  try {
    const meta = getLangMeta();
    return new Intl.DateTimeFormat(meta.locale, { dateStyle: 'medium' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export function fmtTime(ts) {
  if (!ts) return '—';
  try {
    const meta = getLangMeta();
    return new Intl.DateTimeFormat(meta.locale, { timeStyle: 'medium' }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(11, 19);
  }
}

export function statusMeta(status) {
  switch (status) {
    case 'active':
      return { cls: 'badge-ok', iconName: 'checkCircle', label: t('statusActive') };
    case 'unlimited':
      return { cls: 'badge-violet', iconName: 'infinity', label: t('statusUnlimited') };
    case 'suspended':
      return { cls: 'badge-warn', iconName: 'pause', label: t('statusSuspended') };
    case 'expired':
      return { cls: 'badge-danger', iconName: 'xCircle', label: t('statusExpired') };
    case 'built-in':
      return { cls: 'badge-info', iconName: 'sparkles', label: t('statusBuiltIn') };
    default:
      return { cls: '', iconName: 'info', label: String(status || '—') };
  }
}

export function statusBadge(status, extra = null) {
  const meta = statusMeta(status);
  return h('span', { class: `badge ${meta.cls}` },
    icon(meta.iconName, 'icon-xs'),
    extra ? `${meta.label} · ${extra}` : meta.label
  );
}

export function outcomeBadge(ok) {
  return h('span', { class: `badge ${ok ? 'badge-ok' : 'badge-danger'}` },
    icon(ok ? 'checkCircle' : 'xCircle', 'icon-xs'),
    ok ? t('outcomeOk') : t('outcomeFail')
  );
}

export function debounce(fn, ms = 260) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
