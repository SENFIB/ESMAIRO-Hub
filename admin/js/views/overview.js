// ESMAIRO Hub — Overview Dashboard View (100% real Worker data)

import { fetchOverview, publicCheckKey } from '../api.js';
import { actionLabel, t } from '../i18n.js';
import { icon } from '../icons.js';
import { skeletonRows, stateBox } from '../ui.js';
import { clear, fmtDateTime, h, ltr, outcomeBadge } from '../utils.js';

export function createOverviewView({ onNavigate, onOpenCreate, onUpdated }) {
  const container = h('div', { style: 'display:flex;flex-direction:column;gap:16px' });

  async function load() {
    clear(container);
    container.appendChild(h('div', { class: 'card' }, skeletonRows(5)));

    const res = await fetchOverview();
    clear(container);

    if (!res.ok) {
      if (res.status === 401) return;
      container.appendChild(h('div', { class: 'card' },
        stateBox({
          iconName: 'alertTriangle',
          title: t('errGeneric'),
          description: res.error,
          actionLabel: t('retry'),
          onAction: () => load(),
        })
      ));
      return;
    }

    const d = res.data;
    if (onUpdated) onUpdated(d.serverTime || Date.now());

    // Maintenance warning banner
    if (d.maintenanceMode) {
      container.appendChild(h('div', { class: 'alert alert-warn', role: 'alert' },
        icon('alertTriangle', 'icon-sm'),
        h('span', { style: 'flex:1' }, t('maintenanceBanner')),
        h('button', {
          type: 'button',
          class: 'btn btn-warn btn-sm',
          onclick: () => onNavigate('settings'),
        }, t('navSettings'))
      ));
    }

    const c = d.counts || {};
    const expDays = d.expiringSoonDays || 7;

    // KPI Cards (every card navigates to the exact filtered view)
    const kpi = (label, value, sub, iconName, colorCls, onClick) =>
      h('button', { type: 'button', class: 'kpi-card', onclick: onClick },
        h('div', { class: 'kpi-top' },
          h('span', { class: 'kpi-label' }, label),
          h('span', { class: `kpi-icon ${colorCls}` }, icon(iconName, 'icon-sm'))
        ),
        h('div', { class: 'kpi-value tabular' }, String(value ?? 0)),
        h('div', { class: 'kpi-foot' }, sub)
      );

    container.appendChild(h('div', { class: 'kpi-grid' },
      kpi(t('kpiTotal'), c.total, t('kpiTotalSub'), 'key', 'info', () => onNavigate('licenses', { status: 'all' })),
      kpi(t('kpiActive'), c.active, t('kpiActiveSub'), 'checkCircle', 'ok', () => onNavigate('licenses', { status: 'active' })),
      kpi(t('kpiUnlimited'), c.unlimited, t('kpiUnlimitedSub'), 'infinity', 'violet', () => onNavigate('licenses', { status: 'unlimited' })),
      kpi(t('kpiExpiringSoon'), c.expiringSoon, t('kpiExpiringSoonSub', { days: expDays }), 'clock', 'warn', () => onNavigate('licenses', { status: 'expiring_soon' })),
      kpi(t('kpiSuspended'), c.suspended, t('kpiSuspendedSub'), 'pause', 'warn', () => onNavigate('licenses', { status: 'suspended' })),
      kpi(t('kpiExpired'), c.expired, t('kpiExpiredSub'), 'xCircle', 'danger', () => onNavigate('licenses', { status: 'expired' })),
      kpi(t('kpiChecks24h'), c.recentChecks24h, t('kpiChecks24hSub', { total: c.totalChecks || 0 }), 'activity', 'info', () => onNavigate('licenses', { sort: 'last_check_desc' })),
      kpi(t('kpiSessions'), d.activeSessions || 0, t('kpiSessionsSub'), 'shield', 'ok', () => onNavigate('settings'))
    ));

    // Middle row: Plan distribution + Quick check / Demo key status
    const plans = Array.isArray(d.planBreakdown) ? d.planBreakdown : [];
    const maxCount = Math.max(1, ...plans.map(p => p.count));

    const planCard = h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, t('planDistribution')),
          h('p', { class: 'card-sub' }, t('planDistributionSub'))
        ),
        h('button', {
          type: 'button',
          class: 'btn btn-primary btn-sm',
          onclick: () => onOpenCreate(),
        }, icon('plus', 'icon-xs'), t('createLicense'))
      ),
      plans.length
        ? h('div', { class: 'bar-list' }, plans.map(p => {
            const pct = Math.round((p.count / maxCount) * 100);
            return h('div', {
              style: 'cursor:pointer',
              onclick: () => onNavigate('licenses', { plan: p.plan, status: 'all' }),
            },
              h('div', { class: 'bar-item-head' },
                h('span', { class: 'plan-chip' }, p.plan),
                h('strong', { class: 'tabular' }, `${p.count}`)
              ),
              h('div', { class: 'bar-track' },
                h('div', { class: 'bar-fill', style: `width:${Math.max(4, pct)}%` })
              )
            );
          }))
        : stateBox({
            iconName: 'key',
            title: t('emptyLicensesTitle'),
            description: t('emptyLicensesDesc'),
            actionLabel: t('createLicense'),
            onAction: () => onOpenCreate(),
          })
    );

    // Quick public check card
    const checkInput = h('input', {
      type: 'text',
      class: 'input mono',
      placeholder: t('quickCheckPh'),
      autocomplete: 'off',
      spellcheck: 'false',
    });
    const checkOutput = h('div', { style: 'min-height:20px' });
    const checkBtn = h('button', { type: 'submit', class: 'btn btn-ghost' }, icon('search', 'icon-xs'), t('quickCheckBtn'));

    const quickForm = h('form', {
      class: 'inline-row',
      onsubmit: async e => {
        e.preventDefault();
        const k = checkInput.value.trim();
        if (!k) return;
        checkBtn.disabled = true;
        clear(checkOutput);
        checkOutput.appendChild(h('span', { style: 'font-size:12.5px;color:var(--muted)' }, t('loading')));
        const r = await publicCheckKey(k);
        checkBtn.disabled = false;
        clear(checkOutput);
        if (r.ok) {
          const exp = r.data.expires ? fmtDateTime(r.data.expires) : t('noExpiry');
          checkOutput.appendChild(h('div', { class: 'alert alert-ok' },
            icon('checkCircle', 'icon-sm'),
            h('span', { dir: 'auto', style: 'flex:1;min-width:0' }, t('verifyOk', { status: r.status, plan: r.data.plan || '—', exp }))
          ));
        } else {
          checkOutput.appendChild(h('div', { class: 'alert alert-danger' },
            icon('xCircle', 'icon-sm'),
            h('span', { dir: 'auto', style: 'flex:1;min-width:0' }, t('verifyFail', { status: r.status || 'ERR', msg: r.error }))
          ));
        }
      },
    }, checkInput, checkBtn);

    const demoEnabled = Boolean(d.demoKey && d.demoKey.enabled);
    const quickCard = h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px' },
      h('div', {},
        h('h2', { class: 'card-title' }, t('quickActions')),
        h('p', { class: 'card-sub' }, t('overviewDesc'))
      ),
      quickForm,
      h('p', { class: 'field-help' }, t('quickCheckHint')),
      checkOutput,
      h('div', {
        style: 'margin-top:auto;padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap',
      },
        h('div', { style: 'min-width:0' },
          h('div', { style: 'font-size:12px;color:var(--muted)' }, t('demoKeyStatus')),
          h('div', { style: 'font-size:12.5px;font-weight:600;margin-top:2px' }, (d.demoKey && d.demoKey.key) ? ltr(d.demoKey.key) : '—')
        ),
        h('span', { class: `badge ${demoEnabled ? 'badge-info' : 'badge-danger'}` },
          icon(demoEnabled ? 'checkCircle' : 'xCircle', 'icon-xs'),
          demoEnabled ? t('statusEnabled') : t('statusDisabled')
        )
      )
    );

    container.appendChild(h('div', { class: 'grid-asymmetric' }, planCard, quickCard));

    // Bottom row: Expiring soon + Recent audit
    const expList = Array.isArray(d.expiringSoonList) ? d.expiringSoonList : [];
    const expCard = h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, icon('clock', 'icon-sm'), t('expiringWatchlist')),
          h('p', { class: 'card-sub' }, t('expiringWatchlistSub', { days: expDays }))
        ),
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onclick: () => onNavigate('licenses', { status: 'expiring_soon' }),
        }, t('viewAll'))
      ),
      expList.length
        ? h('div', { class: 'item-list' }, expList.map(item =>
            h('div', {
              class: 'item-row',
              style: 'cursor:pointer',
              onclick: () => onNavigate('licenses', { openKey: item.key }),
            },
              h('div', { class: 'item-row-main' },
                h('div', { class: 'item-row-title' }, ltr(item.key)),
                h('div', { class: 'item-row-sub' },
                  h('bdi', { dir: 'auto' }, item.holderName || item.plan),
                  ' · ',
                  h('bdi', { class: 'tabular' }, fmtDateTime(item.expiresAt))
                )
              ),
              h('span', { class: 'badge badge-warn' },
                icon('clock', 'icon-xs'),
                t('remainingDays', { days: item.remainingDays ?? 0 })
              )
            )
          ))
        : stateBox({ iconName: 'checkCircle', title: t('noExpiring') })
    );

    const auditList = Array.isArray(d.recentAudit) ? d.recentAudit : [];
    const auditCard = h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, icon('history', 'icon-sm'), t('recentActivity')),
          h('p', { class: 'card-sub' }, t('recentActivitySub'))
        ),
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onclick: () => onNavigate('audit'),
        }, t('viewAll'))
      ),
      auditList.length
        ? h('div', { class: 'item-list' }, auditList.map(entry =>
            h('div', { class: 'item-row' },
              h('div', { class: 'item-row-main' },
                h('div', { class: 'item-row-title' }, actionLabel(entry.action)),
                h('div', { class: 'item-row-sub' },
                  entry.targetKey ? [ltr(entry.targetKey), ' · '] : null,
                  h('bdi', { class: 'tabular' }, fmtDateTime(entry.timestamp))
                )
              ),
              outcomeBadge(entry.ok)
            )
          ))
        : stateBox({ iconName: 'history', title: t('noAuditYet') })
    );

    container.appendChild(h('div', { class: 'grid-2' }, expCard, auditCard));
  }

  return { el: container, load };
}
