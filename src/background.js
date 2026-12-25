/*
 * Registers the content scripts on custom (on-premise or vanity) TOPdesk domains the user
 * has granted access to. *.topdesk.net is already covered by the manifest.
 */
'use strict';

const SCRIPT_ID = 'tdm-custom';
const CONTENT = chrome.runtime.getManifest().content_scripts[0];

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
    js: CONTENT.js,
    css: CONTENT.css,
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
        await chrome.scripting.insertCSS({ target, files: CONTENT.css });
        await chrome.scripting.executeScript({ target, files: CONTENT.js });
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

// The keyboard shortcut is the popup's "Enable dark mode" switch.
chrome.commands?.onCommand.addListener(async (command) => { // no commands on Firefox for Android
  if (command !== 'toggle-dark-mode') return;
  const { enabled } = await chrome.storage.sync.get({ enabled: true });
  await chrome.storage.sync.set({ enabled: !enabled });
});

if (typeof module === 'object') module.exports = { isBroad, isCustom }; // for the tests
