// ESMAIRO Hub — Persistent Server-Side Audit Log View

import { listAudit } from '../api.js';
import { actionLabel, t } from '../i18n.js';
import { icon } from '../icons.js';
import { skeletonRows, stateBox } from '../ui.js';
import { clear, debounce, fmtDateTime, h, ltr, outcomeBadge } from '../utils.js';

export function createAuditView({ onUpdated }) {
  const state = {
    q: '',
    action: 'all',
    outcome: 'all',
    page: 1,
    pageSize: 25,
    availableActions: [],
    items: [],
    total: 0,
    totalPages: 1,
  };

  const container = h('div', { style: 'display:flex;flex-direction:column;gap:14px' });

  const searchInput = h('input', {
    type: 'search',
    class: 'input',
    dir: 'auto',
    placeholder: t('auditSearchPh'),
    'aria-label': t('auditSearchPh'),
    oninput: debounce(e => {
      state.q = e.target.value.trim();
      state.page = 1;
      load();
    }, 260),
  });

  const actionSelect = h('select', {
    class: 'select',
    'aria-label': t('filterAction'),
    onchange: e => {
      state.action = e.target.value;
      state.page = 1;
      load();
    },
  });

  const outcomeSelect = h('select', {
    class: 'select',
    'aria-label': t('filterOutcome'),
    onchange: e => {
      state.outcome = e.target.value;
      state.page = 1;
      load();
    },
  },
    h('option', { value: 'all' }, `${t('filterOutcome')}: ${t('all')}`),
    h('option', { value: 'ok' }, t('outcomeOk')),
    h('option', { value: 'fail' }, t('outcomeFail'))
  );

  const listCard = h('section', { class: 'card' });

  container.appendChild(h('section', { class: 'card' },
    h('div', { class: 'toolbar' },
      h('div', { class: 'input-icon-wrap search-box' },
        h('span', { class: 'leading-icon' }, icon('search', 'icon-sm')),
        searchInput
      ),
      actionSelect,
      outcomeSelect
    )
  ));
  container.appendChild(listCard);

  function syncActionOptions() {
    clear(actionSelect);
    actionSelect.appendChild(h('option', { value: 'all', selected: state.action === 'all' }, `${t('filterAction')}: ${t('all')}`));
    for (const a of state.availableActions) {
      actionSelect.appendChild(h('option', { value: a, selected: state.action === a }, actionLabel(a)));
    }
  }

  async function load() {
    clear(listCard);
    listCard.appendChild(skeletonRows(6));

    const res = await listAudit({
      q: state.q,
      action: state.action,
      outcome: state.outcome,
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
    state.availableActions = d.availableActions || [];
    syncActionOptions();
    if (onUpdated) onUpdated(Date.now());

    if (!state.items.length) {
      listCard.appendChild(stateBox({
        iconName: 'history',
        title: t('noAuditYet'),
      }));
      return;
    }

    const table = h('div', { class: 'table-wrap responsive-table' },
      h('table', { class: 'table' },
        h('thead', {},
          h('tr', {},
            h('th', {}, t('colTime')),
            h('th', {}, t('colAction')),
            h('th', {}, t('colTarget')),
            h('th', {}, t('colDetails')),
            h('th', {}, t('colActor')),
            h('th', {}, t('colOutcome'))
          )
        ),
        h('tbody', {}, state.items.map(e =>
          h('tr', {},
            h('td', { class: 'tabular', style: 'white-space:nowrap' }, fmtDateTime(e.timestamp)),
            h('td', {}, h('strong', {}, actionLabel(e.action))),
            h('td', {}, e.targetKey ? ltr(e.targetKey) : '—'),
            h('td', { dir: 'auto', style: 'max-width:340px;word-break:break-word' }, e.details || '—'),
            h('td', { style: 'font-size:12px;color:var(--muted)' }, e.ipHash ? ltr(e.ipHash) : '—'),
            h('td', {}, outcomeBadge(e.ok))
          )
        ))
      )
    );

    const cards = h('div', { class: 'mobile-cards' }, state.items.map(e =>
      h('div', { class: 'lic-card', style: 'cursor:default' },
        h('div', { class: 'lic-card-top' },
          h('strong', {}, actionLabel(e.action)),
          outcomeBadge(e.ok)
        ),
        e.targetKey ? h('div', { class: 'key-text' }, e.targetKey) : null,
        h('div', { dir: 'auto', style: 'font-size:12.5px;color:var(--text-soft)' }, e.details || '—'),
        h('div', { style: 'font-size:11.5px;color:var(--muted)' },
          h('bdi', { class: 'tabular' }, fmtDateTime(e.timestamp)),
          ' · ',
          e.ipHash ? ltr(e.ipHash) : '—'
        )
      )
    ));

    const pager = h('div', { class: 'pagination' },
      h('span', { class: 'tabular' }, t('pageOf', { page: state.page, total: state.totalPages, count: state.total })),
      h('div', { class: 'pagination-controls' },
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

    listCard.appendChild(table);
    listCard.appendChild(cards);
    listCard.appendChild(pager);
  }

  syncActionOptions();
  return { el: container, load, focusSearch: () => searchInput.focus() };
}
