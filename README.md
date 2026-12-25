<p align="center">
  <img src="icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Themes for TOPdesk</h1>

<p align="center">
  Dark mode, light themes and more for <a href="https://www.topdesk.com/">TOPdesk</a>: eight dark presets, seven light ones and an optional new look (beta).<br>
  Plain JavaScript and CSS. No dependencies, no build step, no data collection.
</p>

<p align="center">
  <a href="https://github.com/Joeyschrama/themes-for-topdesk/actions/workflows/ci.yml"><img src="https://github.com/Joeyschrama/themes-for-topdesk/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/manifest-v3-4c9aff" alt="Manifest V3">
  <img src="https://img.shields.io/badge/build%20step-none-3fb950" alt="No build step">
</p>

<p align="center">
  <a href="#before-and-after">Before and after</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#themes">Themes</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#troubleshooting">Troubleshooting</a> ·
  <a href="#contributing">Contributing</a>
</p>

## Before and after

<p align="center">
  <a href="https://joeyschrama.github.io/themes-for-topdesk/"><img src="docs/images/before-after-card.png" alt="An incident card, split diagonally: standard TOPdesk on the left, the extension on the right"></a>
  <br><strong><a href="https://joeyschrama.github.io/themes-for-topdesk/">Try the interactive slider, with or without the New look</a></strong>
</p>

<p align="center">
  <a href="https://joeyschrama.github.io/themes-for-topdesk/"><img src="docs/images/before-after-list.png" alt="An incident list, split diagonally: standard TOPdesk on the left, the extension on the right"></a>
  <br><sub>Right side: Slate Dark with the New look (beta)</sub>
</p>

> This is an unofficial community project. It is not affiliated with or endorsed by TOPdesk.
> All names, calls and messages in the screenshots are made up.

## Features

- **Eight dark themes,** from a soft charcoal to OLED black and high contrast.
- **Seven light themes,** from warm paper to black-on-white high contrast, or TOPdesk's own colours.
- **Instant switching** across all open tabs and frames, without reloading, also with **Alt+Shift+D**.
- **Follows your system,** if you like: dark only when your operating system is dark.
- **Goes deep:** nested frames, shadow DOM, classic grids and cards, rich-text editors and incoming
  HTML e-mail.
- **Keeps meaning intact:** SLA warnings, status colours, avatars and photos are not inverted.
- **Dark charts:** TOPdesk's report charts and dashboard sparklines are pictures; their white, grey and black parts are
  flipped and their colours stay exactly as they are.
- **Your own accent colour:** pick a hue for links, buttons and selections; every hue stays readable
  in every theme.
- **Day and night:** switch between your light and dark theme by the clock.
- **Settings backup:** export your settings to a file and import them again.
- **A theme per site:** give a TOPdesk address its own theme, if you like.
- **Test or live at a glance:** mark a TOPdesk site as Test, Acceptance or Live and it gets a coloured
  label, also in the tab title.
- **Prints normally:** tickets print in TOPdesk's own colours, also while dark mode is on.
- **Readable:** every theme is tested against WCAG AA contrast, including hover, selected and focus states.
- **Applied early,** as a page starts loading, to avoid a white flash.
- **Your own domain:** works on on-premise and vanity TOPdesk addresses, enabled one domain at a time.
- **New look (beta, off by default, since 1.1.0):** a calmer design for incidents, assets, the TOPdesk Menu,
  drop-down lists and filter windows, with or without dark mode.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <a href="docs/images/new-look-card.png"><img src="docs/images/new-look-card.png" alt="Incident card with the New look, light"></a>
      <br><sub>New look without dark mode: incident card</sub>
    </td>
    <td width="50%" align="center">
      <a href="docs/images/new-look-list.png"><img src="docs/images/new-look-list.png" alt="Incident list with the New look, light"></a>
      <br><sub>New look without dark mode: incident list</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="docs/images/incident-card.png"><img src="docs/images/incident-card.png" alt="Incident card with the New look in Slate Dark"></a>
      <br><sub>New look with Slate Dark</sub>
    </td>
    <td width="50%" align="center">
      <a href="docs/images/incident-list.png"><img src="docs/images/incident-list.png" alt="Incident list with the New look in Nordic Frost"></a>
      <br><sub>New look with Nordic Frost</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="docs/images/incident-card-espresso.png"><img src="docs/images/incident-card-espresso.png" alt="Incident card with the New look in Warm Espresso"></a>
      <br><sub>New look with Warm Espresso</sub>
    </td>
    <td width="50%" align="center">
      <a href="docs/images/homepage.png"><img src="docs/images/homepage.png" alt="Homepage in Slate Dark"></a>
      <br><sub>Homepage, Slate Dark</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/popup.png" width="240" alt="The popup with the on/off switch, the theme previews, the settings and the current site">
      <br><sub>The popup, in English or Dutch to match your browser</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/images/settings.png" width="420" alt="The settings page: accent colour, day and night schedule and backup">
      <br><sub>Settings page</sub>
    </td>
  </tr>
</table>

## Themes

![The eight dark themes side by side](docs/images/themes.png)

| Theme | Character |
|-------|-----------|
| Slate Dark | The default: deep blue-grey with a clear blue accent |
| Dimmed Charcoal | Neutral grey with softer contrast |
| Midnight | True black, for OLED screens |
| Nordic Frost | Cool blue-grey with a frosty accent |
| Warm Espresso | Warm browns with an amber accent |
| Deep Forest | Pine greens with a mint accent |
| Royal Plum | Muted purples with a lavender accent |
| High Contrast | Maximum legibility |

### Light themes

![The seven light themes side by side](docs/images/themes-light.png)

| Theme | Character |
|-------|-----------|
| Warm Paper | Cream surfaces with an amber accent |
| Soft Grey | Dimmed white, for less glare |
| Nordic Mist | Cool blue-grey |
| Garden Sage | Soft green |
| Dusty Rose | Pink with a berry accent |
| Lavender | Pale violet |
| High Contrast | Black on white |

A light theme shows while dark mode is off, or while **Follow system theme** is on and your system is
light. It tints the pages and the TOPdesk menu and keeps status colours and text in editors as they
are. Choose **TOPdesk** to keep the original colours.

## Installation

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 122 or newer | Tested |
| Edge | 122 or newer | Checked on a test page, not yet on a live TOPdesk |
| Brave | 122 or newer | Expected to work, not tested yet |
| Firefox | 140 or newer | Checked on a test page, not yet on a live TOPdesk |

Download the latest zip from [Releases](https://github.com/Joeyschrama/themes-for-topdesk/releases)
and unzip it, or clone the repository:

```sh
git clone https://github.com/Joeyschrama/themes-for-topdesk.git
```

### Chrome, Edge and Brave

1. Open `chrome://extensions` (`edge://extensions`, `brave://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Reload any open TOPdesk tabs.

When loading the source folder, the browser may show a harmless warning about `background.scripts`
(that key is for Firefox). The release zip for Chromium does not contain it.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.
3. Reload any open TOPdesk tabs.

Temporary add-ons are removed when Firefox closes. A permanent install needs a signed package from
[addons.mozilla.org](https://addons.mozilla.org/developers/).

## Usage

Click the toolbar icon to turn dark mode on or off, pick a theme, or follow the system theme. Changes
apply immediately and are saved with your browser's sync storage. Pick the dark and the light theme
under **Dark themes** and **Light themes**. After installing, a welcome page lets you pick a first theme.

Press **Alt+Shift+D** to turn dark mode on or off without opening the popup. If **Follow system
theme** keeps the page light, the shortcut pauses following and goes dark; press again to resume. To change the keys, open
`chrome://extensions/shortcuts` (`edge://extensions/shortcuts`), or in Firefox the gear menu on
`about:addons` > **Manage Extension Shortcuts**.

The button with the two sliders at the top of the popup opens the settings page, with your own
accent colour, a dark schedule and the settings backup. A schedule replaces **Follow system theme**:
turning one on turns the other off. The shortcut also pauses a schedule to go dark by day.

Turn on **Own theme for this site** at the bottom of the popup to give one TOPdesk address its own
dark and light theme, for example to make a test environment look different. The other sites keep
your usual theme.

Under **This site**, **Mark as** puts a coloured label at the top of that TOPdesk address: amber for
**Test**, purple for **Acceptance**, red for **Live**. The same word leads the tab's title, so you can
tell tabs apart before opening them. It works with dark mode on or off, and is not printed.

Turn on **New look** for a calmer design of the home page, the incident list and card, the asset overview
and asset card, the TOPdesk Menu, the module pages, drop-down menus, option lists, classic dialogs such
as the list filter, and newer pages built on TOPdesk's design system. It is independent of dark mode: an overdue call gets a
red stripe and a red target date instead of a fully red line, and actions that are hidden from the
caller are tinted amber. Layout and workflows stay the same. It is in beta and may need updates when
TOPdesk changes its pages.

### Your own TOPdesk domain

`https://*.topdesk.net` works out of the box. For any other TOPdesk address:

1. Open your TOPdesk site.
2. Click the extension icon.
3. Click **Enable on this domain** and accept the browser's permission prompt.

**Remove this domain** turns the theme off and revokes the permission. Only add sites that run TOPdesk.

## Permissions

| Permission | Why it is needed |
|------------|------------------|
| `storage` | Saves the on/off switch, the dark and light themes, the follow-system setting, the new-look switch, the accent colour, the schedule and the site markers |
| `activeTab` | Lets the popup read the current tab's address, to show and change that site's state |
| `scripting` | Applies the theme on the domains you enable yourself |
| `https://*.topdesk.net/*` | TOPdesk's hosted service, where the theme works by default |
| Optional `http` and `https` access | Never granted at install; requested for one domain when you enable it |

## Privacy

The extension makes no network requests of its own and collects nothing. It stores your settings in
browser sync storage, and remembers your appearance preference in the site's local storage so pages do not
flash white while loading. Full policy: [PRIVACY.md](PRIVACY.md).

## Troubleshooting

**TOPdesk stays light.** Reload the tab. On your own domain, check that you clicked **Enable on this
domain**. In Firefox, click **Allow access** in the popup, or check **Permissions** under
`about:addons`.

**Pages stay light although dark mode is on.** **Follow system theme** is on and your operating
system uses a light theme.

**Pages have other colours although dark mode is off.** A light theme is selected. Choose
**TOPdesk** under **Light themes** for the original colours.

**An editor stays light after enabling a domain.** It was already open: save your work and reload the
tab.

**A light box or unreadable text somewhere.** Please
[open an issue](https://github.com/Joeyschrama/themes-for-topdesk/issues). Leave out real data: no
company names, ticket text or screenshots of production systems.

## Known limitations

- Styles for the Self-Service Portal are included but have not been tested on a live portal yet.
- Charts drawn on a `<canvas>` keep their original colours, except the Reporting Hub dashboards.
- Third-party widgets from other domains are not themed.

## How it works

TOPdesk generates most of its class names, and they change between releases. So instead of targeting
them, the extension translates colour *values*: white becomes the surface colour, dark text becomes
light text, and so on. The original colour stays as a CSS fallback, so turning the theme off restores
the page.

| Layer | File | What it does |
|-------|------|--------------|
| Design tokens | `src/styles/tokens.css` | Themes and overrides for TOPdesk's `--ds-*` variables |
| Defaults | `src/styles/base.css` | Page background, form controls, scrollbars, focus |
| Screens | `src/styles/operator.css`, `ssp.css`, `editors.css` | Semantic and classic selectors |
| New look | `src/styles/redesign.css` | The opt-in restyle; its shadow-root rules are in `src/content.js` |
| Translation | `src/recolor.js` | Rewrites colours in TOPdesk's stylesheets and inline styles |
| Runtime | `src/content.js` | Theme state, shadow DOM, page changes |
| Custom domains | `src/background.js` | Registers the theme on domains you enable |
| Popup | `src/popup/` | The controls behind the toolbar icon |

## Contributing

Issues and pull requests are welcome. There is no build step: edit, reload the extension, refresh
TOPdesk. Run the checks with Node.js:

```sh
node tests/recolor.test.js
node tests/features.test.js
node tests/contrast.test.js
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains where to fix an unstyled element and how to add a theme.

To publish a release, set `version` in `manifest.json`, then push a matching tag such as `v1.0.0`.

## License

[MIT](LICENSE)
