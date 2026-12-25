# Chrome Web Store listing

Copy these into the Developer Dashboard. The name and summary come from `manifest.json`.

## Store listing tab

- **Category:** Accessibility
- **Language:** English

**Description**

> Dark mode, light themes and more for TOPdesk: calm, readable colours, with an optional new look.
>
> - Eight dark themes, from a soft charcoal to OLED black and high contrast
> - Seven light themes, from warm paper to high contrast, or TOPdesk's own colours
> - Switches instantly, also with Alt+Shift+D, or follows your system's light and dark setting
> - Covers grids, cards, menus, rich-text editors and HTML e-mail
> - Keeps SLA warnings, status colours, avatars and photos recognisable
> - Darkens report charts and dashboard sparklines, and keeps their colours as they are
> - Your own accent colour, readable in every theme
> - A day and night schedule that switches between your light and dark theme
> - Its own theme for a TOPdesk site, if you like
> - Export your settings to a file and import them again
> - Marks a TOPdesk site as Test, Acceptance or Live, with a coloured label and in the tab title
> - Prints tickets in TOPdesk's own colours
> - Popup and settings page in English and Dutch
> - Works on *.topdesk.net, and on your own TOPdesk domain after you enable it
> - New look (beta, off by default): a cleaner design for incidents, assets, menus, drop-down
>  lists and classic dialogs, with or without the dark theme
>
> No account, no tracking, no data collection. Open source under the MIT license.
>
> Styles for the Self-Service Portal are included but have not been tested on a live portal yet.
>
> This is an unofficial community project. It is not affiliated with or endorsed by TOPdesk.

## Privacy tab

**Single purpose**

> Restyle TOPdesk pages: accessible dark and light themes and an optional cleaner look.

**Permission justifications**

| Permission | Justification |
|------------|---------------|
| `storage` | Saves the on/off switch, the chosen dark and light themes, the follow-system setting, the new-look switch, the accent colour and schedule, and per site its own theme and its Test, Acceptance or Live marker. |
| `activeTab` | Reads the current tab's address when the popup is opened, to show and change whether the theme is enabled for that site. |
| `scripting` | Registers the theme's own bundled scripts and styles for TOPdesk domains that the user enables. |
| Host `https://*.topdesk.net/*` | TOPdesk's hosted service. The theme restyles these pages. |
| Optional hosts `https://*/*`, `http://*/*` | Many organisations run TOPdesk on their own domain, so the address cannot be listed in advance. These are never requested on install. Access is requested for the current hostname only, when the user clicks "Enable on this domain", and the code ignores blanket "all sites" grants. Restyling happens locally in the browser; no page content is stored or sent. |

- **Remote code:** No, the extension does not use remote code.
- **Data usage:** tick no data types, and tick all three certifications.
- **Privacy policy URL:** <https://github.com/Joeyschrama/themes-for-topdesk/blob/main/PRIVACY.md>

## Test instructions tab

> The extension only changes pages of TOPdesk, a service-management product that needs an account.
> Without one, you can check the popup, which works on any tab. To try the theme on another page,
> open it, click the extension icon and choose "Enable on this domain". "Remove this domain" restores
> the page straight away. The "New look" switch in the popup is made for TOPdesk; elsewhere it only changes heading fonts.

## Images

Draw them with `node tools/store-images.js`; they are written to `screenshots/store/`.

- **Screenshots** (1280x800, at most five): use `01`, `03`, `04`, `05` and `06`, which show made-up data only.
- **Small promo tile** (440x280): optional, but listings without one are ranked lower.
