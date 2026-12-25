// ESMAIRO Hub — Worker Settings & Active Sessions View

import { getSettings, listSessions, revokeAllSessions, revokeSession, updateSettings } from '../api.js';
import { getLang, LANGS, t } from '../i18n.js';
import { icon } from '../icons.js';
import { confirmDialog, skeletonRows, stateBox, toast } from '../ui.js';
import { clear, fmtDateTime, h, ltr } from '../utils.js';

export function createSettingsView({ onUpdated, onSignedOut, getAppearance, onToggleTheme, onChangeLang, onToggleAuto }) {
  const container = h('div', { style: 'display:flex;flex-direction:column;gap:16px' });

  async function load() {
    clear(container);
    container.appendChild(h('div', { class: 'card' }, skeletonRows(6)));

    const [setRes, sessRes] = await Promise.all([getSettings(), listSessions()]);
    clear(container);

    if (!setRes.ok) {
      if (setRes.status === 401) return;
      container.appendChild(h('div', { class: 'card' },
        stateBox({
          iconName: 'alertTriangle',
          title: t('errGeneric'),
          description: setRes.error,
          actionLabel: t('retry'),
          onAction: () => load(),
        })
      ));
      return;
    }

    const s = setRes.data.settings;
    const meta = setRes.data.meta || {};
    let allowedPlans = Array.isArray(s.allowedPlans) ? [...s.allowedPlans] : ['pro'];
    if (onUpdated) onUpdated(Date.now());

    // Switch helper
    const makeSwitch = (checked, labelText) => {
      const inp = h('input', { type: 'checkbox', checked, 'aria-label': labelText });
      const wrap = h('label', { class: 'switch' }, inp, h('span', { class: 'switch-slider' }));
      return { inp, wrap };
    };

    const maintSw = makeSwitch(s.maintenanceMode, t('setMaintTitle'));
    const maintMsg = h('input', { type: 'text', class: 'input', dir: 'auto', maxlength: 200, value: s.maintenanceMessage || '' });

    const keyPrefix = h('input', { type: 'text', class: 'input mono', maxlength: 12, value: s.keyPrefix || 'ESMAIRO' });
    const defaultPlanSel = h('select', { class: 'select' });
    const defaultMonths = h('input', { type: 'number', min: 1, max: 120, class: 'input tabular', value: String(s.defaultDurationMonths || 3) });
    const expiringDays = h('input', { type: 'number', min: 1, max: 90, class: 'input tabular', value: String(s.expiringSoonDays || 7) });

    const sessionTtl = h('input', { type: 'number', min: 1, max: 168, class: 'input tabular', value: String(s.sessionTtlHours || 12) });
    const maxLogin = h('input', { type: 'number', min: 3, max: 20, class: 'input tabular', value: String(s.maxLoginAttempts || 5) });
    const checkRl = h('input', { type: 'number', min: 10, max: 600, class: 'input tabular', value: String(s.checkRateLimitPerMin || 60) });

    // App footer branding inputs (FA / EN / AR)
    const poweredByFa = h('input', {
      type: 'text',
      class: 'input',
      dir: 'rtl',
      lang: 'fa',
      maxlength: 120,
      placeholder: 'قدرت گرفته از اسماعیل',
      value: s.poweredByFa || 'قدرت گرفته از اسماعیل',
    });
    const poweredByEn = h('input', {
      type: 'text',
      class: 'input',
      dir: 'ltr',
      lang: 'en',
      maxlength: 120,
      placeholder: 'Powered by Esmaeil',
      value: s.poweredByEn || 'Powered by Esmaeil',
    });
    const poweredByAr = h('input', {
      type: 'text',
      class: 'input',
      dir: 'rtl',
      lang: 'ar',
      maxlength: 120,
      placeholder: 'مدعوم من إسماعيل',
      value: s.poweredByAr || 'مدعوم من إسماعيل',
    });
    const brandingPreview = h('div', {
      style: 'font-size:13px;font-weight:600;color:var(--text);margin-top:4px',
      dir: 'auto',
    });
    const syncBrandingPreview = () => {
      const lang = getLang();
      const val = lang === 'fa' ? poweredByFa.value : lang === 'ar' ? poweredByAr.value : poweredByEn.value;
      brandingPreview.textContent = (val || '').trim() || '—';
    };
    poweredByFa.addEventListener('input', syncBrandingPreview);
    poweredByEn.addEventListener('input', syncBrandingPreview);
    poweredByAr.addEventListener('input', syncBrandingPreview);
    syncBrandingPreview();

    // Dynamic Pricing & Payments (Toman for FA, USDT TRC20 for non-FA)
    const PLAN_MONTHS = [1, 3, 6, 9, 12];
    const tomanDef = { 1: 150000, 3: 390000, 6: 690000, 9: 950000, 12: 1190000 };
    const usdtDef = { 1: 5, 3: 12, 6: 21, 9: 29, 12: 36 };
    const tomanInputs = {};
    const usdtInputs = {};
    for (const m of PLAN_MONTHS) {
      const k = String(m);
      tomanInputs[k] = h('input', {
        type: 'number', min: 1000, max: 500000000, step: 1000,
        class: 'input tabular', dir: 'ltr',
        value: String((s.pricesToman && s.pricesToman[k]) || tomanDef[k]),
      });
      usdtInputs[k] = h('input', {
        type: 'number', min: 0.1, max: 100000, step: 0.1,
        class: 'input tabular', dir: 'ltr',
        value: String((s.pricesUsdt && s.pricesUsdt[k]) || usdtDef[k]),
      });
    }
    const usdtWalletIn = h('input', {
      type: 'text', class: 'input mono', dir: 'ltr', maxlength: 40,
      placeholder: 'TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      value: s.usdtTrc20Wallet || '',
    });
    const emailOrdersSw = makeSwitch(s.emailOrdersEnabled !== false, t('setEmailOrdersEn'));
    const usdtAutoSw = makeSwitch(s.usdtAutoEnabled !== false, t('setUsdtAutoEn'));
    const purchasesSw = makeSwitch(s.purchasesEnabled !== false, t('setPurchEn'));
    const trialSw = makeSwitch(s.trialMode === true, t('setTrialEn'));
    const trialDaysIn = h('input', { type: 'number', min: 1, max: 30, class: 'input tabular', value: String(s.trialDays || 3) });

    // Allowed plans editor
    const tagsWrap = h('div', { class: 'tag-list' });
    const addPlanInput = h('input', { type: 'text', class: 'input mono', maxlength: 32, placeholder: t('addPlanPh') });

    function syncPlansUI() {
      clear(tagsWrap);
      for (const p of allowedPlans) {
        const rmBtn = allowedPlans.length > 1
          ? h('button', {
              type: 'button',
              'aria-label': `Remove ${p}`,
              onclick: () => {
                allowedPlans = allowedPlans.filter(x => x !== p);
                syncPlansUI();
              },
            }, '×')
          : null;
        tagsWrap.appendChild(h('span', { class: 'tag' }, p, rmBtn));
      }
      const prevDef = defaultPlanSel.value || s.defaultPlan;
      clear(defaultPlanSel);
      for (const p of allowedPlans) {
        defaultPlanSel.appendChild(h('option', { value: p, selected: p === prevDef }, p.toUpperCase()));
      }
      if (!allowedPlans.includes(defaultPlanSel.value) && allowedPlans[0]) {
        defaultPlanSel.value = allowedPlans[0];
      }
    }
    syncPlansUI();

    const addPlan = () => {
      const slug = addPlanInput.value.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(slug)) {
        toast(t('errInvalidPlanSlug'), 'bad');
        return;
      }
      if (!allowedPlans.includes(slug)) {
        allowedPlans.push(slug);
        syncPlansUI();
      }
      addPlanInput.value = '';
    };

    const saveBtn = h('button', { type: 'submit', class: 'btn btn-primary' }, icon('check', 'icon-xs'), t('save'));

    const form = h('form', {
      style: 'display:flex;flex-direction:column;gap:16px',
      onsubmit: async e => {
        e.preventDefault();

        // Confirm critical toggles
        if (!s.maintenanceMode && maintSw.inp.checked) {
          const ok = await confirmDialog({
            title: t('maintConfirmTitle'),
            message: t('maintConfirmMsg'),
            confirmLabel: t('confirm'),
          });
          if (!ok) return;
        }
        const payload = {
          maintenanceMode: maintSw.inp.checked,
          maintenanceMessage: maintMsg.value.trim(),
          allowedPlans,
          defaultPlan: defaultPlanSel.value,
          defaultDurationMonths: Number(defaultMonths.value),
          keyPrefix: keyPrefix.value.trim().toUpperCase(),
          expiringSoonDays: Number(expiringDays.value),
          sessionTtlHours: Number(sessionTtl.value),
          maxLoginAttempts: Number(maxLogin.value),
          checkRateLimitPerMin: Number(checkRl.value),
          poweredByFa: poweredByFa.value.trim(),
          poweredByEn: poweredByEn.value.trim(),
          poweredByAr: poweredByAr.value.trim(),
          pricesToman: Object.fromEntries(PLAN_MONTHS.map(m => [String(m), Math.round(Number(tomanInputs[String(m)].value))])),
          pricesUsdt: Object.fromEntries(PLAN_MONTHS.map(m => [String(m), Number(usdtInputs[String(m)].value)])),
          usdtTrc20Wallet: usdtWalletIn.value.trim(),
          emailOrdersEnabled: emailOrdersSw.inp.checked,
          usdtAutoEnabled: usdtAutoSw.inp.checked,
          purchasesEnabled: purchasesSw.inp.checked,
          trialMode: trialSw.inp.checked,
          trialDays: Number(trialDaysIn.value) || 3,
        };

        saveBtn.disabled = true;
        clear(saveBtn);
        saveBtn.appendChild(h('span', {}, t('saving')));
        const res = await updateSettings(payload);
        saveBtn.disabled = false;
        clear(saveBtn);
        saveBtn.appendChild(icon('check', 'icon-xs'));
        saveBtn.appendChild(h('span', {}, t('save')));

        if (!res.ok) {
          toast(res.error, 'bad');
          return;
        }
        toast(t('settingsSaved'), 'ok');
        await load();
      },
    },
      // Public access card
      h('section', { class: 'card' },
        h('h2', { class: 'card-title' }, icon('server', 'icon-sm'), t('setPublicTitle')),
        h('div', { class: 'switch-row' },
          h('div', { class: 'switch-info' },
            h('div', { class: 'switch-title' }, t('setMaintTitle')),
            h('div', { class: 'switch-desc' }, t('setMaintDesc'))
          ),
          maintSw.wrap
        ),
        h('div', { class: 'field', style: 'margin-top:12px' },
          h('label', {}, t('setMaintMsg')),
          maintMsg
        )
      ),

      // Defaults & Plans card
      h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px' },
        h('h2', { class: 'card-title' }, icon('key', 'icon-sm'), t('setDefaultsTitle')),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' },
            h('label', {}, t('setKeyPrefix')),
            keyPrefix,
            h('p', { class: 'field-help' }, t('setKeyPrefixHelp'))
          ),
          h('div', { class: 'field' },
            h('label', {}, t('setDefaultPlan')),
            defaultPlanSel
          )
        ),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' },
            h('label', {}, t('setDefaultMonths')),
            defaultMonths
          ),
          h('div', { class: 'field' },
            h('label', {}, t('setExpiringDays')),
            expiringDays
          )
        ),
        h('div', { class: 'field' },
          h('label', {}, t('setAllowedPlans')),
          tagsWrap,
          h('div', { class: 'inline-row' },
            addPlanInput,
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: addPlan }, icon('plus', 'icon-xs'), t('addPlanBtn'))
          )
        )
      ),

      // App footer branding card (FA / EN / AR)
      h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px' },
        h('h2', { class: 'card-title' }, icon('sparkles', 'icon-sm'), t('setBrandingTitle')),
        h('p', { class: 'card-sub' }, t('setBrandingDesc')),
        h('div', { class: 'field' },
          h('label', {}, t('setPoweredByFa')),
          poweredByFa
        ),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' },
            h('label', {}, t('setPoweredByEn')),
            poweredByEn
          ),
          h('div', { class: 'field' },
            h('label', {}, t('setPoweredByAr')),
            poweredByAr
          )
        ),
        h('div', {
          style: 'padding:12px 14px;border-radius:var(--radius-sm);background:var(--surface-2);border:1px solid var(--border);text-align:center',
        },
          h('div', { style: 'font-size:11.5px;color:var(--muted)' }, t('setBrandingPreview')),
          brandingPreview
        )
      ),

      // Pro pricing & payment card (Toman + USDT TRC20)
      h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px' },
        h('h2', { class: 'card-title' }, icon('creditCard', 'icon-sm'), t('setPricingTitle')),
        h('p', { class: 'card-sub' }, t('setPricingDesc')),
        h('div', { style: 'font-size:13px;font-weight:700;margin-top:2px' }, t('setPricingToman')),
        h('div', { class: 'field-row', style: 'grid-template-columns:repeat(auto-fit,minmax(125px,1fr))' },
          PLAN_MONTHS.map(m => h('div', { class: 'field' },
            h('label', {}, t('setMonthsLbl', { m })),
            tomanInputs[String(m)]
          ))
        ),
        h('div', { style: 'font-size:13px;font-weight:700;margin-top:6px' }, t('setPricingUsdt')),
        h('div', { class: 'field-row', style: 'grid-template-columns:repeat(auto-fit,minmax(125px,1fr))' },
          PLAN_MONTHS.map(m => h('div', { class: 'field' },
            h('label', {}, t('setMonthsLbl', { m })),
            usdtInputs[String(m)]
          ))
        ),
        h('div', { class: 'field' },
          h('label', {}, t('setUsdtWallet')),
          usdtWalletIn,
          h('p', { class: 'field-help' }, t('setUsdtWalletHelp'))
        ),
        h('div', { class: 'switch-row' },
          h('div', { class: 'switch-info' },
            h('div', { class: 'switch-title' }, t('setEmailOrdersEn')),
            h('div', { class: 'switch-desc' }, t('setEmailOrdersDesc'))
          ),
          emailOrdersSw.wrap
        ),
        h('div', { class: 'switch-row' },
          h('div', { class: 'switch-info' },
            h('div', { class: 'switch-title' }, t('setUsdtAutoEn')),
            h('div', { class: 'switch-desc' }, t('setUsdtAutoDesc'))
          ),
          usdtAutoSw.wrap
        ),
        h('div', { class: 'switch-row' },
          h('div', { class: 'switch-info' },
            h('div', { class: 'switch-title' }, t('setPurchEn')),
            h('div', { class: 'switch-desc' }, t('setPurchDesc'))
          ),
          purchasesSw.wrap
        ),
        h('div', { class: 'switch-row' },
          h('div', { class: 'switch-info' },
            h('div', { class: 'switch-title' }, t('setTrialEn')),
            h('div', { class: 'switch-desc' }, t('setTrialDesc'))
          ),
          trialSw.wrap
        ),
        h('div', { class: 'field', style: 'max-width:220px' },
          h('label', {}, t('setTrialDays')),
          trialDaysIn
        )
      ),

      // Security & Rate limits card
      h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:14px' },
        h('h2', { class: 'card-title' }, icon('shield', 'icon-sm'), t('setSecurityTitle')),
        h('div', { class: 'field-row' },
          h('div', { class: 'field' },
            h('label', {}, t('setSessionTtl')),
            sessionTtl
          ),
          h('div', { class: 'field' },
            h('label', {}, t('setMaxLogin')),
            maxLogin
          )
        ),
        h('div', { class: 'field' },
          h('label', {}, t('setCheckRl')),
          checkRl
        ),
        h('div', { style: 'display:flex;justify-content:flex-end' }, saveBtn)
      )
    );

    // Local display settings are independent of Worker settings and never pretend to update the server.
    const appearance = getAppearance ? getAppearance() : { theme: 'dark', autoRefresh: false };
    const dark = makeSwitch(appearance.theme === 'dark', t('darkMode'));
    const auto = makeSwitch(appearance.autoRefresh, t('autoRefresh'));
    dark.inp.addEventListener('change', () => { if (onToggleTheme) onToggleTheme(); });
    auto.inp.addEventListener('change', () => { if (onToggleAuto) onToggleAuto(); });
    const language = h('select', { class: 'select', 'aria-label': t('language'), style: 'width:auto;min-width:130px', onchange: e => { if (onChangeLang) onChangeLang(e.target.value); } },
      LANGS.map(l => h('option', { value: l.code, selected: l.code === getLang() }, l.label)));
    const generalRow = (title, desc, control) => h('div', { class: 'switch-row' },
      h('div', { class: 'switch-info' }, h('div', { class: 'switch-title' }, title), h('div', { class: 'switch-desc' }, desc)), control);
    container.appendChild(h('section', { class: 'card' },
      h('h2', { class: 'card-title' }, icon('settings', 'icon-sm'), t('generalSettings')),
      h('p', { class: 'card-sub' }, t('generalSettingsSub')),
      generalRow(t('darkMode'), t('darkModeDesc'), dark.wrap),
      generalRow(t('autoRefresh'), t('autoRefreshDesc'), auto.wrap),
      generalRow(t('language'), t('languageDesc'), language)
    ));
    container.appendChild(form);

    // Active sessions card
    const sessions = (sessRes.ok && sessRes.data && sessRes.data.sessions) || [];
    const revokeAllBtn = h('button', {
      type: 'button',
      class: 'btn btn-danger btn-sm',
      disabled: sessions.length <= 1,
      onclick: async () => {
        const ok = await confirmDialog({
          title: t('revokeAllConfirmTitle'),
          message: t('revokeAllConfirmMsg'),
          confirmLabel: t('revokeAllBtn'),
          danger: true,
        });
        if (!ok) return;
        const r = await revokeAllSessions(false);
        if (!r.ok) { toast(r.error, 'bad'); return; }
        toast(t('revokedAllSuccess', { count: r.data.revokedCount }), 'ok');
        await load();
      },
    }, t('revokeAllBtn'));

    container.appendChild(h('section', { class: 'card' },
      h('div', { class: 'card-header' },
        h('div', {},
          h('h2', { class: 'card-title' }, icon('lock', 'icon-sm'), t('sessionsTitle')),
          h('p', { class: 'card-sub' }, t('sessionsSub'))
        ),
        revokeAllBtn
      ),
      sessions.length
        ? h('div', { class: 'item-list' }, sessions.map(sess =>
            h('div', { class: 'item-row' },
              h('div', { class: 'item-row-main' },
                h('div', { class: 'item-row-title', style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap' },
                  ltr(sess.id),
                  sess.isCurrent ? h('span', { class: 'badge badge-ok' }, icon('checkCircle', 'icon-xs'), t('sessionCurrent')) : null
                ),
                h('div', { class: 'item-row-sub' },
                  h('bdi', { dir: 'auto' }, sess.userAgent || '—'),
                  ' · ',
                  sess.ipHash ? ltr(sess.ipHash) : '—',
                  ' · ',
                  h('bdi', {}, `${t('sessionExpires')}: `),
                  h('bdi', { class: 'tabular' }, fmtDateTime(sess.expiresAt))
                )
              ),
              h('button', {
                type: 'button',
                class: 'btn btn-danger btn-sm',
                onclick: async () => {
                  const r = await revokeSession(sess.id);
                  if (!r.ok) { toast(r.error, 'bad'); return; }
                  toast(t('revokedSuccess'), 'ok');
                  if (r.data.revokedCurrent && onSignedOut) {
                    onSignedOut();
                  } else {
                    await load();
                  }
                },
              }, t('revokeBtn'))
            )
          ))
        : stateBox({ iconName: 'lock', title: t('noResultsTitle') })
    ));

    // Service info card
    container.appendChild(h('section', { class: 'card' },
      h('h2', { class: 'card-title', style: 'margin-bottom:10px' }, icon('info', 'icon-sm'), t('serverInfoTitle')),
      h('dl', { class: 'detail-kv' },
        h('dt', {}, t('versionLabel')), h('dd', {}, meta.version ? ltr(meta.version) : '—'),
        h('dt', {}, t('allowedOriginsLabel')), h('dd', {}, Array.isArray(meta.allowedOrigins) && meta.allowedOrigins.length ? ltr(meta.allowedOrigins.join(', ')) : '—'),
        h('dt', {}, t('lastUpdated')), h('dd', { class: 'tabular' }, fmtDateTime(s.updatedAt))
      )
    ));
  }

  return { el: container, load };
}
