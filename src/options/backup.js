'use strict';

// The settings backup: what goes into the file, and what is accepted back from one. Only known
// settings with sensible values come through, so a damaged or hand-edited file cannot break
// the extension. Needs themes.js.
globalThis.TDM_BACKUP = (() => {
  const APP = 'topdesk-dark-mode';
  const DEFAULTS = {
    enabled: true, theme: 'slate', lightTheme: '', followSystem: false, redesign: false,
    schedule: false, darkFrom: '19:00', darkUntil: '07:00', accent: -1
  };
  const themes = typeof module === 'undefined' ? globalThis.TDM_THEMES : require('../themes.js');
  const isDark = (id) => themes.some((theme) => theme.id === id && !id.startsWith('light-'));
  const isLight = (id) => id === '' || themes.some((theme) => theme.id === id && id.startsWith('light-'));
  const isBoolean = (value) => typeof value === 'boolean';
  const isTime = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const VALID = {
    enabled: isBoolean,
    theme: isDark,
    lightTheme: isLight,
    followSystem: isBoolean,
    redesign: isBoolean,
    schedule: isBoolean,
    darkFrom: isTime,
    darkUntil: isTime,
    accent: (value) => Number.isInteger(value) && value >= -1 && value < 360
  };
  const isHost = (host) => /^[a-z0-9.\-[\]:]+$/i.test(host) && host !== '__proto__';

  const perSite = (entries, clean) =>
    Object.fromEntries(
      Object.entries(entries || {})
        .filter(([host]) => isHost(host))
        .map(([host, value]) => [host, clean(value)])
        .filter(([, value]) => value)
    );

  const create = (settings, marks, siteThemes) => ({ app: APP, version: 1, settings, marks, siteThemes });

  // Throws on a file that is not a backup of this extension.
  function parse(text) {
    const data = JSON.parse(text);
    if (data?.app !== APP || data.version !== 1 || typeof data.settings !== 'object' || !data.settings) {
      throw new Error('Not a settings file');
    }
    const settings = Object.fromEntries(
      Object.keys(VALID).filter((key) => VALID[key](data.settings[key])).map((key) => [key, data.settings[key]])
    );
    if (settings.schedule) settings.followSystem = false; // one rule at a time
    return {
      settings,
      marks: perSite(data.marks, (kind) => (['test', 'acceptance', 'live'].includes(kind) ? kind : null)),
      siteThemes: perSite(data.siteThemes, (own) =>
        own && isDark(own.theme) && isLight(own.lightTheme) ? { theme: own.theme, lightTheme: own.lightTheme } : null
      )
    };
  }

  return { DEFAULTS, create, parse };
})();

if (typeof module !== 'undefined') module.exports = globalThis.TDM_BACKUP;
