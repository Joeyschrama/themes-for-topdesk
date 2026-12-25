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

(async () => {
  // Printing uses TOPdesk's own colours, and the theme returns afterwards
  const { root, listeners } = contentPage();
  await settle();
  assert.strictEqual(root.dataset.tdm, 'slate');
  listeners.beforeprint();
  assert.strictEqual(root.dataset.tdm, undefined);
  listeners.afterprint();
  assert.strictEqual(root.dataset.tdm, 'slate');

  console.log('Feature checks passed.');
})();
