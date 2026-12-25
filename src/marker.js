/*
 * The site marker: a coloured edge and label on sites marked as Test, Acceptance or Live in the
 * popup, so work meant for a test environment does not end up in the live one. Independent of the
 * themes. Marks are per host name and stay on this device (storage.local).
 */
'use strict';

(() => {
  // One marker per tab; the flag also covers a second injection by the background worker.
  if (window !== window.top || document.tdmMarker || !(document.documentElement instanceof HTMLElement)) return;
  document.tdmMarker = true;

  const LABELS = { test: 'Test', acceptance: 'Acceptance', live: 'Live' };
  let marker = null;
  let marks = {};
  let allowed = true;

  function show(next = marks) {
    marks = next;
    const kind = allowed && marks[location.hostname];
    if (!LABELS[kind]) {
      marker?.remove();
      marker = null;
      return;
    }
    if (!marker) {
      marker = document.createElement('div');
      marker.append(document.createElement('span'));
      document.documentElement.append(marker);
    }
    marker.dataset.tdmMarker = kind; // styles/marker.css
    // The popup's own words, in the browser's language
    marker.firstChild.textContent = chrome.i18n?.getMessage(`mark${LABELS[kind]}`) || LABELS[kind];
  }

  // content.js, which hears when access to this site is taken away or given back
  globalThis.tdmMarker = {
    allow(next) {
      if (next === allowed) return;
      allowed = next;
      show();
    }
  };

  const load = () => chrome.storage.local.get({ marks: {} }).then((stored) => show(stored.marks));
  // Added after parsing: an element before <head> could upset the page's own scripts.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load, { once: true });
  else load();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.marks && document.readyState !== 'loading') show(changes.marks.newValue || {});
  });
})();
