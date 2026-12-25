// ESMAIRO Hub — Licenses & Subscriptions Manager View

import {
  createKey,
  deleteKey,
  downloadExport,
  extendKey,
  getKey,
  getSettings,
  limitKey,
  listKeys,
  resetDevicesKey,
  suspendKey,
  unlimitedKey,
  unsuspendKey,
  updateKey,
  verifyKeyAdmin,
} from '../api.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';
import { confirmDialog, openDrawer, openModal, skeletonRows, stateBox, toast } from '../ui.js';
import { clear, copyToClipboard, debounce, fmtDateTime, formatNumber, h, ltr, statusBadge } from '../utils.js';

const MONTH_PRESETS = [1, 3, 6, 9, 12];

// Make unlimited devices visible without opening a drop-down. These settings are
// independent from the duration controls, including unlimited duration.
function createSeatPolicy(unlimited = false) {
  let selected = unlimited;
  const group = h('div', { class:'segmented seat-policy', role:'group', 'aria-label':t('seatPolicy') });
  const buttons = [false, true].map(value => h('button', {
    type:'button', onclick:() => { selected = value; paint(); }
  }, t(value ? 'seatUnlimited' : 'seatDefault')));
  function paint() { buttons.forEach((button, i) => { const active = selected === Boolean(i); button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); }); }
  group.append(...buttons); paint();
  return { el:group, isUnlimited:() => selected };
}

export function createLicensesView({ onUpdated }) {
  const state = {
    q: '',
    status: 'all',
    plan: 'all',
    sort: 'created_desc',
    page: 1,
    pageSize: 25,
    availablePlans: ['pro', 'standard', 'trial'],
    defaultPlan: 'pro',
    defaultDurationMonths: 3,
    items: [],
    total: 0,
    totalPages: 1,
    selected: new Set(),
  };

  let exportMenuOpen = false;

  const container = h('div', { style: 'display:flex;flex-direction:column;gap:14px' });

  const searchInput = h('input', {
    type: 'search',
    class: 'input',
    dir: 'auto',
    placeholder: t('searchPh'),
    'aria-label': t('searchPh'),
    oninput: debounce(e => {
      state.q = e.target.value.trim();
      state.page = 1;
      load();
    }, 260),
  });

  const statusSelect = h('select', {
    class: 'select',
    'aria-label': t('filterStatus'),
    onchange: e => {
      state.status = e.target.value;
      state.page = 1;
      load();
    },
  },
    h('option', { value: 'all' }, `${t('filterStatus')}: ${t('all')}`),
    h('option', { value: 'active' }, t('statusActive')),
    h('option', { value: 'expiring_soon' }, t('statusExpiringSoon')),
    h('option', { value: 'unlimited' }, t('statusUnlimited')),
    h('option', { value: 'suspended' }, t('statusSuspended')),
    h('option', { value: 'expired' }, t('statusExpired'))
  );

  const planSelect = h('select', {
    class: 'select',
    'aria-label': t('filterPlan'),
    onchange: e => {
      state.plan = e.target.value;
      state.page = 1;
      load();
    },
  });

  const sortSelect = h('select', {
    class: 'select',
    'aria-label': t('sortLabel'),
    onchange: e => {
      state.sort = e.target.value;
      state.page = 1;
      load();
    },
  },
    h('option', { value: 'created_desc' }, t('sortCreatedDesc')),
    h('option', { value: 'created_asc' }, t('sortCreatedAsc')),
    h('option', { value: 'expires_asc' }, t('sortExpiresAsc')),
    h('option', { value: 'expires_desc' }, t('sortExpiresDesc')),
    h('option', { value: 'last_check_desc' }, t('sortLastCheck')),
    h('option', { value: 'checks_desc' }, t('sortChecksDesc')),
    h('option', { value: 'key_asc' }, t('sortKeyAsc')),
    h('option', { value: 'key_desc' }, t('sortKeyDesc'))
  );

  const exportDropdown = h('div', { class: 'dropdown', style: 'display:none' },
    h('button', { type: 'button', onclick: () => runExport('csv', false) }, icon('download', 'icon-xs'), t('exportCsvMasked')),
    h('button', { type: 'button', onclick: () => runExport('csv', true) }, icon('download', 'icon-xs'), t('exportCsvFull')),
    h('button', { type: 'button', onclick: () => runExport('json', false) }, icon('download', 'icon-xs'), t('exportJsonMasked'))
  );

  const exportWrap = h('div', { class: 'menu-wrap' },
    h('button', {
      type: 'button',
      class: 'btn btn-ghost',
      'aria-haspopup': 'true',
      onclick: e => {
        e.stopPropagation();
        exportMenuOpen = !exportMenuOpen;
        exportDropdown.style.display = exportMenuOpen ? 'flex' : 'none';
      },
    }, icon('download', 'icon-xs'), t('exportBtn')),
    exportDropdown
  );

  document.addEventListener('click', () => {
    if (exportMenuOpen) {
      exportMenuOpen = false;
      exportDropdown.style.display = 'none';
    }
  });

  const createBtn = h('button', {
    type: 'button',
    class: 'btn btn-primary',
    onclick: () => openCreateModal(),
  }, icon('plus', 'icon-xs'), t('createLicense'));

  const toolbarCard = h('section', { class: 'card' },
    h('div', { class: 'toolbar' },
      h('div', { class: 'input-icon-wrap search-box' },
        h('span', { class: 'leading-icon' }, icon('search', 'icon-sm')),
        searchInput
      ),
      statusSelect,
      planSelect,
      sortSelect,
      exportWrap,
      createBtn
    )
  );

  const listCard = h('section', { class: 'card' });
  const bulkCount = h('span', { style: 'font-size:13px;font-weight:600' });
  const bulkBar = h('div', { class: 'card', style: 'display:none;align-items:center;gap:12px;flex-wrap:wrap' },
    bulkCount,
    h('button', { type: 'button', class: 'btn btn-danger', onclick: deleteSelected }, icon('trash', 'icon-xs'), t('deleteSelected'))
  );
  container.appendChild(toolbarCard);
  container.appendChild(bulkBar);
  container.appendChild(listCard);

  function syncBulk() {
    const n = state.selected.size;
    bulkBar.style.display = n ? 'flex' : 'none';
    bulkCount.textContent = t('selectedCount', { n });
  }

  async function deleteSelected() {
    const keys = [...state.selected];
    if (!keys.length) return;
    const ok = await confirmDialog({
      title: t('deleteSelected'),
      message: t('deleteSelectedMsg', { count: keys.length }),
      confirmLabel: t('deleteSelected'),
      danger: true,
    });
    if (!ok) return;
    let done = 0;
    for (const k of keys) {
      try { const r = await deleteKey(k); if (r && r.ok) done++; } catch {}
    }
    state.selected.clear();
    syncBulk();
    toast(t('deletedBulk', { n: done }), 'ok');
    if (onUpdated) onUpdated(Date.now());
    await load();
  }

  function syncPlanOptions() {
    clear(planSelect);
    planSelect.appendChild(h('option', { value: 'all', selected: state.plan === 'all' }, `${t('filterPlan')}: ${t('all')}`));
    for (const p of [...new Set([...state.availablePlans, state.plan].filter(p => p && p !== 'all'))]) {
      planSelect.appendChild(h('option', { value: p, selected: state.plan === p }, p.toUpperCase()));
    }
    planSelect.value = state.plan;
  }

  async function runExport(format, includeContact) {
    exportMenuOpen = false;
    exportDropdown.style.display = 'none';
    const res = await downloadExport({ format, includeContact });
    if (res.ok) toast(t('exportSuccess'), 'ok');
    else toast(res.error || t('errGeneric'), 'bad');
  }

  async function copyKey(key, e) {
    if (e) e.stopPropagation();
    const ok = await copyToClipboard(key);
    toast(ok ? t('copied') : t('copyFailed'), ok ? 'ok' : 'bad', 2200);
  }

  function renderExpiryText(item) {
    if (item.unlimited) return t('noExpiry');
    const rem = item.remainingDays !== null && item.remainingDays !== undefined
      ? t('remainingDays', { days: item.remainingDays })
      : '';
    return `${fmtDateTime(item.expiresAt)}${rem ? ` · ${rem}` : ''}`;
  }

  const devicePolicyText = item => typeof item.unlimitedDevices !== 'boolean' ? '—' : (item.unlimitedDevices ? t('seatUnlimited') : t('seatDefault'));
  const offlinePolicyText = item => Number.isInteger(item.offlineDays) ? `${formatNumber(item.offlineDays)} ${t('days')}` : '—';

  function renderTable() {
    const tbody = h('tbody', {}, state.items.map(item => {
      const badgeExtra = item.expiringSoon ? t('statusExpiringSoon') : null;
      return h('tr', {
        class: 'clickable',
        tabindex: '0',
        onclick: () => openDetailDrawer(item.key),
        onkeydown: e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetailDrawer(item.key); } },
      },
        h('td', { onclick: e => e.stopPropagation() },
          h('input', {
            type: 'checkbox',
            'aria-label': t('colSelect'),
            checked: state.selected.has(item.key),
            onchange: () => { if (state.selected.has(item.key)) state.selected.delete(item.key); else state.selected.add(item.key); syncBulk(); },
          })
        ),
        h('td', {},
          h('div', { class: 'key-cell' },
            h('span', { class: 'key-text' }, item.key),
            h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-icon btn-sm',
              style: 'min-width:30px;width:30px;min-height:30px',
              title: t('copy'),
              'aria-label': t('copy'),
              onclick: e => copyKey(item.key, e),
            }, icon('copy', 'icon-xs'))
          ),
          item.note ? h('div', { class: 'cell-sub' }, item.note.slice(0, 60)) : null
        ),
        h('td', {},
          h('div', { dir: 'auto' }, item.holderName || '—'),
          item.contact ? h('div', { class: 'cell-sub' }, ltr(item.contact)) : null
        ),
        h('td', {}, h('span', { class: 'plan-chip' }, item.plan)),
        h('td', {}, statusBadge(item.status, badgeExtra)),
        h('td', { class: 'tabular' },
          h('div', {}, item.unlimited ? t('noExpiry') : fmtDateTime(item.expiresAt)),
          !item.unlimited && item.remainingDays !== null
            ? h('div', { class: 'cell-sub' }, t('remainingDays', { days: item.remainingDays }))
            : null
        ),
        h('td', {}, devicePolicyText(item)),
        h('td', { class: 'tabular' }, offlinePolicyText(item)),
        h('td', { class: 'tabular' },
          h('div', {}, formatNumber(item.checkCount || 0)),
          item.lastCheckedAt ? h('div', { class: 'cell-sub' }, fmtDateTime(item.lastCheckedAt)) : null
        )
      );
    }));

    return h('div', { class: 'table-wrap responsive-table' },
      h('table', { class: 'table' },
        h('thead', {},
          h('tr', {},
            h('th', {}, h('input', {
            type: 'checkbox',
            'aria-label': t('selectAllPage'),
            checked: state.items.length > 0 && state.items.every(it => state.selected.has(it.key)),
            onchange: e => {
              const on = e.target.checked;
              state.items.forEach(it => { if (on) state.selected.add(it.key); else state.selected.delete(it.key); });
              listCard.querySelectorAll('tbody input[type="checkbox"]').forEach(b => { b.checked = on; });
              syncBulk();
            },
          })),
            h('th', {}, t('colKey')),
            h('th', {}, t('colHolder')),
            h('th', {}, t('colPlan')),
            h('th', {}, t('colStatus')),
            h('th', {}, t('colExpiry')),
            h('th', {}, t('colDevices')),
            h('th', {}, t('colOffline')),
            h('th', {}, t('colChecks'))
          )
        ),
        tbody
      )
    );
  }

  function renderCards() {
    return h('div', { class: 'mobile-cards' }, state.items.map(item =>
      h('div', {
        class: 'lic-card',
        onclick: () => openDetailDrawer(item.key),
      },
        h('div', { class: 'lic-card-top' },
          h('span', { class: 'key-text' }, item.key),
          h('button', {
            type: 'button',
            class: 'btn btn-ghost btn-icon btn-sm',
            style: 'min-width:32px;width:32px;min-height:32px',
            'aria-label': t('copy'),
            onclick: e => copyKey(item.key, e),
          }, icon('copy', 'icon-xs'))
        ),
        h('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap' },
          statusBadge(item.status, item.expiringSoon ? t('statusExpiringSoon') : null),
          h('span', { class: 'plan-chip' }, item.plan)
        ),
        h('dl', { class: 'lic-card-meta' },
          h('dt', {}, t('colHolder')),
          h('dd', {}, item.holderName || '—'),
          h('dt', {}, t('colExpiry')),
          h('dd', { class: 'tabular' }, renderExpiryText(item)),
          h('dt', {}, t('colDevices')), h('dd', {}, devicePolicyText(item)),
          h('dt', {}, t('colOffline')), h('dd', { class:'tabular' }, offlinePolicyText(item)),
          h('dt', {}, t('colChecks')),
          h('dd', { class: 'tabular' }, formatNumber(item.checkCount || 0))
        )
      )
    ));
  }

  function renderPagination() {
    const pageSizeSel = h('select', {
      class: 'select',
      style: 'min-height:34px;width:auto;min-width:74px',
      'aria-label': t('perPage'),
      onchange: e => {
        state.pageSize = Number(e.target.value);
        state.page = 1;
        load();
      },
    }, [10, 25, 50, 100].map(n => h('option', { value: n, selected: n === state.pageSize }, formatNumber(n))));

    return h('div', { class: 'pagination' },
      h('span', { class: 'tabular' }, t('pageOf', { page: state.page, total: state.totalPages, count: state.total })),
      h('div', { class: 'pagination-controls' },
        pageSizeSel,
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          disabled: state.page <= 1,
          onclick: () => { state.page -= 1; load(); },
        }, t('prev')),
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          disabled: state.page >= state.totalPages,
          onclick: () => { state.page += 1; load(); },
        }, t('next'))
      )
    );
  }

  async function load({ openKey = null } = {}) {
    clear(listCard);
    listCard.appendChild(skeletonRows(6));

    const res = await listKeys({
      q: state.q,
      status: state.status,
      plan: state.plan,
      sort: state.sort,
      page: state.page,
      pageSize: state.pageSize,
    });

    clear(listCard);
    if (!res.ok) {
      if (res.status === 401) return;
      listCard.appendChild(stateBox({
        iconName: 'alertTriangle',
        title: t('errGeneric'),
        description: res.error,
        actionLabel: t('retry'),
        onAction: () => load(),
      }));
      return;
    }

    const d = res.data;
    state.items = d.items || [];
    state.total = d.total || 0;
    state.page = d.page || 1;
    state.totalPages = d.totalPages || 1;
    if (Array.isArray(d.availablePlans) && d.availablePlans.length) {
      state.availablePlans = d.availablePlans;
      syncPlanOptions();
    }
    if (onUpdated) onUpdated(d.serverTime || Date.now());

    const hasFilters = Boolean(state.q || state.status !== 'all' || state.plan !== 'all');
    if (!state.items.length) {
      listCard.appendChild(stateBox(
        hasFilters
          ? {
              iconName: 'search',
              title: t('noResultsTitle'),
              description: t('noResultsDesc'),
              actionLabel: t('clearFilters'),
              onAction: () => {
                state.q = '';
                state.status = 'all';
                state.plan = 'all';
                searchInput.value = '';
                statusSelect.value = 'all';
                planSelect.value = 'all';
                state.page = 1;
                load();
              },
            }
          : {
              iconName: 'key',
              title: t('emptyLicensesTitle'),
              description: t('emptyLicensesDesc'),
              actionLabel: t('createLicense'),
              onAction: () => openCreateModal(),
            }
      ));
      return;
    }

    listCard.appendChild(renderTable());
    listCard.appendChild(renderCards());
    listCard.appendChild(renderPagination());

    if (openKey) openDetailDrawer(openKey);
  }

  async function openCreateModal() {
    // Sync latest settings defaults (allowed plans, default plan & duration)
    const setRes = await getSettings();
    if (!setRes.ok) { if (setRes.status !== 401) toast(setRes.error || t('errGeneric'), 'bad'); return; }
    const policiesSupported = setRes.data?.meta?.licensePolicies === true;
    if (setRes.ok && setRes.data && setRes.data.settings) {
      const s = setRes.data.settings;
      if (Array.isArray(s.allowedPlans) && s.allowedPlans.length) state.availablePlans = s.allowedPlans;
      state.defaultPlan = s.defaultPlan || state.availablePlans[0];
      state.defaultDurationMonths = s.defaultDurationMonths || 3;
    }

    let mode = 'months';
    const planSel = h('select', { class: 'select' },
      state.availablePlans.map(p => h('option', { value: p, selected: p === state.defaultPlan }, p.toUpperCase()))
    );
    const monthsSel = h('select', { class: 'select' },
      MONTH_PRESETS.map(m => h('option', { value: m, selected: m === state.defaultDurationMonths }, t('monthOption', { n: m })))
    );
    const daysInput = h('input', { type: 'number', min: 1, max: 3650, class: 'input tabular', value: '30', style: 'display:none' });
    const seatSelect = createSeatPolicy();
    const offlineInput = h('input', { type:'number', class:'input', min:1, max:365, value:30 });
    const holderInput = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 80, placeholder: t('holderPh') });
    const contactInput = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 120, placeholder: t('contactPh') });
    const noteInput = h('textarea', { class: 'textarea', dir: 'auto', maxlength: 300, placeholder: t('notePh') });
    const errBox = h('div', { class: 'alert alert-danger', style: 'display:none', role: 'alert' });

    const durationField = h('div', { class: 'field' }, h('label', {}, t('durationLabel')), monthsSel, daysInput);

    const modeBtns = ['months', 'days', 'unlimited'].map(m =>
      h('button', {
        type: 'button',
        class: m === mode ? 'active' : '',
        onclick: () => {
          mode = m;
          modeBtns.forEach((b, idx) => { b.className = ['months', 'days', 'unlimited'][idx] === mode ? 'active' : ''; });
          monthsSel.style.display = mode === 'months' ? '' : 'none';
          daysInput.style.display = mode === 'days' ? '' : 'none';
          durationField.style.display = mode === 'unlimited' ? 'none' : '';
        },
      }, m === 'months' ? t('modeMonths') : m === 'days' ? t('modeDays') : t('modeUnlimited'))
    );

    const showErr = msg => {
      clear(errBox);
      if (!msg) { errBox.style.display = 'none'; return; }
      errBox.style.display = 'flex';
      errBox.appendChild(icon('alertTriangle', 'icon-sm'));
      errBox.appendChild(h('span', {}, msg));
    };

    const submitBtn = h('button', { type: 'button', class: 'btn btn-primary' }, icon('plus', 'icon-xs'), t('createSubmit'));

    const modal = openModal({
      title: t('createLicense'),
      body: h('div', { style: 'display:flex;flex-direction:column;gap:13px' },
        errBox,
        !policiesSupported ? h('div', {class:'alert alert-warn',role:'status'}, icon('alertTriangle','icon-sm'), h('span',{},t('policyServerOld'))) : null,
        h('div', { class: 'field' }, h('label', {}, t('colPlan')), planSel),
        h('p', {class:'field-help'}, t('licenseGenerated')),
        h('div', { class: 'field' },
          h('label', {}, t('durationMode')),
          h('div', { class: 'segmented', style: 'align-self:flex-start' }, modeBtns)
        ),
        durationField,
        h('div', { class:'field' }, h('label', {}, t('seatPolicy')), seatSelect.el),
        h('div', { class:'field' }, h('label', {}, t('offlineDaysLabel')), offlineInput),
        h('p', { class:'field-help' }, t('offlineDaysHelp')),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' }, h('label', {}, `${t('holderLabel')} (${t('optional')})`), holderInput),
          h('div', { class: 'field' }, h('label', {}, `${t('contactLabel')} (${t('optional')})`), contactInput)
        ),
        h('div', { class: 'field' }, h('label', {}, `${t('noteLabel')} (${t('optional')})`), noteInput)
      ),
      footer: [
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => modal.close() }, t('cancel')),
        submitBtn,
      ],
    });

    submitBtn.onclick = async () => {
      showErr('');
      const body = {
        plan: planSel.value,
        unlimitedDevices: seatSelect.isUnlimited(),
        offlineDays: Number(offlineInput.value),
        holderName: holderInput.value.trim(),
        contact: contactInput.value.trim(),
        note: noteInput.value.trim(),
      };
      if (!Number.isInteger(body.offlineDays) || body.offlineDays < 1 || body.offlineDays > 365) { showErr(t('offlineDaysHelp')); return; }
      if (!policiesSupported && (body.unlimitedDevices || body.offlineDays !== 30)) { showErr(t('policyServerOld')); return; }
      if (!policiesSupported) { delete body.unlimitedDevices; delete body.offlineDays; }
      if (mode === 'unlimited') body.unlimited = true;
      else if (mode === 'months') body.months = Number(monthsSel.value);
      else {
        const d = Number(daysInput.value);
        if (!Number.isInteger(d) || d < 1 || d > 3650) {
          showErr(t('invalidDays'));
          return;
        }
        body.days = d;
      }

      submitBtn.disabled = true;
      const res = await createKey(body);
      submitBtn.disabled = false;
      if (!res.ok) {
        showErr(res.error);
        return;
      }
      modal.close();
      toast(t('createdSuccess', { key: res.data.license.key }), 'ok');
      await load();
      openDetailDrawer(res.data.license.key);
    };
  }

  async function openDetailDrawer(key) {
    const bodyWrap = h('div', { style: 'display:flex;flex-direction:column;gap:14px' }, skeletonRows(6));
    const subWrap = h('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap' });

    const drawer = openDrawer({
      title: ltr(key),
      subtitle: subWrap,
      body: bodyWrap,
    });

    async function refreshDrawer() {
      const res = await getKey(key);
      clear(bodyWrap);
      clear(subWrap);

      if (!res.ok) {
        bodyWrap.appendChild(stateBox({
          iconName: 'alertTriangle',
          title: t('errGeneric'),
          description: res.error,
          actionLabel: t('retry'),
          onAction: () => refreshDrawer(),
        }));
        return;
      }

      const lic = res.data.license;
      subWrap.appendChild(statusBadge(lic.status, lic.expiringSoon ? t('statusExpiringSoon') : null));
      subWrap.appendChild(h('span', { class: 'plan-chip' }, lic.plan));
      subWrap.appendChild(h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        style: 'min-height:26px;padding:0 8px',
        onclick: () => copyKey(lic.key),
      }, icon('copy', 'icon-xs'), t('copy')));

      // Summary info
      const kv = h('dl', { class: 'detail-kv' },
        h('dt', {}, t('colHolder')), h('dd', { dir: 'auto' }, lic.holderName || '—'),
        h('dt', {}, t('contactLabel')), h('dd', {}, lic.contact ? ltr(lic.contact) : '—'),
        h('dt', {}, t('fieldCreated')), h('dd', { class: 'tabular' }, fmtDateTime(lic.createdAt)),
        h('dt', {}, t('fieldUpdated')), h('dd', { class: 'tabular' }, fmtDateTime(lic.updatedAt)),
        h('dt', {}, t('fieldExpires')), h('dd', { class: 'tabular' }, lic.unlimited ? t('noExpiry') : fmtDateTime(lic.expiresAt)),
        h('dt', {}, t('fieldRemaining')), h('dd', { class: 'tabular' }, lic.unlimited ? t('statusUnlimited') : (lic.remainingDays !== null ? t('remainingDays', { days: lic.remainingDays }) : '—')),
        h('dt', {}, t('colDevices')), h('dd', {}, devicePolicyText(lic)),
        h('dt', {}, t('colOffline')), h('dd', {class:'tabular'}, offlinePolicyText(lic)),
        h('dt', {}, t('fieldChecks')), h('dd', { class: 'tabular' }, formatNumber(lic.checkCount || 0)),
        h('dt', {}, t('fieldLastCheck')), h('dd', { class: 'tabular' }, fmtDateTime(lic.lastCheckedAt))
      );
      if (lic.suspension) {
        kv.appendChild(h('dt', {}, t('fieldSuspendedUntil')));
        kv.appendChild(h('dd', { class: 'tabular' }, fmtDateTime(lic.suspension.until)));
        kv.appendChild(h('dt', {}, t('fieldSubtractMode')));
        kv.appendChild(h('dd', {}, lic.suspension.subtractDays ? t('yes') : t('no')));
        if (lic.suspension.reason) {
          kv.appendChild(h('dt', {}, t('fieldSuspendReason')));
          kv.appendChild(h('dd', { dir: 'auto' }, lic.suspension.reason));
        }
      }
      bodyWrap.appendChild(h('div', { class: 'action-section' }, kv));

      if (lic.hadExpiredSuspension) {
        bodyWrap.appendChild(h('div', { class: 'alert alert-info' }, icon('info', 'icon-sm'), h('span', {}, t('expiredSuspNotice'))));
      }

      // Live client check simulator
      const verifyOut = h('div', {});
      const verifyBtn = h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        onclick: async () => {
          verifyBtn.disabled = true;
          clear(verifyOut);
          const vr = await verifyKeyAdmin(lic.key);
          verifyBtn.disabled = false;
          if (!vr.ok) { toast(vr.error, 'bad'); return; }
          const cr = vr.data.clientResponse || {};
          if (cr.ok) {
            const exp = cr.expires ? fmtDateTime(cr.expires) : t('noExpiry');
            verifyOut.appendChild(h('div', { class: 'alert alert-ok' }, icon('checkCircle', 'icon-sm'), h('span', { dir: 'auto', style: 'flex:1;min-width:0' }, t('verifyOk', { status: vr.data.httpStatus, plan: cr.plan || '—', exp }))));
          } else {
            verifyOut.appendChild(h('div', { class: 'alert alert-danger' }, icon('xCircle', 'icon-sm'), h('span', { dir: 'auto', style: 'flex:1;min-width:0' }, t('verifyFail', { status: vr.data.httpStatus, msg: cr.error || '—' }))));
          }
        },
      }, icon('activity', 'icon-xs'), t('verifyBtn'));
      bodyWrap.appendChild(h('div', { class: 'action-section' },
        h('h3', {}, icon('activity', 'icon-xs'), t('sectionVerify')),
        verifyBtn,
        verifyOut
      ));

      // Edit metadata
      const planOptions = [...new Set([...state.availablePlans, lic.plan])];
      const editPlan = h('select', { class: 'select' }, planOptions.map(p => h('option', { value: p, selected: p === lic.plan }, p.toUpperCase())));
      const editSeats = createSeatPolicy(lic.unlimitedDevices === true);
      const editOffline = h('input', {type:'number', class:'input', min:1, max:365, value:lic.offlineDays || 30});
      const editHolder = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 80, value: lic.holderName || '' });
      const editContact = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 120, value: lic.contact || '' });
      const editNote = h('textarea', { class: 'textarea', dir: 'auto', maxlength: 300 });
      editNote.value = lic.note || '';
      const saveMetaBtn = h('button', {
        type: 'button',
        class: 'btn btn-primary btn-sm',
        onclick: async () => {
          const offlineDays = Number(editOffline.value);
          if (!Number.isInteger(offlineDays) || offlineDays < 1 || offlineDays > 365) { toast(t('offlineDaysHelp'), 'bad'); return; }
          const supportsPolicies = typeof lic.unlimitedDevices === 'boolean' && Number.isInteger(lic.offlineDays);
          if (!supportsPolicies && (editSeats.isUnlimited() || offlineDays !== 30)) { toast(t('policyServerOld'), 'bad'); return; }
          saveMetaBtn.disabled = true;
          const r = await updateKey(lic.key, {
            ...(supportsPolicies ? { unlimitedDevices: editSeats.isUnlimited(), offlineDays } : {}),
            plan: editPlan.value,
            holderName: editHolder.value.trim(),
            contact: editContact.value.trim(),
            note: editNote.value.trim(),
          });
          saveMetaBtn.disabled = false;
          if (!r.ok) { toast(r.error, 'bad'); return; }
          toast(t('metadataSaved'), 'ok');
          await Promise.all([refreshDrawer(), load()]);
        },
      }, icon('edit', 'icon-xs'), t('save'));

      bodyWrap.appendChild(h('div', { class: 'action-section' },
        h('h3', {}, icon('edit', 'icon-xs'), t('sectionMetadata')),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' }, h('label', {}, t('colPlan')), editPlan),
          h('div', { class: 'field' }, h('label', {}, t('holderLabel')), editHolder)
        ),
        h('div', { class:'field' }, h('label', {}, t('seatPolicy')), editSeats.el),
        h('div', {class:'field'}, h('label', {}, t('offlineDaysLabel')), editOffline),
        h('p', {class:'field-help'}, t('offlineDaysHelp')),
        h('div', { class: 'field' }, h('label', {}, t('contactLabel')), editContact),
        h('div', { class: 'field' }, h('label', {}, t('noteLabel')), editNote),
        h('div', {}, saveMetaBtn)
      ));

      // Extend (only for limited licenses)
      if (!lic.unlimited) {
        const extMonths = h('select', { class: 'select' }, MONTH_PRESETS.map(m => h('option', { value: m }, t('extMonthOption', { n: m }))));
        const extDays = h('input', { type: 'number', min: 1, max: 3650, class: 'input tabular', placeholder: t('daysPlaceholder') });
        const extBtn = h('button', {
          type: 'button',
          class: 'btn btn-ok btn-sm',
          onclick: async () => {
            const rawDays = extDays.value.trim();
            const payload = rawDays ? { days: Number(rawDays) } : { months: Number(extMonths.value) };
            if (rawDays && (!Number.isInteger(payload.days) || payload.days < 1 || payload.days > 3650)) {
              toast(t('invalidDays'), 'bad');
              return;
            }
            const amount = rawDays ? `${payload.days} ${t('days')}` : t('monthOption', { n: payload.months });
            const ok = await confirmDialog({
              title: t('extendConfirmTitle'),
              message: t('extendConfirmMsg', { amount, key: lic.key }),
              confirmLabel: t('extendBtn'),
            });
            if (!ok) return;
            extBtn.disabled = true;
            const r = await extendKey(lic.key, payload);
            extBtn.disabled = false;
            if (!r.ok) { toast(r.error, 'bad'); return; }
            toast(t('extendedSuccess'), 'ok');
            await Promise.all([refreshDrawer(), load()]);
          },
        }, icon('plus', 'icon-xs'), t('extendBtn'));

        bodyWrap.appendChild(h('div', { class: 'action-section' },
          h('h3', {}, icon('calendar', 'icon-xs'), t('sectionExtend')),
          h('div', { class: 'inline-row' }, extMonths, extDays, extBtn)
        ));
      }

      // Suspend / Unsuspend
      if (lic.suspension) {
        const resumeBtn = h('button', {
          type: 'button',
          class: 'btn btn-ok btn-sm',
          onclick: async () => {
            const ok = await confirmDialog({
              title: t('unsuspendConfirmTitle'),
              message: t('unsuspendConfirmMsg', { key: lic.key }),
              confirmLabel: t('unsuspendBtn'),
            });
            if (!ok) return;
            resumeBtn.disabled = true;
            const r = await unsuspendKey(lic.key);
            resumeBtn.disabled = false;
            if (!r.ok) { toast(r.error, 'bad'); return; }
            toast(t('unsuspendedSuccess'), 'ok');
            await Promise.all([refreshDrawer(), load()]);
          },
        }, icon('play', 'icon-xs'), t('unsuspendBtn'));

        bodyWrap.appendChild(h('div', { class: 'action-section' },
          h('h3', {}, icon('play', 'icon-xs'), t('sectionUnsuspend')),
          resumeBtn
        ));
      } else if (lic.status !== 'expired') {
        const sDays = h('input', { type: 'number', min: 1, max: 3650, class: 'input tabular', value: '7' });
        const sReason = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 200, placeholder: t('suspendReasonPh') });
        const sSub = h('input', { type: 'checkbox' });
        const sBtn = h('button', {
          type: 'button',
          class: 'btn btn-warn btn-sm',
          onclick: async () => {
            const d = Number(sDays.value);
            if (!Number.isInteger(d) || d < 1 || d > 3650) { toast(t('invalidDays'), 'bad'); return; }
            const ok = await confirmDialog({
              title: t('suspendConfirmTitle'),
              message: t('suspendConfirmMsg', { key: lic.key, days: d }),
              confirmLabel: t('suspendBtn'),
              danger: false,
            });
            if (!ok) return;
            sBtn.disabled = true;
            const r = await suspendKey(lic.key, { days: d, subtractDays: sSub.checked, reason: sReason.value.trim() });
            sBtn.disabled = false;
            if (!r.ok) { toast(r.error, 'bad'); return; }
            toast(t('suspendedSuccess'), 'ok');
            await Promise.all([refreshDrawer(), load()]);
          },
        }, icon('pause', 'icon-xs'), t('suspendBtn'));

        bodyWrap.appendChild(h('div', { class: 'action-section' },
          h('h3', {}, icon('pause', 'icon-xs'), t('sectionSuspend')),
          h('div', { class: 'field-row' },
            h('div', { class: 'field' }, h('label', {}, t('suspendDaysLabel')), sDays),
            h('div', { class: 'field' }, h('label', {}, t('fieldSuspendReason')), sReason)
          ),
          h('label', { class: 'checkbox-row' }, sSub, h('span', {}, t('suspendSubtract'))),
          h('div', {}, sBtn)
        ));
      } else {
        bodyWrap.appendChild(h('div', { class: 'alert alert-info' }, icon('info', 'icon-sm'), h('span', {}, t('cannotSuspendExpired'))));
      }

      // Unlimited / Limited toggle
      const limMonths = h('select', { class: 'select' }, MONTH_PRESETS.map(m => h('option', { value: m }, t('monthOption', { n: m }))));
      const limDays = h('input', { type: 'number', min: 1, max: 3650, class: 'input tabular', placeholder: t('daysPlaceholder') });
      const limBtn = h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        onclick: async () => {
          const rawDays = limDays.value.trim();
          const payload = rawDays ? { days: Number(rawDays) } : { months: Number(limMonths.value) };
          if (rawDays && (!Number.isInteger(payload.days) || payload.days < 1 || payload.days > 3650)) {
            toast(t('invalidDays'), 'bad');
            return;
          }
          const amount = rawDays ? `${payload.days} ${t('days')}` : t('monthOption', { n: payload.months });
          const ok = await confirmDialog({
            title: t('limitConfirmTitle'),
            message: t('limitConfirmMsg', { key: lic.key, amount }),
            confirmLabel: t('setLimitedBtn'),
          });
          if (!ok) return;
          limBtn.disabled = true;
          const r = await limitKey(lic.key, payload);
          limBtn.disabled = false;
          if (!r.ok) { toast(r.error, 'bad'); return; }
          toast(t('limitedSuccess'), 'ok');
          await Promise.all([refreshDrawer(), load()]);
        },
      }, t('setLimitedBtn'));

      const unlimBtn = !lic.unlimited ? h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        onclick: async () => {
          const ok = await confirmDialog({
            title: t('unlimitedConfirmTitle'),
            message: t('unlimitedConfirmMsg', { key: lic.key }),
            confirmLabel: t('makeUnlimitedBtn'),
          });
          if (!ok) return;
          unlimBtn.disabled = true;
          const r = await unlimitedKey(lic.key);
          unlimBtn.disabled = false;
          if (!r.ok) { toast(r.error, 'bad'); return; }
          toast(t('unlimitedSuccess'), 'ok');
          await Promise.all([refreshDrawer(), load()]);
        },
      }, icon('infinity', 'icon-xs'), t('makeUnlimitedBtn')) : null;

      bodyWrap.appendChild(h('div', { class: 'action-section' },
        h('h3', {}, icon('infinity', 'icon-xs'), t('sectionLimitMode')),
        unlimBtn ? h('div', {}, unlimBtn) : null,
        h('div', { class: 'inline-row' }, limMonths, limDays, limBtn)
      ));

      // Connected Devices (1 PC + 1 Phone)
      const devs = lic.devices || {};
      const slotLine = (lbl, dev) => h('div', { class: 'inline-row', style: 'justify-content:space-between' },
        h('span', {}, lbl),
        dev ? h('span', { class: 'badge badge-ok' }, ltr(String(dev.id).slice(0, 14) + '…')) : h('span', { class: 'badge' }, t('deviceEmpty'))
      );
      const resetDevBtn = (devs.desktop || devs.mobile) ? h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        onclick: async () => {
          const ok = await confirmDialog({
            title: t('resetDevicesConfirmTitle'),
            message: t('resetDevicesConfirmMsg', { key: lic.key }),
            confirmLabel: t('resetDevicesBtn'),
          });
          if (!ok) return;
          resetDevBtn.disabled = true;
          const r = await resetDevicesKey(lic.key, 'all');
          resetDevBtn.disabled = false;
          if (!r.ok) { toast(r.error, 'bad'); return; }
          toast(t('resetDevicesSuccess'), 'ok');
          await Promise.all([refreshDrawer(), load()]);
        },
      }, t('resetDevicesBtn')) : null;
      bodyWrap.appendChild(h('div', { class: 'action-section' },
        h('h3', {}, icon('shield', 'icon-xs'), t('sectionDevices')),
        slotLine(t('deviceDesktop'), devs.desktop),
        slotLine(t('deviceMobile'), devs.mobile),
        resetDevBtn ? h('div', {}, resetDevBtn) : null
      ));

      // Danger Zone: Delete
      const delBtn = h('button', {
        type: 'button',
        class: 'btn btn-danger-solid btn-sm',
        onclick: async () => {
          const ok = await confirmDialog({
            title: t('deleteConfirmTitle'),
            message: t('deleteConfirmMsg', { key: lic.key }),
            confirmLabel: t('deleteBtn'),
            danger: true,
          });
          if (!ok) return;
          delBtn.disabled = true;
          const r = await deleteKey(lic.key);
          delBtn.disabled = false;
          if (!r.ok) { toast(r.error, 'bad'); return; }
          drawer.close();
          toast(t('deletedSuccess'), 'ok');
          await load();
        },
      }, icon('trash', 'icon-xs'), t('deleteBtn'));

      bodyWrap.appendChild(h('div', { class: 'action-section danger-zone' },
        h('h3', { style: 'color:var(--danger)' }, icon('trash', 'icon-xs'), t('sectionDanger')),
        h('div', {}, delBtn)
      ));
    }

    await refreshDrawer();
  }

  function applyFilters(opts = {}) {
    if (opts.status !== undefined) {
      state.status = opts.status;
      statusSelect.value = opts.status;
    }
    if (opts.plan !== undefined) {
      state.plan = opts.plan;
      syncPlanOptions();
    }
    if (opts.sort !== undefined) {
      state.sort = opts.sort;
      sortSelect.value = opts.sort;
    }
    state.page = 1;
    return load({ openKey: opts.openKey || null });
  }

  syncPlanOptions();

  return { el: container, load, applyFilters, openCreateModal, focusSearch: () => searchInput.focus() };
}
