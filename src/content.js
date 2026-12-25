/*
 * Theme state and DOM watching. Runs in every frame at document_start.
 *
 * The theme is switched with a single attribute, html[data-tdm="<preset>"], which all
 * stylesheets and translated colours depend on.
 */
'use strict';

(() => {
  // The background worker may inject again into tabs that already run this script.
  // Flag the document, not the window: a frame's window can outlive its first document.
  if (document.tdmStarted || !(document.documentElement instanceof HTMLElement)) return;
  document.tdmStarted = true;

  const DEFAULTS = { enabled: true, theme: 'slate', followSystem: false };
  const CACHE_KEY = 'tdm-theme';
  const OBSERVE = { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'bgcolor', 'color', 'fill'] };

  // Styles that must live inside shadow roots, where extension stylesheets do not reach.
  // Keep the editor rules in step with styles/editors.css.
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

  let root = document.documentElement;
  let rewritten = false; // the document was replaced with document.write()
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const shadows = new Map(); // adopted shadow root -> our <style> inside it
  const trees = new Set(); // added nodes: everything inside needs a look
  const changed = new Set(); // attribute changes: only the element itself does
  const pending = new Map(); // custom elements still waiting for their shadow root
  let settings = null;
  let allowed = true; // false after the current custom domain has been removed
  let started = false;
  let theme = null;
  let flushScheduled = false;
  let sweepTimer = 0;

  // Puts everything the stylesheets key on onto <html>.
  function mark() {
    if (window !== window.top) root.dataset.tdmFrame = ''; // see base.css
    if (location.pathname.includes('/tas/public/ssp')) root.dataset.tdmSsp = ''; // see ssp.css
    if (theme) root.dataset.tdm = theme;
    else delete root.dataset.tdm;
  }

  function paint(next) {
    theme = next;
    // While the theme is off nothing observes the document, so a rewrite is caught here.
    if (document.documentElement && document.documentElement !== root) adoptRewrite();
    mark();
    for (const style of shadows.values()) style.disabled = !next;
    if (next) start();
    else stop();
  }

  function apply() {
    if (!settings) return;
    const on = allowed && settings.enabled;
    paint(on && (!settings.followSystem || darkQuery.matches) ? settings.theme : null);
    // The preference, not the outcome, is remembered per origin, so the next page load can
    // resolve "follow system" itself before settings arrive.
    try {
      if (!allowed) localStorage.removeItem(CACHE_KEY);
      else localStorage.setItem(CACHE_KEY, on ? settings.theme + (settings.followSystem ? '|sys' : '') : 'off');
    } catch { /* storage blocked in sandboxed frames */ }
  }

  function recolorSheets(scope) {
    for (const sheet of scope.styleSheets || []) TDM.sheet(sheet);
    try {
      for (const sheet of scope.adoptedStyleSheets || []) TDM.sheet(sheet);
    } catch { /* not readable from content scripts in every browser */ }
  }

  function handle(el) {
    TDM.element(el);
    const tag = el.localName;
    if (tag === 'img' || (tag === 'input' && el.type === 'image')) TDM.icon(el);
    else if (el.shadowRoot) adopt(el.shadowRoot);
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
    else if (el.localName === 'img' || el.type === 'image') TDM.icon(el);
  }

  function watch(scope) {
    observer.observe(scope, OBSERVE);
    scope.addEventListener('load', onLoad, true); // load events do not leave shadow roots
  }

  function adopt(shadow) {
    if (shadows.has(shadow)) return;
    watch(shadow);
    const style = document.createElement('style');
    style.textContent = SHADOW_CSS;
    shadow.append(style);
    style.disabled = !theme;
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
    if (theme) {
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
    // Anything that changed inside components while the theme was off.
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
    const [cached, system] = (localStorage.getItem(CACHE_KEY) || DEFAULTS.theme).split('|');
    if (cached !== 'off' && !(system && !darkQuery.matches)) paint(cached);
  } catch {
    paint(DEFAULTS.theme);
  }

  chrome.storage.sync.get(DEFAULTS).then((stored) => {
    settings = stored;
    apply();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !settings) return;
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue ?? DEFAULTS[key];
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

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'tdm-active') allowed = message.active;
    else if (message?.type === 'tdm-revoked' && message.origins.some(revoked)) allowed = false;
    else return;
    apply();
  });

  darkQuery.addEventListener('change', apply);
})();
