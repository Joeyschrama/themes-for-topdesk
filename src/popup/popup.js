'use strict';

const DEFAULTS = {
  enabled: true, theme: 'slate', lightTheme: '', followSystem: false, redesign: false,
  schedule: false, darkFrom: '19:00', darkUntil: '07:00', accent: -1
};
const BUILT_IN = 'https://*.topdesk.net/*';
// English and Dutch live in _locales/; the browser picks by its own language, English otherwise.
const t = (key, ...values) => chrome.i18n.getMessage(key, values);
const themeKey = (id) => (id || 'original').replaceAll('-', '_');
const isLight = ({ id }) => id.startsWith('light-');
const DARK = TDM_THEMES.filter((theme) => !isLight(theme));
const LIGHT = [{ id: '' }, ...TDM_THEMES.filter(isLight)];
const $ = (id) => document.getElementById(id);
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const span = (className) => Object.assign(document.createElement('span'), { className });

function themeCard(group, { id }) {
  const name = t(`theme_${themeKey(id)}`);
  const description = t(`about_${themeKey(id)}`);
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: group, value: id });
  radio.setAttribute('aria-label', name);
  const preview = span('preview');
  preview.setAttribute('aria-hidden', 'true');
  preview.classList.add('tile'); // wears the accent colour too
  preview.append(...['menu', 'card', 'title', 'line', 'button'].map((part) => Object.assign(document.createElement('i'), { className: part })));
  if (id) {
    preview.dataset.tdm = id; // tokens.css fills in this preset's colours
    preview.dataset.tdmSwatch = '';
  } else preview.dataset.original = '';
  // Read by screen readers after the name; sighted users see it in the line under the tiles.
  const about = Object.assign(span('visually-hidden'), { id: `about-${id || 'original'}`, textContent: description });
  radio.setAttribute('aria-describedby', about.id);
  const card = document.createElement('label');
  card.title = description;
  const caption = Object.assign(span('name'), { textContent: name });
  // The radio already carries the name and description; hearing them again adds nothing.
  caption.setAttribute('aria-hidden', 'true');
  about.setAttribute('aria-hidden', 'true');
  card.append(radio, preview, caption, about);
  return card;
}

// Dresses the popup in a preset ('' = TOPdesk's own colours). Remembered, so the next
// opening does not flash in other colours while the settings load.
function wear(id, accent) {
  // The chosen accent colour, on the popup and on the theme tiles (styles/accent.css)
  for (const el of [document.body, ...document.querySelectorAll('.tile[data-tdm]')]) el.toggleAttribute('data-tdm-accent', accent >= 0);
  document.body.style.setProperty('--tdm-hue', accent);
  if (id) {
    document.body.dataset.tdm = id;
    document.body.dataset.tdmSwatch = '';
  } else {
    delete document.body.dataset.tdm;
    delete document.body.dataset.tdmSwatch;
  }
  document.documentElement.classList.toggle('dark', Boolean(id) && !id.startsWith('light-'));
  localStorage.setItem('tdm-popup', id);
  localStorage.setItem('tdm-popup-accent', accent);
}

// The address of the tab the popup was opened on, if it is a web page.
const siteUrl = chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
  try {
    const url = new URL(tab.url);
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null; // no URL access, e.g. a browser page
  }
});

async function initSettings() {
  const settings = await chrome.storage.sync.get(DEFAULTS);
  if (!DARK.some(({ id }) => id === settings.theme)) settings.theme = DEFAULTS.theme;
  if (!LIGHT.some(({ id }) => id === settings.lightTheme)) settings.lightTheme = DEFAULTS.lightTheme;
  // A site may have its own theme: kept per host name and on this device, like the markers.
  const host = (await siteUrl)?.hostname;
  const { siteThemes } = await chrome.storage.local.get({ siteThemes: {} });
  let own = siteThemes[host];
  const current = (key) => own?.[key] ?? settings[key];
  const saveSites = () => chrome.storage.local.set({ siteThemes });
  $('themes').append(...DARK.map((theme) => themeCard('theme', theme)));
  $('lightThemes').append(...LIGHT.map((theme) => themeCard('lightTheme', theme)));
  const night = () => TDM_SCHEDULE.night(settings.darkFrom, settings.darkUntil);
  const showsDark = () => settings.enabled && (settings.schedule ? night() : !settings.followSystem || systemDark.matches);

  // Why the themes in view are not the ones on screen, and the one switch that changes that.
  const notice = () => {
    if ($('darkGroup').checked) {
      if (showsDark()) return null;
      if (!settings.enabled) return [t('noticeOff'), t('turnOn'), 'enabled', true];
      if (settings.schedule) return [t('noticeSchedule', settings.darkFrom), t('alwaysDark'), 'schedule', false];
      return [t('noticeSystemLight'), t('alwaysDark'), 'followSystem', false];
    }
    if (!showsDark()) return null;
    if (settings.schedule) return [t('noticeUsedByDay'), t('turnDarkOff'), 'enabled', false];
    return settings.followSystem
      ? [t('noticeUsedWhenLight'), t('turnDarkOff'), 'enabled', false]
      : [t('noticeUsedWhenOff'), t('turnDarkOff'), 'enabled', false];
  };

  const update = () => {
    const dark = showsDark();
    const theme = (dark ? DARK : LIGHT).find(({ id }) => id === current(dark ? 'theme' : 'lightTheme'));
    wear(theme.id, settings.accent);
    const name = t(`theme_${themeKey(theme.id)}`);
    if (!settings.enabled) $('showing').textContent = theme.id ? t('showingOffTheme', name) : t('showingOff');
    else if (!dark && settings.schedule) $('showing').textContent = theme.id ? t('showingDay', name) : t('showingDayPlain');
    else if (!dark) $('showing').textContent = theme.id ? t('showingSystem', name) : t('showingSystemPlain');
    else $('showing').textContent = t('showingOn', name);

    $('themes').hidden = !$('darkGroup').checked;
    $('lightThemes').hidden = $('darkGroup').checked;
    $('followSystem').disabled = !settings.enabled;

    const picked = $('darkGroup').checked
      ? DARK.find(({ id }) => id === current('theme'))
      : LIGHT.find(({ id }) => id === current('lightTheme'));
    $('about').textContent = t('themeAbout', t(`theme_${themeKey(picked.id)}`), t(`about_${themeKey(picked.id)}`));

    const [text, label] = notice() || [];
    $('notice').hidden = !text;
    $('noticeText').textContent = text || '';
    $('noticeButton').textContent = label || '';
  };
  const save = (key, value) => {
    if (own && key in own) {
      own[key] = value;
      update();
      saveSites();
      return;
    }
    settings[key] = value;
    update();
    chrome.storage.sync.set({ [key]: value });
  };
  const checkThemes = () => {
    for (const radio of document.querySelectorAll('fieldset input')) radio.checked = radio.value === current(radio.name);
  };
  // Show the themes that apply now, also after flipping a switch.
  const showGroup = () => {
    $(showsDark() ? 'darkGroup' : 'lightGroup').checked = true;
    update();
  };

  for (const id of ['enabled', 'followSystem', 'redesign']) {
    $(id).checked = settings[id];
    $(id).addEventListener('change', (event) => {
      save(id, event.target.checked);
      // The user's own choice outranks what the shortcut paused. Following the system and the
      // schedule are two answers to the same question, so picking one drops the other.
      if (id !== 'redesign') {
        chrome.storage.local.remove('paused');
        if (id === 'followSystem' && event.target.checked && settings.schedule) save('schedule', false);
        showGroup();
      }
    });
  }
  checkThemes();
  for (const radio of document.querySelectorAll('fieldset input')) {
    radio.addEventListener('change', () => save(radio.name, radio.value));
  }
  $('ownTheme').checked = Boolean(own);
  $('ownTheme').addEventListener('change', (event) => {
    // It starts as the theme in use, so turning it on changes nothing yet.
    if (event.target.checked) own = siteThemes[host] = { theme: current('theme'), lightTheme: current('lightTheme') };
    else {
      own = undefined;
      delete siteThemes[host];
    }
    saveSites();
    checkThemes();
    update();
  });
  $('noticeButton').addEventListener('click', () => {
    const [, , key, value] = notice();
    if ($(key)) $(key).checked = value; // the schedule has its switch on the settings page
    chrome.storage.local.remove('paused');
    save(key, value);
    // The button goes away with the notice: leave keyboard users on the chosen theme.
    update();
    document.querySelector('fieldset:not([hidden]) input:checked').focus();
  });
  for (const id of ['darkGroup', 'lightGroup']) $(id).addEventListener('change', update);
  systemDark.addEventListener('change', showGroup);
  // The keyboard shortcut can flip the switch while the popup is open.
  chrome.storage.onChanged?.addListener((changes, area) => {
    if (area !== 'sync') return;
    let other = false;
    for (const [key, { newValue }] of Object.entries(changes)) {
      const value = newValue ?? DEFAULTS[key];
      if (settings[key] === value) continue; // the popup's own saves
      settings[key] = value;
      if ($(key)?.type === 'checkbox') $(key).checked = value;
      other = true;
    }
    if (other) showGroup();
  });
  showGroup();
}

// The browser may leave the shortcut unassigned, or the user may have changed it.
async function initShortcut() {
  const commands = (await chrome.commands?.getAll()) || [];
  const shortcut = commands.find(({ name }) => name === 'toggle-dark-mode')?.shortcut;
  if (!shortcut) return;
  $('shortcut').textContent = shortcut;
  $('shortcut').hidden = false;
}

async function initDomain() {
  const url = await siteUrl;
  const button = $('domainButton');
  if (!url) {
    $('status').textContent = t('openSite');
    return;
  }
  $('host').textContent = $('host').title = url.hostname;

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
    document.querySelector('footer').dataset.state = granted ? 'on' : 'off';
    $('markRow').hidden = $('ownRow').hidden = !granted; // both need the content script
    button.hidden = builtIn && granted;
    button.textContent = t(builtIn ? 'allowAccess' : granted ? 'removeDomain' : 'enableDomain');
    button.className = granted ? 'secondary' : '';
    if (builtIn) $('status').textContent = t(granted ? 'worksHere' : 'accessOff');
    else $('status').textContent = t(granted ? 'siteOn' : 'siteOff');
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
          if ($('ownTheme').checked) $('ownTheme').click(); // forgets this site's theme
        }
      }
      render();
    } catch (error) {
      $('status').textContent = t('accessError', error.message);
    } finally {
      button.disabled = false;
    }
  });
  render();
}

// The English in popup.html is replaced by the browser's language.
function localise() {
  document.documentElement.lang = t('lang'); // screen readers pick their voice by this
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
}

localise();
wear(localStorage.getItem('tdm-popup') ?? (systemDark.matches ? DEFAULTS.theme : ''), Number(localStorage.getItem('tdm-popup-accent') ?? -1));
$('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
initSettings();
initShortcut();
initDomain();
