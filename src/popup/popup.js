'use strict';

const DEFAULTS = { enabled: true, theme: 'slate', lightTheme: '', followSystem: false, redesign: false };
const BUILT_IN = 'https://*.topdesk.net/*';
const isLight = ({ id }) => id.startsWith('light-');
const DARK = TDM_THEMES.filter((theme) => !isLight(theme));
const LIGHT = [{ id: '', name: 'TOPdesk', description: 'Original colours' }, ...TDM_THEMES.filter(isLight)];
const $ = (id) => document.getElementById(id);
const systemDark = matchMedia('(prefers-color-scheme: dark)');

function themeCard(group, { id, name, description }) {
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: group, value: id });
  const swatch = document.createElement('span');
  swatch.className = 'swatch';
  swatch.setAttribute('aria-hidden', 'true');
  if (id) {
    swatch.dataset.tdm = id; // tokens.css fills in this preset's colours
    swatch.dataset.tdmSwatch = '';
  }
  const text = document.createElement('span');
  text.append(name, Object.assign(document.createElement('small'), { textContent: description }));
  const card = document.createElement('label');
  card.append(radio, swatch, text);
  return card;
}

async function initSettings() {
  const settings = await chrome.storage.sync.get(DEFAULTS);
  if (!DARK.some(({ id }) => id === settings.theme)) settings.theme = DEFAULTS.theme;
  if (!LIGHT.some(({ id }) => id === settings.lightTheme)) settings.lightTheme = DEFAULTS.lightTheme;
  $('themes').append(...DARK.map((theme) => themeCard('theme', theme)));
  $('lightThemes').append(...LIGHT.map((theme) => themeCard('lightTheme', theme)));
  const showsDark = () => settings.enabled && (!settings.followSystem || systemDark.matches);

  const update = () => {
    $('themes').hidden = !$('darkGroup').checked;
    $('lightThemes').hidden = $('darkGroup').checked;
    $('followSystem').disabled = $('themes').disabled = !settings.enabled;
    $('lightThemes').disabled = settings.enabled && !settings.followSystem; // it would never show
    $('lightHint').hidden = $('lightThemes').hidden || !$('lightThemes').disabled;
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
  for (const radio of document.querySelectorAll('fieldset input')) {
    radio.checked = radio.value === settings[radio.name];
    radio.addEventListener('change', () => save(radio.name, radio.value));
  }
  // Show the themes that apply now, also after flipping a switch.
  const showGroup = () => {
    $(showsDark() ? 'darkGroup' : 'lightGroup').checked = true;
    update();
  };
  for (const id of ['enabled', 'followSystem']) $(id).addEventListener('change', showGroup);
  for (const id of ['darkGroup', 'lightGroup']) $(id).addEventListener('change', update);
  systemDark.addEventListener('change', showGroup);
  showGroup();
}

// The browser may leave the shortcut unassigned, or the user may have changed it.
async function initShortcut() {
  const commands = (await chrome.commands?.getAll()) || [];
  const shortcut = commands.find(({ name }) => name === 'toggle-dark-mode')?.shortcut;
  if (shortcut) $('shortcut').textContent = `Shortcut: ${shortcut}`;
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

  // The marker is per host name and stays on this device (see marker.js).
  const { marks } = await chrome.storage.local.get({ marks: {} });
  const saveMark = async (kind) => {
    if (kind) marks[url.hostname] = kind;
    else delete marks[url.hostname];
    await chrome.storage.local.set({ marks });
  };
  $('mark').value = marks[url.hostname] || '';
  $('mark').addEventListener('change', (event) => saveMark(event.target.value));

  const render = () => {
    $('markRow').hidden = !granted; // the marker needs the content script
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
      else {
        granted = !(await chrome.permissions.remove(own));
        if (!granted) {
          $('mark').value = '';
          await saveMark('');
        }
      }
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
initShortcut();
initDomain();
