/*
 * Registers the content scripts on custom (on-premise or vanity) TOPdesk domains the user
 * has granted access to. *.topdesk.net is already covered by the manifest.
 */
'use strict';

// Chrome runs this file as a service worker; Firefox lists schedule.js in the manifest instead.
if (typeof importScripts === 'function') importScripts('schedule.js');

const SCRIPT_ID = 'tdm-custom';
const CONTENT = chrome.runtime.getManifest().content_scripts[0];
// Firefox returns these paths as full moz-extension:// URLs, which registerContentScripts rejects.
const relative = (files) => files.map((file) => file.replace(/^[a-z-]+:\/\/[^/]+\//, ''));
const CSS = relative(CONTENT.css);
const JS = relative(CONTENT.js);

// "All sites" grants are ignored everywhere: the theme is opt-in per domain.
const isBroad = (origin) => origin === '<all_urls>' || origin.includes('://*/');
// The manifest already covers https://*.topdesk.net.
const isCustom = (origin) => !isBroad(origin) && !/^https:\/\/([^/]*\.)?topdesk\.net\//.test(origin);

async function register() {
  const { origins = [] } = await chrome.permissions.getAll();
  const matches = origins.filter(isCustom);
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  if (!matches.length) {
    if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
    return;
  }
  const script = {
    id: SCRIPT_ID,
    matches,
    js: JS,
    css: CSS,
    runAt: CONTENT.run_at,
    allFrames: true,
    matchOriginAsFallback: true,
    persistAcrossSessions: true
  };
  // Updating in place leaves no moment in which an enabled domain has no script.
  if (existing.length) await chrome.scripting.updateContentScripts([script]);
  else await chrome.scripting.registerContentScripts([script]);
}

// Install, startup and permission events can overlap; run registrations one at a time.
let chain = Promise.resolve();
const sync = () => (chain = chain.then(register).catch((error) => console.error(error)));

// While dark mode is off (or waits for a dark system), one extra script is registered that tells
// content.js so before the first paint of a site it has no memory of: see start-off.js.
const START_ID = 'tdm-start';

async function registerStart() {
  const { enabled, followSystem } = await chrome.storage.sync.get({ enabled: true, followSystem: false });
  const file = !enabled ? 'start-off' : followSystem ? 'start-follow' : null;
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [START_ID] });
  if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: [START_ID] });
  if (!file) return;
  const { origins = [] } = await chrome.permissions.getAll();
  const matches = origins.filter((origin) => !isBroad(origin));
  if (!matches.length) return;
  await chrome.scripting.registerContentScripts([{
    id: START_ID,
    matches,
    js: [`src/${file}.js`],
    runAt: 'document_start',
    allFrames: true,
    matchOriginAsFallback: true,
    persistAcrossSessions: true
  }]);
}
const syncStart = () => (chain = chain.then(registerStart).catch((error) => console.error(error)));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && (changes.enabled || changes.followSystem)) syncStart();
});
for (const event of [chrome.permissions.onAdded, chrome.permissions.onRemoved, chrome.runtime.onInstalled, chrome.runtime.onStartup]) {
  event.addListener(syncStart);
}

// Theme tabs that are already open without reloading them (a reload could lose unsaved input).
async function inject(origins) {
  for (const tab of await chrome.tabs.query({ url: origins })) {
    try {
      // Only frames that do not run the script yet, so enabling again stacks no stylesheets.
      const frames = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => !document.tdmStarted
      });
      const frameIds = frames.filter((frame) => frame.result).map((frame) => frame.frameId);
      if (frameIds.length) {
        const target = { tabId: tab.id, frameIds };
        await chrome.scripting.insertCSS({ target, files: CSS });
        await chrome.scripting.executeScript({ target, files: JS });
      }
      await chrome.tabs.sendMessage(tab.id, { type: 'tdm-active', active: true });
    } catch (error) {
      console.warn(error); // e.g. a tab showing a browser error page
    }
  }
}

chrome.permissions.onAdded.addListener(async ({ origins = [] }) => {
  await sync();
  // Includes topdesk.net: Firefox users can revoke it and grant it again.
  const added = origins.filter((origin) => !isBroad(origin));
  if (added.length) await inject(added);
});
chrome.permissions.onRemoved.addListener(async ({ origins = [] }) => {
  await sync();
  // Every open tab is told; each frame checks whether its own origin was revoked.
  for (const tab of await chrome.tabs.query({})) {
    chrome.tabs.sendMessage(tab.id, { type: 'tdm-revoked', origins }).catch(() => {}); // no script there
  }
});
chrome.runtime.onInstalled.addListener(sync);
// First install only: TOPdesk tabs that are already open get the theme without a reload, and a
// welcome page says where things are. Updates stay quiet.
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== 'install') return;
  await inject(['https://*.topdesk.net/*']);
  await chrome.tabs.create({ url: chrome.runtime.getURL('src/welcome/welcome.html') });
});
chrome.runtime.onStartup.addListener(sync);

// The keyboard shortcut switches between dark and not dark, going by what is on screen. When a
// rule keeps the page light (a light system while following it, or daytime on the schedule),
// going dark has to pause that rule; the next press resumes it, so the choice is not lost.
// "paused" remembers which one, on this device.
async function toggle(tab) {
  const settings = await chrome.storage.sync.get({
    enabled: true, followSystem: false, schedule: false, darkFrom: '19:00', darkUntil: '07:00'
  });
  const { paused } = await chrome.storage.local.get({ paused: '' });
  // Only the top frame sees the system's own scheme. Unknown on tabs without the extension.
  const systemDark = tab && (await chrome.tabs.sendMessage(tab.id, { type: 'tdm-system' }, { frameId: 0 }).catch(() => undefined));
  // Would this rule make it dark right now?
  const allows = (rule) => (rule === 'schedule' ? TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil) : systemDark !== false);
  const rule = settings.schedule ? 'schedule' : settings.followSystem ? 'followSystem' : '';
  const dark = settings.enabled && (!rule || allows(rule));

  let next;
  let pausing = '';
  if (!dark) {
    next = { enabled: true };
    if (rule && !allows(rule)) {
      next[rule] = false;
      pausing = rule;
    }
  } else if (paused) next = { [paused]: true, enabled: !allows(paused) };
  else next = { enabled: false };
  await chrome.storage.local.set({ paused: pausing });
  await chrome.storage.sync.set(next);
}

chrome.commands?.onCommand.addListener((command, tab) => { // no commands on Firefox for Android
  if (command === 'toggle-dark-mode') return toggle(tab);
});

if (typeof module === 'object') module.exports = { isBroad, isCustom, relative }; // for the tests
