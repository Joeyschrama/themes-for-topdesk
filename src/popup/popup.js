'use strict';

const DEFAULTS = { enabled: true, theme: 'slate', followSystem: false, redesign: false };
const BUILT_IN = 'https://*.topdesk.net/*';
const $ = (id) => document.getElementById(id);
const systemDark = matchMedia('(prefers-color-scheme: dark)');

function themeCard({ id, name, description }) {
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id });
  const swatch = document.createElement('span');
  swatch.className = 'swatch';
  swatch.setAttribute('aria-hidden', 'true');
  swatch.dataset.tdm = id; // tokens.css fills in this preset's colours
  swatch.dataset.tdmSwatch = '';
  const text = document.createElement('span');
  text.append(name, Object.assign(document.createElement('small'), { textContent: description }));
  const card = document.createElement('label');
  card.append(radio, swatch, text);
  return card;
}

async function initSettings() {
  const settings = await chrome.storage.sync.get(DEFAULTS);
  if (!TDM_THEMES.some(({ id }) => id === settings.theme)) settings.theme = DEFAULTS.theme;
  $('themes').append(...TDM_THEMES.map(themeCard));

  const update = () => {
    $('followSystem').disabled = $('themes').disabled = !settings.enabled;
    $('hint').hidden = !(settings.enabled && settings.followSystem && !systemDark.matches);
  };
  const save = (key, value) => {
    settings[key] = value;
    update();
    chrome.storage.sync.set({ [key]: value });
  };
  for (const id of ['enabled', 'followSystem', 'redesign']) {
    $(id).checked = settings[id];
    $(id).addEventListener('change', (event) => save(id, event.target.checked));
  }
  for (const radio of document.querySelectorAll('input[name="theme"]')) {
    radio.checked = radio.value === settings.theme;
    radio.addEventListener('change', () => save('theme', radio.value));
  }
  systemDark.addEventListener('change', update);
  update();
}

async function initDomain() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let url;
  try {
    url = new URL(tab.url);
  } catch { /* no URL access, e.g. a browser page */ }

  const button = $('domainButton');
  if (!url || !/^https?:$/.test(url.protocol)) {
    $('status').textContent = 'Open your TOPdesk site to manage it here.';
    return;
  }
  $('host').textContent = url.hostname;

  // Firefox lets users turn off access even to the built-in domain.
  const builtIn = url.protocol === 'https:' && /(^|\.)topdesk\.net$/.test(url.hostname);
  const own = { origins: [`${url.protocol}//${url.hostname}/*`] };
  let granted = await chrome.permissions.contains(own);

  const render = () => {
    button.hidden = builtIn && granted;
    button.textContent = builtIn ? 'Allow access' : granted ? 'Remove this domain' : 'Enable on this domain';
    button.className = granted ? 'secondary' : '';
    if (builtIn) {
      $('status').textContent = granted ? 'Active by default.' : 'Access to TOPdesk sites is turned off.';
    } else {
      $('status').textContent = granted
        ? 'Enabled on this custom domain.'
        : 'Not enabled. Only add sites that run TOPdesk.';
    }
  };

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      // request() must be the first await, or the browser no longer sees a user gesture.
      // The background worker injects the theme on grant and turns it off on removal.
      if (!granted) granted = await chrome.permissions.request(builtIn ? { origins: [BUILT_IN] } : own);
      else granted = !(await chrome.permissions.remove(own));
      render();
    } catch (error) {
      $('status').textContent = `Could not change access: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  });
  render();
}

initSettings();
initDomain();
