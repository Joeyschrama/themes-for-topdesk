<p align="center">
  <img src="icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Dark Mode for TOPdesk</h1>

<p align="center">
  A calm, readable dark theme for <a href="https://www.topdesk.com/">TOPdesk</a>, with eight presets.<br>
  Plain JavaScript and CSS. No dependencies, no build step, no data collection.
</p>

<p align="center">
  <a href="https://github.com/Joeyschrama/topdesk-dark-mode/actions/workflows/ci.yml"><img src="https://github.com/Joeyschrama/topdesk-dark-mode/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/manifest-v3-4c9aff" alt="Manifest V3">
  <img src="https://img.shields.io/badge/build%20step-none-3fb950" alt="No build step">
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#themes">Themes</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#troubleshooting">Troubleshooting</a> ·
  <a href="#contributing">Contributing</a>
</p>

![A TOPdesk incident card in the Slate Dark theme](docs/images/incident-card.png)

> This is an unofficial community project. It is not affiliated with or endorsed by TOPdesk.
> All names, calls and messages in the screenshots are made up.

## Features

- **Eight themes,** from a soft charcoal to OLED black and high contrast.
- **Instant switching** across all open tabs and frames, without reloading.
- **Follows your system,** if you like: dark only when your operating system is dark.
- **Goes deep:** nested frames, shadow DOM, classic grids and cards, rich-text editors and incoming
  HTML e-mail.
- **Keeps meaning intact:** SLA warnings, status colours, avatars, photos and charts are not inverted.
- **Readable:** the theme colours are tested against WCAG AA contrast.
- **Applied early,** as a page starts loading, to avoid a white flash.
- **Your own domain:** works on on-premise and vanity TOPdesk addresses, enabled one domain at a time.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <a href="docs/images/incident-list.png"><img src="docs/images/incident-list.png" alt="Incident list in Nordic Frost"></a>
      <br><sub>Incident list, Nordic Frost</sub>
    </td>
    <td width="50%" align="center">
      <a href="docs/images/incident-card-espresso.png"><img src="docs/images/incident-card-espresso.png" alt="Incident card in Warm Espresso"></a>
      <br><sub>Incident card, Warm Espresso</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="docs/images/homepage.png"><img src="docs/images/homepage.png" alt="Homepage in Slate Dark"></a>
      <br><sub>Homepage, Slate Dark</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/popup.png" width="240" alt="The popup with the on/off switch, the eight themes and the current site">
      <br><sub>The popup</sub>
    </td>
  </tr>
</table>

## Themes

![The eight themes side by side](docs/images/themes.png)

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

## Installation

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 122 or newer | Tested |
| Edge, Brave | 122 or newer | Expected to work, not tested yet |
| Firefox | 140 or newer | Supported in the code, not tested yet |

Download the latest zip from [Releases](https://github.com/Joeyschrama/topdesk-dark-mode/releases)
and unzip it, or clone the repository:

```sh
git clone https://github.com/Joeyschrama/topdesk-dark-mode.git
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
apply immediately and are saved with your browser's sync storage.

### Your own TOPdesk domain

`https://*.topdesk.net` works out of the box. For any other TOPdesk address:

1. Open your TOPdesk site.
2. Click the extension icon.
3. Click **Enable on this domain** and accept the browser's permission prompt.

**Remove this domain** turns the theme off and revokes the permission. Only add sites that run TOPdesk.

## Permissions

| Permission | Why it is needed |
|------------|------------------|
| `storage` | Saves the on/off switch, the chosen theme and the follow-system setting |
| `activeTab` | Lets the popup read the current tab's address, to show and change that site's state |
| `scripting` | Applies the theme on the domains you enable yourself |
| `https://*.topdesk.net/*` | TOPdesk's hosted service, where the theme works by default |
| Optional `http` and `https` access | Never granted at install; requested for one domain when you enable it |

## Privacy

The extension makes no network requests of its own and collects nothing. It stores your settings in
browser sync storage, and remembers your theme preference in the site's local storage so pages do not
flash white while loading. Full policy: [PRIVACY.md](PRIVACY.md).

## Troubleshooting

**TOPdesk stays light.** Reload the tab. On your own domain, check that you clicked **Enable on this
domain**. In Firefox, click **Allow access** in the popup, or check **Permissions** under
`about:addons`.

**Pages stay light although dark mode is on.** **Follow system theme** is on and your operating
system uses a light theme.

**An editor stays light after enabling a domain.** It was already open: save your work and reload the
tab.

**A light box or unreadable text somewhere.** Please
[open an issue](https://github.com/Joeyschrama/topdesk-dark-mode/issues). Leave out real data: no
company names, ticket text or screenshots of production systems.

## Known limitations

- Styles for the Self-Service Portal are included but have not been tested on a live portal yet.
- Charts drawn on a `<canvas>` keep their original colours.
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
| Translation | `src/recolor.js` | Rewrites colours in TOPdesk's stylesheets and inline styles |
| Runtime | `src/content.js` | Theme state, shadow DOM, page changes |
| Custom domains | `src/background.js` | Registers the theme on domains you enable |
| Popup | `src/popup/` | The controls behind the toolbar icon |

## Contributing

Issues and pull requests are welcome. There is no build step: edit, reload the extension, refresh
TOPdesk. Run the checks with Node.js:

```sh
node tests/recolor.test.js
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains where to fix an unstyled element and how to add a theme.

To publish a release, set `version` in `manifest.json`, then push a matching tag such as `v1.0.0`.

## License

[MIT](LICENSE)
