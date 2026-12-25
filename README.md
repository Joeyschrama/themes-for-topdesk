# Dark Mode for TOPdesk

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Manifest V3](https://img.shields.io/badge/manifest-v3-4c9aff)
![Browsers](https://img.shields.io/badge/browsers-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Firefox-161b22)
![No build step](https://img.shields.io/badge/build%20step-none-3fb950)

A clean, accessible dark theme for [TOPdesk](https://www.topdesk.com/), covering the Operator
Section, with styles for the Self-Service Portal that have not been tested on a live portal yet.
Plain JavaScript and CSS, no dependencies, no data collection.

> This is an unofficial community project. It is not affiliated with or endorsed by TOPdesk.

## Features

- **Eight presets:** Slate Dark (default), Dimmed Charcoal, Midnight (OLED), Nordic Frost, Warm
  Espresso, Deep Forest, Royal Plum and High Contrast.
- **Instant switching** across all open tabs and frames, no reload.
- **Follow system theme:** dark only when your operating system is dark.
- **Deep coverage:** nested frames, open shadow DOM, classic grids and cards, rich-text editors and
  incoming HTML e-mail.
- **Semantics preserved:** SLA warnings, status colours, avatars, photos and charts are not inverted.
- **Readable:** theme palettes are tested against WCAG AA contrast.
- **Custom domains:** works on on-premise and vanity TOPdesk domains, opt-in per domain.

## Installation

Download the latest zip from the repository's **Releases** page and unzip it, or clone the repository.

### Chrome, Edge and Brave (version 122 or newer)

1. Open `chrome://extensions` (`edge://extensions`, `brave://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Reload any open TOPdesk tabs.

When loading the source folder, the browser may show a harmless warning about `background.scripts`
(that key is for Firefox). The release zip does not contain it.

### Firefox (140 or newer)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.
3. Reload any open TOPdesk tabs.

Temporary add-ons are removed when Firefox closes. A permanent install needs a signed package from
[addons.mozilla.org](https://addons.mozilla.org/developers/). If TOPdesk stays light, allow access
for the site with **Allow access** in the popup, or under `about:addons` > this extension >
**Permissions**.

## Usage

Click the toolbar icon to turn dark mode on or off, pick a preset, or follow the system theme.
Settings are saved with your browser's sync storage.

## Custom and on-premise domains

`https://*.topdesk.net` works out of the box. For any other TOPdesk address:

1. Open your TOPdesk site.
2. Click the extension icon.
3. Click **Enable on this domain** and accept the browser's permission prompt.

The theme is applied to open tabs on that domain right away; if an editor that was already open
stays light, reload that tab. **Remove this domain** turns the theme off and revokes the permission. Only add sites that run TOPdesk.

## How it works

| Layer | File | What it does |
|-------|------|--------------|
| Design tokens | `src/styles/tokens.css` | Presets and overrides for TOPdesk's `--ds-*` variables |
| Defaults | `src/styles/base.css` | Page background, form controls, scrollbars, focus |
| Screens | `src/styles/operator.css`, `ssp.css`, `editors.css` | Semantic and classic selectors |
| Translation | `src/recolor.js` | Rewrites colours in TOPdesk's own stylesheets and inline styles |
| Runtime | `src/content.js` | Theme state, shadow DOM, DOM changes |

TOPdesk generates most class names, and they change between releases. So instead of targeting them,
`recolor.js` translates colour *values* (white becomes the surface colour, dark text becomes light
text, and so on) and keeps the original as a CSS fallback. Turning the theme off restores the page.

## Known limitations

- Styles for the Self-Service Portal have not been tested on a live portal yet.
- Charts drawn on a `<canvas>` keep their original colours.
- Third-party widgets from other domains are not themed.

Found a light box or unreadable text? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

The extension makes no network requests of its own and collects nothing. It stores your settings in
browser sync storage and remembers the active preset in the site's local storage to avoid a white
flash while pages load. Full policy: [PRIVACY.md](PRIVACY.md).

## Contributing

Issues and pull requests are welcome. There is no build step: edit, reload the extension, refresh
TOPdesk. Run the checks with:

```sh
node tests/recolor.test.js
```

To publish a release, set `version` in `manifest.json`, then push a matching tag such as `v1.0.0`.

## License

[MIT](LICENSE)
