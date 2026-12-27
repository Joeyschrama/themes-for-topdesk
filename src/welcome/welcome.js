/*
 * Shown once, after installing (background.js): pick a theme and learn where things are.
 */
'use strict';

const t = (key, ...values) => chrome.i18n.getMessage(key, values);
const $ = (id) => document.getElementById(id);
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const DEFAULTS = {
  enabled: true, theme: 'slate', lightTheme: '', followSystem: false, redesign: false,
  schedule: false, darkFrom: '19:00', darkUntil: '07:00', accent: -1
};
const isLight = (id) => id === '' || id.startsWith('light-');
let settings = { ...DEFAULTS };

const onScreen = () => {
  const dark = settings.enabled && (settings.schedule
    ? TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil)
    : !settings.followSystem || systemDark.matches);
  return dark ? settings.theme : settings.lightTheme;
};

function wear(element, id) {
  if (id) {
    element.dataset.tdm = id;
    element.dataset.tdmSwatch = '';
  } else {
    delete element.dataset.tdm;
    delete element.dataset.tdmSwatch;
  }
  element.toggleAttribute('data-tdm-accent', Boolean(id) && settings.accent >= 0);
  element.style.setProperty('--tdm-hue', settings.accent);
}

function render() {
  const current = onScreen();
  $('redesign').checked = settings.redesign;
  wear(document.body, current);
  document.documentElement.classList.toggle('dark', !isLight(current));
  for (const button of document.querySelectorAll('.swatches button')) {
    wear(button, button.value);
    button.setAttribute('aria-pressed', String(button.value === current));
  }
}

// A pick has to show at once, so it also ends whatever would keep it off the screen.
function pick(id) {
  const changes = isLight(id)
    ? { lightTheme: id, enabled: false }
    : { theme: id, enabled: true, followSystem: false, schedule: false };
  Object.assign(settings, changes);
  render();
  chrome.storage.local.remove('paused');
  chrome.storage.sync.set(changes);
}

for (const id of ['', ...TDM_THEMES.map((theme) => theme.id)]) {
  const button = Object.assign(document.createElement('button'), {
    type: 'button',
    value: id,
    textContent: t(`theme_${(id || 'original').replaceAll('-', '_')}`)
  });
  button.addEventListener('click', () => pick(id));
  $(isLight(id) ? 'light' : 'dark').append(button);
}

document.documentElement.lang = t('lang'); // screen readers pick their voice by this
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
$('redesign').addEventListener('change', (event) => {
  settings.redesign = event.target.checked;
  chrome.storage.sync.set({ redesign: settings.redesign });
});
// Same tab: the settings page shows a way back when it is opened from here.
$('settings').addEventListener('click', () => location.assign('../options/options.html?from=welcome'));

// No shortcut to show when the browser left it unassigned.
(async () => {
  const commands = (await chrome.commands?.getAll()) || [];
  const shortcut = commands.find(({ name }) => name === 'toggle-dark-mode')?.shortcut;
  if (!shortcut) return;
  $('shortcutHelp').textContent = t('welcomeShortcutHelp', shortcut);
  $('shortcutRow').hidden = false;
})();

const load = async () => {
  settings = await chrome.storage.sync.get(DEFAULTS);
  render();
};
systemDark.addEventListener('change', render);
// The browser's back button can bring this page back as it was left: read the settings again.
addEventListener('pageshow', (event) => event.persisted && load());
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === 'sync') load();
});
load();
