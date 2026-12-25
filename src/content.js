/*
 * Theme state and DOM watching. Runs in every frame at document_start.
 *
 * The theme is switched with a single attribute, html[data-tdm="<preset>"], which its
 * stylesheets and translated colours depend on. The opt-in new look (styles/redesign.css)
 * has its own, html[data-tdm-ui], and works with or without a theme.
 */
'use strict';

(() => {
  // The background worker may inject again into tabs that already run this script.
  // Flag the document, not the window: a frame's window can outlive its first document.
  if (document.tdmStarted || !(document.documentElement instanceof HTMLElement)) return;
  document.tdmStarted = true;

  // theme is the dark preset; lightTheme is used whenever the page is not dark ('' = TOPdesk's own colours)
  const DEFAULTS = {
    enabled: true, theme: 'slate', lightTheme: '', followSystem: false, redesign: false,
    schedule: false, darkFrom: '19:00', darkUntil: '07:00', accent: -1 // accent: a hue, -1 = the theme's own
  };
  const CACHE_KEY = 'tdm-theme';
  const LIGHT_KEY = 'tdm-light';
  const LOOK_KEY = 'tdm-ui';
  const ACCENT_KEY = 'tdm-accent';
  const OBSERVE = { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'bgcolor', 'color', 'fill'] };

  // Styles that must live inside shadow roots, where extension stylesheets do not reach.
  // Keep the editor rules in step with styles/editors.css. Light presets need none of these.
  const EDITORS = ':is([contenteditable], .cke_editable, .mce-content-body, .ck-editor__editable)';
  const SHADOW_CSS = `
    ${EDITORS} :is([style*="color" i], [color]) { color: inherit !important; }
    ${EDITORS} :is([style*="background" i], [bgcolor]) { background-color: transparent !important; }
    .ck.ck-editor__main > .ck-editor__editable { background-color: var(--tdm-surface-2) !important; color: var(--tdm-text) !important; }
    .ck.ck-editor__editable:not(.ck-focused) { border-color: var(--tdm-border) !important; }
    [data-tdm-icon] { background-color: transparent !important; } /* or the filter lights it up */
    [data-tdm-icon="glyph"] { filter: var(--tdm-icon-filter); }
    [data-tdm-icon="tile"] { filter: var(--tdm-tile-filter); }
  `;

  // The new look inside shadow roots. Colours come from the --ui-* tokens of redesign.css, which
  // inherit into components; no literal colours, as the dark theme translates this sheet too.
  // Each rule names its host, so only the asset screens are touched.
  const SHADOW_UI_CSS = `
    :host(overview-page) .overview-page { background-color: var(--ui-canvas) !important; font-family: var(--ui-font) !important; }
    :host(overview-page) [data-testid="save-overview-menu-item"]:not([disabled]):not([aria-disabled="true"]) { border-color: var(--ui-control) !important; background-color: var(--ui-surface) !important; color: var(--ui-ink) !important; }
    :host(overview-page) [data-testid="create-asset-menu-item"]:not([disabled]):not([aria-disabled="true"]) { border-color: var(--ui-accent) !important; background-color: var(--ui-accent) !important; color: var(--ui-on-accent) !important; }
    :host(overview-page) .asset-id-cell a { font-weight: 600; font-variant-numeric: tabular-nums; }
    :host(.overview-grid) .table__container { border-radius: 12px; outline: 1px solid var(--ui-line); outline-offset: -1px; background-color: var(--ui-surface); }
    :host(.overview-grid) th.table__header-cell { background-color: var(--ui-sunk) !important; font-weight: 600; }
    :host(.overview-filter-panel) .panel { overflow: hidden; border: 1px solid var(--ui-line); border-radius: 12px; }
    :host(relationships-widget) .button.is-primary:not([disabled]):not([aria-disabled="true"]) { border-color: var(--ui-control) !important; background-color: var(--ui-surface) !important; color: var(--ui-accent) !important; font-weight: 600; }
  `;

  let root = document.documentElement;
  let rewritten = false; // the document was replaced with document.write()
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const shadows = new Map(); // adopted shadow root -> our <style> inside it
  const trees = new Set(); // added nodes: everything inside needs a look
  const changed = new Set(); // attribute changes: only the element itself does
  const pending = new Map(); // custom elements still waiting for their shadow root
  let settings = null;
  let allowed = true; // false after the current custom domain has been removed
  let site = {}; // this host's own theme choice, if the popup gave it one
  const host = window.origin && window.origin !== 'null' ? new URL(window.origin).hostname : location.hostname;
  let started = false;
  let theme = null; // the preset on the page, dark or light
  let look = false; // the new look
  let flushScheduled = false;
  let sweepTimer = 0;
  let printing = false;
  let accent = -1;
  let clock = 0; // the schedule's next look at the time
  let night = false; // whether it was dark by the schedule when last applied

  // Paper is white: print in TOPdesk's own colours, or light text comes out almost invisible.
  // Without the attribute every translated colour falls back to the original. Declared here
  // because a rewritten document needs the same listeners again.
  function setPrinting(next) {
    printing = next;
    mark();
    for (const style of shadows.values()) style.textContent = shadowCss();
  }
  const beforePrint = () => setPrinting(true);
  const afterPrint = () => setPrinting(false);
  function watchPrinting() {
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
  }

  // Puts everything the stylesheets key on onto <html>.
  function mark() {
    if (window !== window.top) root.dataset.tdmFrame = ''; // see base.css
    if (location.pathname.includes('/tas/public/ssp')) root.dataset.tdmSsp = ''; // see ssp.css
    if (theme && !printing) root.dataset.tdm = theme;
    else delete root.dataset.tdm;
    if (look) root.dataset.tdmUi = '';
    else delete root.dataset.tdmUi;
    if (theme && !printing && accent >= 0) { // see accent.css
      root.style.setProperty('--tdm-hue', accent);
      root.dataset.tdmAccent = '';
    } else if (root.dataset.tdmAccent !== undefined) {
      root.style.removeProperty('--tdm-hue');
      delete root.dataset.tdmAccent;
    }
  }

  function paint(next) {
    const darkened = next && !theme;
    theme = next;
    // While both are off nothing observes the document, so a rewrite is caught here.
    if (document.documentElement && document.documentElement !== root) adoptRewrite();
    mark();
    for (const style of shadows.values()) style.textContent = shadowCss();
    // Components are watched for either feature. Restarting visits everything again, so turning
    // a theme on colours what the new look alone had already seen.
    if (darkened) stop();
    if (theme || look) start();
    else stop();
  }

  const shadowCss = () => (theme && !printing && !theme.startsWith('light-') ? SHADOW_CSS : '') + (look ? SHADOW_UI_CSS : '');

  function apply() {
    if (!settings) return;
    globalThis.tdmMarker?.allow(allowed); // a removed domain loses its marker too (marker.js)
    const on = allowed && settings.enabled;
    look = allowed && settings.redesign;
    accent = settings.accent;
    night = TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil);
    const dark = settings.enabled && (settings.schedule ? night : !settings.followSystem || darkQuery.matches);
    watchClock();
    const chosen = { ...settings, ...site };
    paint((allowed && (dark ? chosen.theme : chosen.lightTheme)) || null);
    // The preference, not the outcome, is remembered per origin, so the next page load can
    // resolve "follow system" itself before settings arrive.
    try {
      if (!allowed) {
        localStorage.removeItem(CACHE_KEY);
        localStorage.removeItem(LIGHT_KEY);
        localStorage.removeItem(LOOK_KEY);
        localStorage.removeItem(ACCENT_KEY);
      } else {
        // What makes it dark: '' always, 'sys' with the system, or the scheduled hours
        const rule = settings.schedule ? `|${settings.darkFrom}-${settings.darkUntil}` : settings.followSystem ? '|sys' : '';
        if (accent >= 0) localStorage.setItem(ACCENT_KEY, accent);
        else localStorage.removeItem(ACCENT_KEY);
        localStorage.setItem(CACHE_KEY, on ? chosen.theme + rule : 'off');
        if (chosen.lightTheme) localStorage.setItem(LIGHT_KEY, chosen.lightTheme);
        else localStorage.removeItem(LIGHT_KEY);
        if (look) localStorage.setItem(LOOK_KEY, '1');
        else localStorage.removeItem(LOOK_KEY);
      }
    } catch { /* storage blocked in sandboxed frames */ }
  }

  // Looks at the clock again at the start of each minute, which also copes with a computer that
  // slept or a clock that was changed. Only a change between day and night repaints.
  function watchClock() {
    clearTimeout(clock);
    if (!settings.enabled || !settings.schedule) return;
    clock = setTimeout(() => {
      if (TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil) !== night) apply();
      else watchClock();
    }, 60000 - (Date.now() % 60000));
  }

  function recolorSheets(scope) {
    if (!theme) return;
    for (const sheet of scope.styleSheets || []) TDM.sheet(sheet);
    try {
      for (const sheet of scope.adoptedStyleSheets || []) TDM.sheet(sheet);
    } catch { /* not readable from content scripts in every browser */ }
  }

  function handle(el) {
    if (theme) TDM.element(el);
    const tag = el.localName;
    if (tag === 'img' || (tag === 'input' && el.type === 'image')) {
      if (theme) {
        TDM.icon(el);
        TDM.chart(el);
      }
    } else if (tag === 'canvas') {
      if (theme) TDM.chart(el);
    } else if (el.shadowRoot) adopt(el.shadowRoot);
    else if (tag.includes('-') && !el.matches(':defined')) pending.set(el, 0);
  }

  function visit(node) {
    if (node.nodeType === Node.ELEMENT_NODE) handle(node);
    node.querySelectorAll?.('*').forEach(handle);
  }

  function onLoad(event) {
    if (!theme) return;
    const el = event.target;
    if (el.localName === 'link') recolorSheets(el.getRootNode());
    else if (el.localName === 'img' || el.type === 'image') {
      TDM.icon(el);
      if (el.localName === 'img') TDM.chart(el);
    }
  }

  function watch(scope) {
    observer.observe(scope, OBSERVE);
    scope.addEventListener('load', onLoad, true); // load events do not leave shadow roots
  }

  function adopt(shadow) {
    if (shadows.has(shadow)) return;
    watch(shadow);
    const style = document.createElement('style');
    style.textContent = shadowCss();
    shadow.append(style);
    shadows.set(shadow, style);
    visit(shadow);
    recolorSheets(shadow);
  }

  // attachShadow() causes no mutation, so late-upgraded components are polled briefly.
  function sweep() {
    sweepTimer = 0;
    for (const [el, tries] of pending) {
      if (el.shadowRoot) adopt(el.shadowRoot);
      if (el.shadowRoot || el.matches(':defined') || !el.isConnected || tries > 40) pending.delete(el);
      else pending.set(el, tries + 1);
    }
    if (pending.size) sweepTimer = setTimeout(sweep, 250);
  }

  function flush() {
    flushScheduled = false;
    if (theme || look) {
      const scopes = new Set([document]);
      for (const el of changed) {
        if (!el.isConnected) continue;
        scopes.add(el.getRootNode());
        handle(el);
      }
      for (const node of trees) {
        if (!node.isConnected) continue;
        scopes.add(node.getRootNode());
        visit(node);
      }
      scopes.forEach(recolorSheets);
      // Components that left the page are forgotten, and adopted again if they return.
      for (const [shadow, style] of shadows) {
        if (shadow.host.isConnected) continue;
        style.remove();
        shadows.delete(shadow);
      }
      if (pending.size && !sweepTimer) sweepTimer = setTimeout(sweep, 250);
    }
    changed.clear();
    trees.clear();
  }

  // Batched to once per frame.
  function queue(node, set = trees) {
    set.add(node);
    if (flushScheduled) return;
    flushScheduled = true;
    // Hidden tabs get no animation frames, and neither does a rewritten editor frame.
    if (document.hidden || rewritten) setTimeout(flush, 30);
    else requestAnimationFrame(flush);
  }

  // CKEditor 4 builds its editor frame with document.write(), which replaces <html> and
  // drops our attributes, event listeners and any pending frame. This observer survives it.
  function adoptRewrite() {
    root = document.documentElement;
    rewritten = true;
    flushScheduled = false;
    mark();
    document.addEventListener('load', onLoad, true);
    watchPrinting();
    queue(root);
  }

  const observer = new MutationObserver((mutations) => {
    if (document.documentElement && document.documentElement !== root) adoptRewrite();
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') queue(mutation.target, changed);
      else for (const node of mutation.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) queue(node);
    }
  });

  function start() {
    if (started) return;
    started = true;
    watch(document);
    queue(root);
    // Anything that changed inside components while nothing was watching.
    for (const shadow of shadows.keys()) {
      watch(shadow);
      queue(shadow);
    }
  }

  function stop() {
    if (!started) return;
    started = false;
    observer.disconnect();
    clearTimeout(sweepTimer);
    sweepTimer = 0;
    pending.clear();
    changed.clear();
    trees.clear();
  }

  document.addEventListener('DOMContentLoaded', () => queue(root), { once: true });
  window.addEventListener('load', () => queue(root), { once: true });

  try {
    look = localStorage.getItem(LOOK_KEY) === '1';
    mark();
    // Nothing remembered here yet: the default, unless start-off.js already said otherwise.
    accent = Number(localStorage.getItem(ACCENT_KEY) ?? -1);
    const [cached, rule] = (localStorage.getItem(CACHE_KEY) || (globalThis.tdmStartOff ? 'off' : DEFAULTS.theme)).split('|');
    const dark = cached !== 'off' && (!rule || (rule === 'sys' ? darkQuery.matches : TDM_SCHEDULE.night(...rule.split('-'))));
    paint(dark ? cached : localStorage.getItem(LIGHT_KEY));
  } catch {
    paint(DEFAULTS.theme);
  }

  Promise.all([chrome.storage.sync.get(DEFAULTS), chrome.storage.local.get({ siteThemes: {} })]).then(([stored, { siteThemes }]) => {
    settings = stored;
    site = siteThemes[host] || {};
    apply();
  });

  // For start-off.js when it runs after this file: take the assumed default off again.
  globalThis.tdmContent = {
    startOff() {
      try {
        if (!settings && !localStorage.getItem(CACHE_KEY)) paint(null);
      } catch { /* storage blocked: leave it to the settings */ }
    }
  };

  chrome.storage.onChanged.addListener((changes, area) => {
    if (!settings) return;
    if (area === 'sync') {
      for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue ?? DEFAULTS[key];
    } else if (area === 'local' && changes.siteThemes) site = changes.siteThemes.newValue?.[host] || {};
    else return;
    apply();
  });

  // Does a revoked permission pattern such as https://*.example.com/* include this frame?
  function revoked(pattern) {
    if (window.origin === 'null') return false;
    const { protocol, hostname } = new URL(window.origin); // about:blank frames inherit it
    const [, scheme, host] = pattern.match(/^(\*|https?):\/\/([^/]+)\//) || [];
    if (!host || (scheme !== '*' && `${scheme}:` !== protocol)) return false;
    if (!host.startsWith('*.')) return host === hostname;
    return hostname === host.slice(2) || hostname.endsWith(host.slice(1));
  }

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    // For the keyboard shortcut: the background worker cannot see the system's scheme itself.
    if (message?.type === 'tdm-system') return respond(darkQuery.matches);
    if (message?.type === 'tdm-active') allowed = message.active;
    else if (message?.type === 'tdm-revoked' && message.origins.some(revoked)) allowed = false;
    else return;
    apply();
  });

  darkQuery.addEventListener('change', apply);
  // Timers of hidden tabs are slowed down: catch up as soon as the tab is looked at.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && settings?.schedule) apply();
  });

  watchPrinting();
})();
