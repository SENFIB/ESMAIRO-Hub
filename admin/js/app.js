// ESMAIRO Hub — Admin Panel Entry & Shell Controller

import { APP_NAME } from './config.js';
import { getSession, logout, setUnauthorizedHandler, verifySession } from './api.js';
import { LANGS, applyDocumentLang, getLang, setLang, t } from './i18n.js';
import { icon } from './icons.js';
import { closeActiveOverlay, confirmDialog, toast } from './ui.js';
import { clear, fmtTime, h } from './utils.js';
import { renderLoginView } from './views/login.js';
import { createOverviewView } from './views/overview.js';
import { createLicensesView } from './views/licenses.js';
import { createAuditView } from './views/audit.js';
import { createSettingsView } from './views/settings.js';

const THEME_STORAGE_KEY = 'esmairo_hub_admin_theme';
const AUTO_STORAGE_KEY = 'esmairo_hub_admin_auto';
const ROUTES = ['overview', 'licenses', 'audit', 'settings'];

let theme = (() => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
})();

let currentRoute = 'overview';
let lastUpdatedTs = null;
let autoRefresh = (() => { try { return localStorage.getItem(AUTO_STORAGE_KEY) === 'true'; } catch { return false; } })();
let autoRefreshTimer = null;
let loginCleanup = null;
let sessionMeta = null;

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#070d19' : '#f1f5fb');
}

function toggleTheme() {
  theme = theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
  applyTheme();
  mountCurrentState();
}

function changeLang(code) {
  setLang(code);
  document.title = `${APP_NAME} · ${t('brandSubtitle')}`;
  mountCurrentState();
}

function readHashRoute() {
  const hash = (window.location.hash || '').replace(/^#\/?/, '').split('?')[0].toLowerCase();
  return ROUTES.includes(hash) ? hash : 'overview';
}

function stopAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function syncAutoRefresh(reloadFn) {
  stopAutoRefresh();
  if (autoRefresh) {
    autoRefreshTimer = setInterval(() => {
      if (!document.hidden && getSession()) reloadFn();
    }, 60000);
  }
}

const root = document.getElementById('root');

function showLogin() {
  stopAutoRefresh();
  closeActiveOverlay();
  if (loginCleanup) { loginCleanup(); loginCleanup = null; }
  document.title = `${APP_NAME} · ${t('brandSubtitle')}`;
  loginCleanup = renderLoginView(root, {
    theme,
    onToggleTheme: toggleTheme,
    onChangeLang: changeLang,
    onLoginSuccess: async () => {
      if (loginCleanup) { loginCleanup(); loginCleanup = null; }
      const sess = getSession();
      sessionMeta = sess ? sess.meta : null;
      currentRoute = readHashRoute();
      mountShell();
    },
  });
}

function mountShell(initialOpts = null) {
  if (loginCleanup) { loginCleanup(); loginCleanup = null; }
  closeActiveOverlay();
  clear(root);
  document.title = `${APP_NAME} · ${t('brandSubtitle')}`;

  let navOpen = false;
  let lastUpdatedNode = null;
  let activeView = null;

  const updateTimestamp = ts => {
    lastUpdatedTs = ts || Date.now();
    if (lastUpdatedNode) {
      lastUpdatedNode.textContent = `${t('lastUpdated')}: ${fmtTime(lastUpdatedTs)}`;
    }
  };

  const navigate = (route, opts = null) => {
    if (!ROUTES.includes(route)) route = 'overview';
    currentRoute = route;
    if (window.location.hash !== `#${route}`) {
      window.location.hash = `#${route}`;
    }
    setNavOpen(false);
    renderRoute(opts);
  };

  const views = {
    overview: createOverviewView({
      onNavigate: navigate,
      onOpenCreate: async () => {
        navigate('licenses');
        setTimeout(() => views.licenses.openCreateModal(), 50);
      },
      onUpdated: updateTimestamp,
    }),
    licenses: createLicensesView({
      onUpdated: updateTimestamp,
    }),
    audit: createAuditView({
      onUpdated: updateTimestamp,
    }),
    settings: createSettingsView({
      onUpdated: updateTimestamp,
      onSignedOut: () => showLogin(),
      getAppearance: () => ({ theme, autoRefresh }),
      onToggleTheme: toggleTheme,
      onChangeLang: changeLang,
      onToggleAuto: () => autoBtn.click(),
    }),
  };

  const routeMeta = () => ({
    overview: { title: t('navOverview'), sub: t('overviewDesc'), iconName: 'dashboard' },
    licenses: { title: t('navLicenses'), sub: t('licensesDesc'), iconName: 'key' },
    audit: { title: t('navAudit'), sub: t('auditDesc'), iconName: 'history' },
    settings: { title: t('navSettings'), sub: t('settingsDesc'), iconName: 'settings' },
  });

  const navButtons = {};
  const navList = h('nav', { class: 'sidebar-nav', 'aria-label': APP_NAME },
    ROUTES.map(r => {
      const m = routeMeta()[r];
      const btn = h('button', {
        type: 'button',
        class: `nav-item${r === currentRoute ? ' active' : ''}`,
        onclick: () => navigate(r),
      }, icon(m.iconName, 'icon-sm'), h('span', {}, m.title));
      navButtons[r] = btn;
      return btn;
    })
  );

  const shell = h('div', { class: 'app-shell' });

  const setNavOpen = open => {
    navOpen = open;
    shell.classList.toggle('nav-open', navOpen);
  };

  const sidebar = h('aside', { class: 'sidebar', 'aria-label': APP_NAME },
    h('div', { class: 'sidebar-brand' },
      h('img', { src: 'assets/logo.png', alt: APP_NAME, class: 'brand-logo-sm' }),
      h('div', { class: 'sidebar-brand-text' },
        h('div', { class: 'sidebar-brand-title' }, APP_NAME),
        h('div', { class: 'sidebar-brand-sub' }, t('brandSubtitle'))
      ),
      h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-icon btn-sm sidebar-close',
        'aria-label': t('menuClose'),
        onclick: () => setNavOpen(false),
      }, icon('close', 'icon-sm'))
    ),
    navList,
    h('div', { class: 'sidebar-footer' },
      sessionMeta && sessionMeta.expiresAt
        ? h('div', { class: 'session-pill' },
            h('strong', {}, t('sessionExpires')),
            h('span', { class: 'tabular' }, fmtTime(sessionMeta.expiresAt))
          )
        : null,
      h('button', {
        type: 'button',
        class: 'btn btn-danger btn-sm btn-block',
        onclick: async () => {
          const ok = await confirmDialog({
            title: t('logoutConfirmTitle'),
            message: t('logoutConfirmMsg'),
            confirmLabel: t('logout'),
            danger: true,
          });
          if (!ok) return;
          await logout();
          toast(t('signedOut'), 'info');
          showLogin();
        },
      }, icon('logout', 'icon-xs icon-flip-rtl'), t('logout'))
    )
  );

  const backdrop = h('div', { class: 'sidebar-backdrop', onclick: () => setNavOpen(false) });

  const headingTitle = h('h1', {});
  lastUpdatedNode = h('span', { class: 'tabular' }, `${t('lastUpdated')}: ${lastUpdatedTs ? fmtTime(lastUpdatedTs) : '—'}`);
  const headingSub = h('div', { class: 'subtitle' });

  const langSelect = h('select', {
    class: 'select lang-select',
    'aria-label': t('language'),
    onchange: e => changeLang(e.target.value),
  }, LANGS.map(l => h('option', { value: l.code, selected: l.code === getLang() }, l.label)));

  const autoBtn = h('button', {
    type: 'button',
    class: `btn btn-sm hide-sm ${autoRefresh ? 'btn-primary' : 'btn-ghost'}`,
    title: t('autoRefresh'),
    'aria-pressed': String(autoRefresh),
    onclick: () => {
      autoRefresh = !autoRefresh;
      try { localStorage.setItem(AUTO_STORAGE_KEY, String(autoRefresh)); } catch {}
      autoBtn.className = `btn btn-sm hide-sm ${autoRefresh ? 'btn-primary' : 'btn-ghost'}`;
      autoBtn.setAttribute('aria-pressed', String(autoRefresh));
      syncAutoRefresh(() => { if (activeView && activeView.load) activeView.load(); });
    },
  }, icon('clock', 'icon-xs'), h('span', {}, '60s'));

  const refreshBtn = h('button', {
    type: 'button',
    class: 'btn btn-ghost btn-sm',
    'aria-label': t('refresh'),
    onclick: () => { if (activeView && activeView.load) activeView.load(); },
  }, icon('refresh', 'icon-xs'), h('span', { class: 'hide-sm' }, t('refresh')));

  const themeBtn = h('button', {
    type: 'button',
    class: 'btn btn-ghost btn-icon btn-sm',
    'aria-label': t('themeToggle'),
    title: t('themeToggle'),
    onclick: toggleTheme,
  }, icon(theme === 'dark' ? 'sun' : 'moon', 'icon-sm'));

  const topbar = h('header', { class: 'topbar' },
    h('div', { class: 'topbar-start' },
      h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-icon btn-sm menu-btn',
        'aria-label': t('menuOpen'),
        onclick: () => setNavOpen(true),
      }, icon('menu')),
      h('div', { class: 'page-heading' }, headingTitle, headingSub)
    ),
    h('div', { class: 'topbar-end' }, autoBtn, refreshBtn, langSelect, themeBtn)
  );

  const workspace = h('main', { class: 'workspace' });
  const footer = h('footer', { class: 'app-footer' },
    h('span', {}, t('footerNote')),
    h('bdi', { class: 'mono', dir: 'ltr' }, APP_NAME)
  );

  const mainCol = h('div', { class: 'main-col' }, topbar, workspace, footer);
  shell.appendChild(sidebar);
  shell.appendChild(backdrop);
  shell.appendChild(mainCol);
  root.appendChild(shell);

  function renderRoute(opts = null) {
    const m = routeMeta()[currentRoute];
    headingTitle.textContent = `${m.title} — ${APP_NAME}`;
    clear(headingSub);
    headingSub.appendChild(h('span', {}, m.sub));
    headingSub.appendChild(h('span', { 'aria-hidden': 'true' }, '·'));
    headingSub.appendChild(lastUpdatedNode);

    for (const r of ROUTES) {
      navButtons[r].classList.toggle('active', r === currentRoute);
    }

    clear(workspace);
    activeView = views[currentRoute];
    workspace.appendChild(activeView.el);

    if (currentRoute === 'licenses' && opts) {
      activeView.applyFilters(opts);
    } else {
      activeView.load();
    }
    syncAutoRefresh(() => { if (activeView && activeView.load) activeView.load(); });
  }

  renderRoute(initialOpts);
}

function mountCurrentState() {
  if (getSession()) {
    mountShell();
  } else {
    showLogin();
  }
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const shell = document.querySelector('.app-shell.nav-open');
    if (shell) shell.classList.remove('nav-open');
  }
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    const search = document.querySelector('.workspace input[type="search"]');
    if (search) {
      e.preventDefault();
      search.focus();
    }
  }
});

// Hash navigation
window.addEventListener('hashchange', () => {
  if (!getSession()) return;
  const next = readHashRoute();
  if (next !== currentRoute) {
    currentRoute = next;
    mountShell();
  }
});

setUnauthorizedHandler(() => {
  toast(t('errUnauthorized'), 'warn');
  showLogin();
});

// Boot
(async () => {
  applyTheme();
  applyDocumentLang();
  currentRoute = readHashRoute();

  const existing = getSession();
  if (existing) {
    const res = await verifySession();
    if (res.ok && res.data && res.data.session) {
      sessionMeta = res.data.session;
      mountShell();
      return;
    }
  }
  showLogin();
})();
