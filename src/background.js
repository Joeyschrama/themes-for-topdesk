/*
 * Registers the content scripts on custom (on-premise or vanity) TOPdesk domains the user
 * has granted access to. *.topdesk.net is already covered by the manifest.
 */
'use strict';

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
chrome.runtime.onStartup.addListener(sync);

// The keyboard shortcut switches between dark and not dark, going by what is on screen. With
// "Follow system theme" on and a light system, going dark has to pause following; the next press
// resumes it, so the choice is not lost. followPaused remembers that, on this device.
async function toggle(tab) {
  const { enabled, followSystem } = await chrome.storage.sync.get({ enabled: true, followSystem: false });
  const { followPaused } = await chrome.storage.local.get({ followPaused: false });
  // Only the top frame sees the system's own scheme. Unknown on tabs without the extension.
  const systemDark = tab && (await chrome.tabs.sendMessage(tab.id, { type: 'tdm-system' }, { frameId: 0 }).catch(() => undefined));
  const dark = enabled && !(followSystem && systemDark === false);

  let next;
  if (dark) next = followPaused ? { followSystem: true, enabled: systemDark === false } : { enabled: false };
  else next = followSystem && systemDark === false ? { enabled: true, followSystem: false } : { enabled: true };
  await chrome.storage.local.set({ followPaused: next.followSystem === false });
  await chrome.storage.sync.set(next);
}

chrome.commands?.onCommand.addListener((command, tab) => { // no commands on Firefox for Android
  if (command === 'toggle-dark-mode') return toggle(tab);
});

if (typeof module === 'object') module.exports = { isBroad, isCustom, relative }; // for the tests
