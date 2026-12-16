// ESMAIRO Hub — Admin Login View

import { APP_NAME } from '../config.js';
import { checkHealth, login } from '../api.js';
import { LANGS, getLang, t } from '../i18n.js';
import { icon } from '../icons.js';
import { clear, h } from '../utils.js';

export function renderLoginView(root, { theme, onToggleTheme, onChangeLang, onLoginSuccess }) {
  clear(root);

  let showKey = false;
  let busy = false;
  let lockTimer = null;
  let lockUntil = 0;

  const langSelect = h('select', {
    class: 'select lang-select',
    'aria-label': t('language'),
    onchange: e => onChangeLang(e.target.value),
  }, LANGS.map(l => h('option', { value: l.code, selected: l.code === getLang() }, l.label)));

  const themeBtn = h('button', {
    type: 'button',
    class: 'btn btn-ghost btn-icon btn-sm',
    'aria-label': t('themeToggle'),
    title: t('themeToggle'),
    onclick: onToggleTheme,
  }, icon(theme === 'dark' ? 'sun' : 'moon', 'icon-sm'));

  const statusDot = h('span', { class: 'dot' });
  const statusText = h('span', {}, t('workerChecking'));
  const statusRefresh = h('button', {
    type: 'button',
    class: 'btn btn-ghost btn-icon btn-sm',
    'aria-label': t('refresh'),
    title: t('refresh'),
    style: 'min-width:30px;width:30px;min-height:30px',
    onclick: () => probeHealth(),
  }, icon('refresh', 'icon-xs'));

  const errorBox = h('div', { class: 'alert alert-danger', style: 'display:none', role: 'alert' });

  const keyInput = h('input', {
    id: 'admin-key-input',
    type: 'password',
    class: 'input mono',
    placeholder: t('loginKeyPlaceholder'),
    autocomplete: 'current-password',
    spellcheck: 'false',
    required: true,
  });

  const eyeBtn = h('button', {
    type: 'button',
    class: 'input-action',
    'aria-label': t('loginShowKey'),
    title: t('loginShowKey'),
    onclick: () => {
      showKey = !showKey;
      keyInput.type = showKey ? 'text' : 'password';
      eyeBtn.setAttribute('aria-label', showKey ? t('loginHideKey') : t('loginShowKey'));
      eyeBtn.title = showKey ? t('loginHideKey') : t('loginShowKey');
      clear(eyeBtn);
      eyeBtn.appendChild(icon(showKey ? 'eyeOff' : 'eye', 'icon-sm'));
    },
  }, icon('eye', 'icon-sm'));

  const submitBtn = h('button', {
    type: 'submit',
    class: 'btn btn-primary btn-block',
  }, icon('lock', 'icon-sm'), t('loginButton'));

  function setError(msg) {
    clear(errorBox);
    if (!msg) {
      errorBox.style.display = 'none';
      return;
    }
    errorBox.style.display = 'flex';
    errorBox.appendChild(icon('alertTriangle', 'icon-sm'));
    errorBox.appendChild(h('span', { dir: 'auto', style: 'flex:1;min-width:0' }, msg));
  }

  function updateLockCountdown() {
    const remaining = Math.ceil((lockUntil - Date.now()) / 1000);
    if (remaining <= 0) {
      clearInterval(lockTimer);
      lockTimer = null;
      submitBtn.disabled = false;
      setError('');
      return;
    }
    submitBtn.disabled = true;
    setError(t('errRateLimited', { sec: remaining }));
  }

  async function probeHealth() {
    statusDot.className = 'dot';
    statusText.textContent = t('workerChecking');
    const res = await checkHealth();
    if (!res.ok) {
      statusDot.className = 'dot bad';
      statusText.textContent = t('workerOffline');
      return;
    }
    if (res.data && res.data.maintenance) {
      statusDot.className = 'dot warn';
      statusText.textContent = t('workerMaintenance');
    } else {
      statusDot.className = 'dot ok';
      statusText.textContent = t('workerOnline');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy || Date.now() < lockUntil) return;
    const key = keyInput.value.trim();
    if (!key) {
      setError(t('loginKeyRequired'));
      keyInput.focus();
      return;
    }
    busy = true;
    setError('');
    submitBtn.disabled = true;
    clear(submitBtn);
    submitBtn.appendChild(h('span', {}, t('loginSigningIn')));

    const res = await login(key);
    busy = false;
    keyInput.value = ''; // clear raw secret immediately

    if (res.ok) {
      if (lockTimer) clearInterval(lockTimer);
      onLoginSuccess();
      return;
    }

    clear(submitBtn);
    submitBtn.appendChild(icon('lock', 'icon-sm'));
    submitBtn.appendChild(h('span', {}, t('loginButton')));
    submitBtn.disabled = false;

    if (res.status === 429 && res.retryAfter) {
      lockUntil = Date.now() + res.retryAfter * 1000;
      updateLockCountdown();
      lockTimer = setInterval(updateLockCountdown, 1000);
    } else {
      setError(res.error || t('errGeneric'));
      keyInput.focus();
    }
  }

  const shell = h('div', { class: 'login-shell' },
    h('div', { class: 'login-topbar' }, langSelect, themeBtn),
    h('div', { class: 'login-center' },
      h('main', { class: 'login-card' },
        h('div', { class: 'login-brand' },
          h('img', { src: 'assets/logo.png', alt: APP_NAME, class: 'brand-logo' }),
          h('div', {},
            h('h1', {}, APP_NAME),
            h('p', {}, t('brandSubtitle'))
          )
        ),
        h('div', { class: 'login-status' },
          h('div', { style: 'display:flex;align-items:center;gap:9px;min-width:0' }, statusDot, statusText),
          statusRefresh
        ),
        h('div', {},
          h('h2', { style: 'margin:0;font-size:16px;font-weight:700' }, t('loginTitle')),
          h('p', { style: 'margin:4px 0 0;font-size:13px;color:var(--muted)' }, t('loginSubtitle'))
        ),
        errorBox,
        h('form', { class: 'login-form', onsubmit: handleSubmit, novalidate: true },
          h('div', { class: 'field' },
            h('label', { for: 'admin-key-input' }, t('loginKeyLabel')),
            h('div', { class: 'input-group' }, keyInput, eyeBtn)
          ),
          submitBtn
        ),
        h('div', { class: 'login-footer-note' },
          icon('shield', 'icon-sm'),
          h('span', {}, t('loginSecurityNote'))
        )
      )
    )
  );

  root.appendChild(shell);
  probeHealth();
  setTimeout(() => keyInput.focus(), 40);

  return () => {
    if (lockTimer) clearInterval(lockTimer);
  };
}
