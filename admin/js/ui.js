// ESMAIRO Hub — Reusable Accessible UI Primitives (toasts, modals, confirm dialogs, states)

import { h } from './utils.js';
import { icon } from './icons.js';
import { t } from './i18n.js';

let activeModalClose = null;

export function toast(message, kind = 'info', durationMs = 4200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const iconName =
    kind === 'ok' ? 'checkCircle'
      : kind === 'bad' ? 'xCircle'
      : kind === 'warn' ? 'alertTriangle'
      : 'info';

  const node = h('div', { class: `toast toast-${kind}` },
    h('span', { class: 'toast-icon' }, icon(iconName, 'icon-sm')),
    h('span', { dir: 'auto', style: 'flex:1;min-width:0;word-break:break-word;text-align:start' }, message),
    h('button', {
      class: 'toast-close',
      type: 'button',
      'aria-label': t('close'),
      onclick: () => remove(),
    }, icon('close', 'icon-sm'))
  );

  let removed = false, timer = null;
  const remove = () => {
    if (removed) return;
    removed = true; clearTimeout(timer);
    node.remove();
  };
  const arm = ms => { clearTimeout(timer); if (ms > 0) timer = setTimeout(remove, ms); };
  node.addEventListener('mouseenter', () => clearTimeout(timer));
  node.addEventListener('mouseleave', () => { if (durationMs > 0) arm(1600); });
  node.addEventListener('focusin', () => clearTimeout(timer));
  node.addEventListener('focusout', event => { if (!node.contains(event.relatedTarget) && durationMs > 0) arm(1600); });
  root.appendChild(node);
  arm(durationMs);
}

export function closeActiveOverlay() {
  if (activeModalClose) {
    const fn = activeModalClose;
    activeModalClose = null;
    fn();
  }
}

export function openModal({ title, body, footer, onClose }) {
  closeActiveOverlay();
  const root = document.getElementById('modal-root');
  const prevFocus = document.activeElement;

  const titleId = 'modal-title-' + Date.now();
  const close = () => {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    if (activeModalClose === close) activeModalClose = null;
    if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    if (onClose) onClose();
  };
  const onKey = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const modal = h('div', {
    class: 'modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    onclick: e => e.stopPropagation(),
  },
    h('div', { class: 'modal-head' },
      h('h2', { id: titleId }, title),
      h('button', {
        class: 'btn btn-ghost btn-icon btn-sm',
        type: 'button',
        'aria-label': t('close'),
        onclick: close,
      }, icon('close'))
    ),
    h('div', { class: 'modal-body' }, body),
    footer ? h('div', { class: 'modal-foot' }, footer) : null
  );

  const overlay = h('div', { class: 'overlay', onclick: close }, modal);
  root.appendChild(overlay);
  activeModalClose = close;
  document.addEventListener('keydown', onKey);

  const firstInput = modal.querySelector('input, select, textarea, button.btn-primary');
  if (firstInput) setTimeout(() => firstInput.focus(), 10);

  return { close, modal };
}

export function confirmDialog({ title, message, confirmLabel, danger = false }) {
  return new Promise(resolve => {
    let settled = false;
    const finish = val => {
      if (settled) return;
      settled = true;
      handle.close();
      resolve(val);
    };
    const confirmBtn = h('button', {
      type: 'button',
      class: danger ? 'btn btn-danger-solid' : 'btn btn-primary',
      onclick: () => finish(true),
    }, confirmLabel || t('confirm'));

    const handle = openModal({
      title,
      body: h('p', { style: 'margin:0;color:var(--text-soft);line-height:1.6' }, message),
      footer: [
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => finish(false) }, t('cancel')),
        confirmBtn,
      ],
      onClose: () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      },
    });
    setTimeout(() => { if (confirmBtn.isConnected) confirmBtn.focus(); }, 20);
  });
}

export function openDrawer({ title, subtitle, body, onClose }) {
  closeActiveOverlay();
  const root = document.getElementById('modal-root');
  const prevFocus = document.activeElement;

  const close = () => {
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    if (activeModalClose === close) activeModalClose = null;
    if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    if (onClose) onClose();
  };
  const onKey = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const drawer = h('aside', {
    class: 'drawer',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': typeof title === 'string' ? title : t('detailTitle'),
    onclick: e => e.stopPropagation(),
  },
    h('div', { class: 'drawer-head' },
      h('div', { style: 'min-width:0;flex:1' },
        h('h2', { style: 'margin:0;font-size:16px;font-weight:700;word-break:break-all' }, title),
        subtitle ? h('div', { style: 'margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap' }, subtitle) : null
      ),
      h('button', {
        class: 'btn btn-ghost btn-icon btn-sm',
        type: 'button',
        'aria-label': t('close'),
        onclick: close,
      }, icon('close'))
    ),
    h('div', { class: 'drawer-body' }, body)
  );

  const overlay = h('div', { class: 'drawer-overlay', onclick: close }, drawer);
  root.appendChild(overlay);
  activeModalClose = close;
  document.addEventListener('keydown', onKey);

  return { close, drawer };
}

export function stateBox({ iconName, title, description, actionLabel, onAction }) {
  return h('div', { class: 'state-box' },
    h('div', { class: 'state-icon' }, icon(iconName || 'info')),
    h('h3', {}, title),
    description ? h('p', {}, description) : null,
    actionLabel && onAction
      ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: onAction }, actionLabel)
      : null
  );
}

export function skeletonRows(count = 5) {
  const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:12px;padding:8px 0' });
  for (let i = 0; i < count; i++) {
    wrap.appendChild(h('div', { class: 'skeleton', style: `height:${i === 0 ? 20 : 16}px;width:${92 - (i % 3) * 14}%` }));
  }
  return wrap;
}
