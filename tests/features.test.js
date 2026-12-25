// Self-check of the runtime features, no dependencies: node tests/features.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const settle = () => new Promise((resolve) => setImmediate(resolve));

// content.js in a minimal page: just enough DOM for it to start
function contentPage() {
  const listeners = {};
  class HTMLElement {
    dataset = {};
    querySelectorAll() { return []; }
  }
  const root = new HTMLElement();
  const window = { addEventListener: (type, listener) => { listeners[type] = listener; } };
  const context = {
    window, HTMLElement, Node: { ELEMENT_NODE: 1 }, location: { pathname: '/' },
    document: { documentElement: root, addEventListener() {}, styleSheets: [] },
    MutationObserver: class { observe() {} disconnect() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    requestAnimationFrame() {}, setTimeout, clearTimeout,
    chrome: {
      storage: { sync: { get: async (defaults) => defaults }, onChanged: { addListener() {} } },
      runtime: { onMessage: { addListener() {} } }
    }
  };
  window.top = window;
  vm.runInNewContext(source('src/content.js'), context);
  return { root, listeners };
}

// background.js with fake browser APIs; returns its shortcut handler and the stored settings
function background() {
  const stored = {};
  let command;
  const event = { addListener() {} };
  const chrome = {
    runtime: { getManifest: () => JSON.parse(source('manifest.json')), onInstalled: event, onStartup: event },
    permissions: { onAdded: event, onRemoved: event },
    commands: { onCommand: { addListener: (listener) => { command = listener; } } },
    storage: { sync: {
      get: async (defaults) => ({ ...defaults, ...stored }),
      set: async (values) => { Object.assign(stored, values); }
    } }
  };
  vm.runInNewContext(source('src/background.js'), { chrome, console });
  return { command, stored };
}

// marker.js in a parsed top-level page
function markerPage(marks, hostname) {
  const added = [];
  let changed;
  const element = () => ({
    dataset: {},
    append(child) { this.firstChild = child; },
    remove() { this.removed = true; }
  });
  class HTMLElement { append(child) { added.push(child); } }
  const window = {};
  window.top = window;
  vm.runInNewContext(source('src/marker.js'), {
    window, HTMLElement, location: { hostname },
    document: { documentElement: new HTMLElement(), readyState: 'complete', createElement: element },
    chrome: { storage: {
      local: { get: async () => ({ marks }) },
      onChanged: { addListener: (listener) => { changed = listener; } }
    } }
  });
  return { added, change: (next) => changed({ marks: { newValue: next } }, 'local') };
}

(async () => {
  // Printing uses TOPdesk's own colours, and the theme returns afterwards
  const { root, listeners } = contentPage();
  await settle();
  assert.strictEqual(root.dataset.tdm, 'slate');
  listeners.beforeprint();
  assert.strictEqual(root.dataset.tdm, undefined);
  listeners.afterprint();
  assert.strictEqual(root.dataset.tdm, 'slate');

  // The keyboard shortcut declared in the manifest flips the switch, and nothing else does
  const { command, stored } = background();
  const [name] = Object.keys(JSON.parse(source('manifest.json')).commands);
  await command(name);
  assert.strictEqual(stored.enabled, false);
  await command(name);
  assert.strictEqual(stored.enabled, true);
  await command('something-else');
  assert.strictEqual(stored.enabled, true);

  // The marker is opt-in per host name, follows changes and never doubles up
  const page = markerPage({ 'a.topdesk.net': 'test' }, 'a.topdesk.net');
  await settle();
  assert.strictEqual(page.added.length, 1);
  assert.strictEqual(page.added[0].dataset.tdmMarker, 'test');
  assert.strictEqual(page.added[0].firstChild.textContent, 'Test');
  page.change({ 'a.topdesk.net': 'live' });
  assert.strictEqual(page.added.length, 1);
  assert.strictEqual(page.added[0].firstChild.textContent, 'Live');
  page.change({});
  assert.strictEqual(page.added[0].removed, true);
  const unmarked = markerPage({ 'a.topdesk.net': 'test' }, 'b.topdesk.net');
  await settle();
  assert.strictEqual(unmarked.added.length, 0);

  console.log('Feature checks passed.');
})();

// Both languages have the same messages, and every message the code asks for exists
{
  const [en, nl] = ['en', 'nl'].map((lang) => JSON.parse(source(`_locales/${lang}/messages.json`)));
  assert.deepStrictEqual(Object.keys(nl).sort(), Object.keys(en).sort());
  const html = source('src/popup/popup.html');
  const code = source('src/popup/popup.js');
  const used = [
    ...[...html.matchAll(/data-i18n(?:-label|-title)?="(\w+)"/g)].map((m) => m[1]),
    ...[...code.matchAll(/\bt\('(\w+)'/g)].map((m) => m[1]),
    ...[...source('manifest.json').matchAll(/__MSG_(\w+)__/g)].map((m) => m[1]),
    ...['', ...require('../src/themes.js').map(({ id }) => id)].flatMap((id) => {
      const key = (id || 'original').replaceAll('-', '_');
      return [`theme_${key}`, `about_${key}`];
    })
  ];
  for (const key of used) assert.ok(en[key], `missing message ${key}`);
}
