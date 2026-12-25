// Self-check of the runtime features, no dependencies: node tests/features.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const settle = () => new Promise((resolve) => setImmediate(resolve));

// content.js in a minimal page: just enough DOM for it to start
function contentPage({ sites = {}, system = false, cached = {}, before = '', sync = {} } = {}) {
  const listeners = {};
  let message;
  let changed;
  class HTMLElement {
    dataset = {};
    style = { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
    querySelectorAll() { return []; }
  }
  const root = new HTMLElement();
  const window = { addEventListener: (type, listener) => { listeners[type] = listener; } };
  window.origin = 'https://a.topdesk.net';
  const context = {
    window, HTMLElement, URL, Node: { ELEMENT_NODE: 1 }, location: { pathname: '/', hostname: 'a.topdesk.net' },
    document: { documentElement: root, addEventListener() {}, styleSheets: [] },
    MutationObserver: class { observe() {} disconnect() {} },
    matchMedia: (query) => ({ matches: query.includes('light') ? system : false, addEventListener() {} }),
    localStorage: { getItem: (key) => cached[key] ?? null, setItem: (key, value) => { cached[key] = value; }, removeItem: (key) => { delete cached[key]; } },
    requestAnimationFrame() {}, setTimeout: () => 1, clearTimeout() {},
    chrome: {
      storage: {
        sync: { get: async (defaults) => ({ ...defaults, ...sync }) },
        local: { get: async () => ({ siteThemes: sites }) },
        onChanged: { addListener: (listener) => { changed = listener; } }
      },
      runtime: { onMessage: { addListener: (listener) => { message = listener; } } }
    }
  };
  window.top = window;
  vm.createContext(context);
  vm.runInContext(before, context);
  vm.runInContext(source('src/schedule.js'), context);
  vm.runInContext(source('src/content.js'), context);
  return {
    run: (file) => vm.runInContext(source(file), context),
    root, listeners, cached,
    ask: (type) => { let reply; message({ type }, {}, (value) => { reply = value; }); return reply; },
    change: (next) => changed({ siteThemes: { newValue: next } }, 'local')
  };
}

// background.js with fake browser APIs; returns its shortcut handler and the stored settings.
// page.systemDark is what the active tab answers; undefined is a tab without the extension.
function background(initial = {}) {
  const stored = { enabled: true, followSystem: false, schedule: false, ...initial };
  const local = {};
  const page = { systemDark: false };
  let command;
  const event = { addListener() {} };
  const area = (values) => ({
    get: async (defaults) => ({ ...defaults, ...values }),
    set: async (next) => { Object.assign(values, next); }
  });
  const chrome = {
    runtime: { getManifest: () => JSON.parse(source('manifest.json')), onInstalled: event, onStartup: event },
    permissions: { onAdded: event, onRemoved: event },
    tabs: { sendMessage: async () => { if (page.systemDark === undefined) throw new Error('no script'); return page.systemDark; } },
    commands: { onCommand: { addListener: (listener) => { command = listener; } } },
    storage: { sync: area(stored), local: area(local), onChanged: event }
  };
  const context = vm.createContext({ chrome, console });
  vm.runInContext(source('src/schedule.js'), context);
  vm.runInContext(source('src/background.js'), context);
  return { press: (name = 'toggle-dark-mode') => command(name, { id: 1 }), stored, local, page };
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
  let retitled = () => {};
  const document = { documentElement: new HTMLElement(), readyState: 'complete', createElement: element, title: 'Incidents' };
  const context = {
    window, HTMLElement, location: { hostname }, document,
    MutationObserver: class { constructor(callback) { retitled = callback; } observe() {} disconnect() { retitled = () => {}; } },
    chrome: { storage: {
      local: { get: async () => ({ marks }) },
      onChanged: { addListener: (listener) => { changed = listener; } }
    } }
  };
  vm.runInNewContext(source('src/marker.js'), context);
  return {
    added, document, marker: () => context.tdmMarker,
    rename: (title) => { document.title = title; retitled(); },
    change: (next) => changed({ marks: { newValue: next } }, 'local')
  };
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
  const plain = background();
  const [name] = Object.keys(JSON.parse(source('manifest.json')).commands);
  await plain.press(name);
  assert.strictEqual(plain.stored.enabled, false);
  await plain.press(name);
  assert.strictEqual(plain.stored.enabled, true);
  await plain.press('something-else');
  assert.strictEqual(plain.stored.enabled, true);

  // Following a light system, the page is light: the shortcut still darkens it, and the next
  // press brings following back
  for (const enabled of [true, false]) {
    const follow = background({ enabled, followSystem: true });
    await follow.press();
    assert.deepStrictEqual([follow.stored.enabled, follow.stored.followSystem], [true, false]);
    await follow.press();
    assert.deepStrictEqual([follow.stored.enabled, follow.stored.followSystem], [true, true]);
  }
  // ...also when the system turned dark in between: the press must still leave the page light
  const dusk = background({ followSystem: true });
  await dusk.press();
  dusk.page.systemDark = true;
  await dusk.press();
  assert.deepStrictEqual([dusk.stored.enabled, dusk.stored.followSystem], [false, true]);
  // Without an answer from the tab it only flips the switch
  const elsewhere = background({ followSystem: true });
  elsewhere.page.systemDark = undefined;
  await elsewhere.press();
  assert.deepStrictEqual([elsewhere.stored.enabled, elsewhere.stored.followSystem], [false, true]);

  // A site's own theme wins on that host only, and dropping it returns to the common one
  const own = contentPage({ sites: { 'a.topdesk.net': { theme: 'plum', lightTheme: '' } } });
  await settle();
  assert.strictEqual(own.root.dataset.tdm, 'plum');
  assert.strictEqual(own.cached['tdm-theme'], 'plum');
  own.change({});
  assert.strictEqual(own.root.dataset.tdm, 'slate');
  const other = contentPage({ sites: { 'b.topdesk.net': { theme: 'plum' } } });
  await settle();
  assert.strictEqual(other.root.dataset.tdm, 'slate');
  assert.strictEqual(other.ask('tdm-system'), false);

  // With dark mode off, an unvisited site is never painted dark, whichever script runs first
  const early = contentPage({ before: source('src/start-off.js') });
  assert.strictEqual(early.root.dataset.tdm, undefined);
  const late = contentPage();
  assert.strictEqual(late.root.dataset.tdm, 'slate');
  late.run('src/start-off.js');
  assert.strictEqual(late.root.dataset.tdm, undefined);
  // A light system says so only while following it; a remembered preference outranks both
  assert.strictEqual(contentPage({ before: source('src/start-follow.js'), system: true }).root.dataset.tdm, undefined);
  assert.strictEqual(contentPage({ before: source('src/start-off.js'), cached: { 'tdm-theme': 'nord' } }).root.dataset.tdm, 'nord');

  // The marker is opt-in per host name, follows changes and never doubles up
  const page = markerPage({ 'a.topdesk.net': 'test' }, 'a.topdesk.net');
  await settle();
  assert.strictEqual(page.added.length, 1);
  assert.strictEqual(page.added[0].dataset.tdmMarker, 'test');
  assert.strictEqual(page.added[0].firstChild.textContent, 'Test');
  page.change({ 'a.topdesk.net': 'live' });
  assert.strictEqual(page.added.length, 1);
  assert.strictEqual(page.added[0].firstChild.textContent, 'Live');
  assert.strictEqual(page.document.title, '[Live] Incidents');
  page.rename('Assets'); // the page renames its tab: the word comes back, once
  assert.strictEqual(page.document.title, '[Live] Assets');
  page.change({});
  assert.strictEqual(page.added[0].removed, true);
  assert.strictEqual(page.document.title, 'Assets');
  // Taking access to a site away removes its marker, and giving it back restores it
  const revoked = markerPage({ 'a.topdesk.net': 'live' }, 'a.topdesk.net');
  await settle();
  revoked.marker().allow(false);
  assert.strictEqual(revoked.added[0].removed, true);
  revoked.marker().allow(true);
  assert.strictEqual(revoked.added.length, 2);
  const unmarked = markerPage({ 'a.topdesk.net': 'test' }, 'b.topdesk.net');
  await settle();
  assert.strictEqual(unmarked.added.length, 0);

  // Scheduled hours that do, or do not, include the present moment
  const clock = (hours) => new Date(Date.now() + hours * 3600000).toTimeString().slice(0, 5);
  const byDay = { schedule: true, darkFrom: clock(2), darkUntil: clock(4) };
  const atNight = { schedule: true, darkFrom: clock(-2), darkUntil: clock(2) };

  const day = contentPage({ sync: { ...byDay, lightTheme: 'light-sage', accent: 200 } });
  await settle();
  assert.strictEqual(day.root.dataset.tdm, 'light-sage');
  assert.strictEqual(day.root.style['--tdm-hue'], 200);
  assert.strictEqual(day.root.dataset.tdmAccent, '');
  assert.strictEqual(day.cached['tdm-theme'], `slate|${byDay.darkFrom}-${byDay.darkUntil}`);
  const nightPage = contentPage({ sync: atNight });
  await settle();
  assert.strictEqual(nightPage.root.dataset.tdm, 'slate');
  assert.strictEqual(nightPage.root.dataset.tdmAccent, undefined);
  // With no theme (TOPdesk's own colours) there is nothing to accent
  const bare = contentPage({ sync: { ...byDay, accent: 200 } });
  await settle();
  assert.deepStrictEqual([bare.root.dataset.tdm, bare.root.dataset.tdmAccent], [undefined, undefined]);

  // By day the shortcut pauses the schedule to darken, and the next press resumes it
  const scheduled = background(byDay);
  await scheduled.press();
  assert.deepStrictEqual([scheduled.stored.enabled, scheduled.stored.schedule, scheduled.local.paused], [true, false, 'schedule']);
  await scheduled.press();
  assert.deepStrictEqual([scheduled.stored.enabled, scheduled.stored.schedule, scheduled.local.paused], [true, true, '']);
  // At night it is dark already, so the press just switches dark mode off
  const late2 = background(atNight);
  await late2.press();
  assert.deepStrictEqual([late2.stored.enabled, late2.stored.schedule], [false, true]);

  console.log('Feature checks passed.');
})();

// A backup brings back what was saved, and only sensible values
{
  const { create, parse, DEFAULTS } = require('../src/options/backup.js');
  const settings = { ...DEFAULTS, theme: 'nord', lightTheme: 'light-sage', schedule: true, darkFrom: '18:30', accent: 200 };
  const marks = { 'acme.topdesk.net': 'live' };
  const siteThemes = { 'acme.topdesk.net': { theme: 'plum', lightTheme: '' } };
  assert.deepStrictEqual(parse(JSON.stringify(create(settings, marks, siteThemes))), { settings, marks, siteThemes });

  const odd = create(
    { enabled: 'yes', theme: 'light-sage', darkFrom: '25:00', accent: 400, followSystem: true, schedule: true, other: 1 },
    { 'a.nl': 'nope', 'bad host': 'test', 'b.nl': 'test' },
    { 'a.nl': { theme: 'gone', lightTheme: '' }, 'b.nl': null }
  );
  assert.deepStrictEqual(parse(JSON.stringify(odd)), {
    settings: { followSystem: false, schedule: true },
    marks: { 'b.nl': 'test' },
    siteThemes: {}
  });
  for (const text of ['', 'null', '{}', '{"app":"other","version":1,"settings":{}}']) assert.throws(() => parse(text), text);
}

// The schedule, also across midnight
{
  const { night } = require('../src/schedule.js'), at = (h, m) => new Date(2026, 0, 1, h, m);
  assert.strictEqual(night('19:00', '07:00', at(18, 59)), false);
  assert.strictEqual(night('19:00', '07:00', at(19, 0)), true);
  assert.strictEqual(night('19:00', '07:00', at(2, 0)), true);
  assert.strictEqual(night('19:00', '07:00', at(7, 0)), false);
  assert.strictEqual(night('09:00', '17:00', at(12, 0)), true);
  assert.strictEqual(night('09:00', '17:00', at(20, 0)), false);
}

// Both languages have the same messages, and every message the code asks for exists
{
  const [en, nl] = ['en', 'nl'].map((lang) => JSON.parse(source(`_locales/${lang}/messages.json`)));
  assert.deepStrictEqual(Object.keys(nl).sort(), Object.keys(en).sort());
  const html = ['popup/popup', 'options/options', 'welcome/welcome'].map((name) => source(`src/${name}.html`)).join('');
  const code = ['popup/popup', 'options/options', 'welcome/welcome'].map((name) => source(`src/${name}.js`)).join('');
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
