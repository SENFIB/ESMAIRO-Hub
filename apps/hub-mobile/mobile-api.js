/*
 * Browser-compatible bridge for the Android companion build.
 * Native Windows-only APIs intentionally resolve safely as unavailable here.
 */
(() => {
  const key = 'esmairo-hub-mobile-data-v1';
  const noop = () => {};
  const load = async () => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const save = async data => { try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; } };
  const info = async value => {
    const p = String(value || '').trim();
    try { const u = new URL(p); if (['http:', 'https:'].includes(u.protocol)) return { kind: 'url', path: u.href, name: u.hostname.replace(/^www\./, '') }; } catch {}
    return { kind: null, path: p };
  };
  window.api = {
    isMobile: true,
    load, save,
    boot: async () => ({ pop: [] }),
    prefs: async () => true,
    setTitle: async () => true,
    appReady: async () => true,
    monCfg: async () => true,
    monStatic: async () => ({ cpu: 'Native sensors are not available in this companion build' }),
    onMon: noop,
    apps: async () => [],
    info,
    pathOf: file => file?.name || '',
    launch: async item => {
      const target = item?.path || '';
      if (/^https?:\/\//i.test(target)) {
        try { window.open(target, '_blank', 'noopener,noreferrer'); return { ok: true }; }
        catch (error) { return { ok: false, error: String(error) }; }
      }
      return { ok: false, error: 'This item type is not supported on Android.' };
    },
    pick: async () => null,
    icon: async () => null,
    iconApp: async () => null,
    jsonOpen: async () => null,
    jsonSave: async () => false,
    openDate: async () => false,
    openDefaults: async () => false,
    geo: async () => new Promise(resolve => {
      if (!navigator.geolocation) return resolve({ error: 'Location is not available.' });
      navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }), e => resolve({ error: e.message }));
    }),
    json: async url => { try { const r = await fetch(url); return await r.json(); } catch (e) { return { error: String(e) }; } },
    adblock: async () => true,
    onBrOpen: noop, onBrDl: noop, onBlocked: noop,
    dmList: async () => ({ jobs: [], cfg: { max: 1, conn: 1, limit: 0, dir: '', clip: false, capture: false, sniff: false, retry: 0, sched: { on: false, time: '02:00' } } }),
    dmAdd: async () => ({ ok: false, error: 'The download manager is a Premium feature.' }),
    dmAct: async () => ({ ok: false }), dmCfg: async () => ({ ok: false }),
    onDm: noop, onDmClip: noop, onDmDone: noop, onDmCap: noop, onMedia: noop,
    subs: async () => ({ tracks: [] }), subFile: async () => null, scan: async () => [],
    gStatus: async () => ({ connected: false }), gSignin: async () => ({ error: 'Cloud sync is not available in the Android companion build.' }),
    gPull: async () => null, gPush: async () => false, gOut: async () => true,
    fsList: async () => [], fsDrives: async () => [], fsKnown: async () => [], brPart: async () => null,
    shot: async () => null, mkCandles: async () => null, mkText: async () => null, mkJson: async () => null,
    mkSub: async () => false, mkUnsub: async () => true, onMkTick: noop,
    onOpen: noop
  };
})();
