'use strict';

const t = (key, ...values) => chrome.i18n.getMessage(key, values);
const $ = (id) => document.getElementById(id);
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const { DEFAULTS } = TDM_BACKUP;
const HUE = 300; // where the slider starts for someone who never picked one
let settings = { ...DEFAULTS };

// Dresses the page in whatever theme is on, with the chosen accent colour.
function wear(accent = settings.accent) {
  const dark = settings.enabled && (settings.schedule
    ? TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil)
    : !settings.followSystem || systemDark.matches);
  const id = dark ? settings.theme : settings.lightTheme;
  if (id) {
    document.body.dataset.tdm = id;
    document.body.dataset.tdmSwatch = '';
  } else {
    delete document.body.dataset.tdm;
    delete document.body.dataset.tdmSwatch;
  }
  document.body.toggleAttribute('data-tdm-accent', accent >= 0);
  document.body.style.setProperty('--tdm-hue', accent >= 0 ? accent : $('hue').value);
  document.documentElement.classList.toggle('dark', Boolean(id) && !id.startsWith('light-'));
}

function render() {
  $('ownAccent').checked = settings.accent >= 0;
  $('hue').disabled = settings.accent < 0;
  if (settings.accent >= 0) $('hue').value = settings.accent;
  $('schedule').checked = settings.schedule;
  for (const key of ['darkFrom', 'darkUntil']) {
    $(key).value = settings[key];
    $(key).disabled = !settings.schedule;
  }
  $('scheduleNote').textContent = settings.schedule && !settings.enabled ? t('scheduleWaits') : '';
  wear();
}

async function load() {
  settings = await chrome.storage.sync.get(DEFAULTS);
  render();
}

function save(changes) {
  Object.assign(settings, changes);
  render();
  return chrome.storage.sync.set(changes);
}

$('ownAccent').addEventListener('change', (event) => save({ accent: event.target.checked ? Number($('hue').value) : -1 }));
// Preview while dragging, save on release: synced storage limits how often it can be written.
$('hue').addEventListener('input', (event) => wear(Number(event.target.value)));
$('hue').addEventListener('change', (event) => save({ accent: Number(event.target.value) }));

$('schedule').addEventListener('change', (event) => {
  // Following the system and the schedule are two answers to the same question.
  chrome.storage.local.remove('paused');
  save(event.target.checked ? { schedule: true, followSystem: false } : { schedule: false });
});
for (const key of ['darkFrom', 'darkUntil']) {
  $(key).addEventListener('change', (event) => {
    if (event.target.value) save({ [key]: event.target.value.slice(0, 5) });
  });
}

$('export').addEventListener('click', async () => {
  const synced = await chrome.storage.sync.get(DEFAULTS);
  const { marks, siteThemes } = await chrome.storage.local.get({ marks: {}, siteThemes: {} });
  const file = new Blob([JSON.stringify(TDM_BACKUP.create(synced, marks, siteThemes), null, 2)], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(file),
    download: 'themes-for-topdesk-settings.json'
  });
  document.body.append(link); // Firefox only follows links that are on the page
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  $('backupStatus').textContent = t('exported');
});

$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  if (!file) return;
  let backup;
  try {
    backup = TDM_BACKUP.parse(await file.text());
  } catch {
    $('backupStatus').textContent = t('importFailed');
    return;
  } finally {
    $('file').value = ''; // the same file can be picked again
  }
  await chrome.storage.local.remove('paused');
  await chrome.storage.local.set({ marks: backup.marks, siteThemes: backup.siteThemes });
  await chrome.storage.sync.set(backup.settings);
  await load();
  $('backupStatus').textContent = t('imported');
});

document.documentElement.lang = t('lang'); // screen readers pick their voice by this
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
$('hue').value = HUE;
$('back').hidden = new URLSearchParams(location.search).get('from') !== 'welcome';

$('version').textContent = t('version', chrome.runtime.getManifest().version);
(async () => {
  const commands = (await chrome.commands?.getAll()) || [];
  const shortcut = commands.find(({ name }) => name === 'toggle-dark-mode')?.shortcut;
  if (shortcut) $('shortcutNote').textContent = t('shortcutNote', shortcut);
})();

systemDark.addEventListener('change', () => wear());
// The popup and the keyboard shortcut change these too.
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === 'sync') load();
});
load();
