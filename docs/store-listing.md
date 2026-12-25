# Chrome Web Store listing

Copy these into the Developer Dashboard. The name and summary come from `manifest.json`.

## Store listing tab

- **Category:** Accessibility
- **Language:** English

**Description**

> A calm, readable dark theme for TOPdesk, with an optional new look.
>
> - Eight themes, from a soft charcoal to OLED black and high contrast
> - Switches instantly, or follows your system's light and dark setting
> - Covers grids, cards, menus, rich-text editors and HTML e-mail
> - Keeps SLA warnings, status colours, avatars and photos recognisable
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

> Restyle TOPdesk pages: an accessible dark theme and an optional cleaner look.

**Permission justifications**

| Permission | Justification |
|------------|---------------|
| `storage` | Saves the on/off switch, chosen theme, follow-system setting and new-look switch. |
| `activeTab` | Reads the current tab's address when the popup is opened, to show and change whether the theme is enabled for that site. |
| `scripting` | Registers the theme's own bundled scripts and styles for TOPdesk domains that the user enables. |
| Host `https://*.topdesk.net/*` | TOPdesk's hosted service. The theme restyles these pages. |
| Optional hosts `https://*/*`, `http://*/*` | Many organisations run TOPdesk on their own domain, so the address cannot be listed in advance. These are never requested on install. Access is requested for the current hostname only, when the user clicks "Enable on this domain", and the code ignores blanket "all sites" grants. Restyling happens locally in the browser; no page content is stored or sent. |

- **Remote code:** No, the extension does not use remote code.
- **Data usage:** tick no data types, and tick all three certifications.
- **Privacy policy URL:** <https://github.com/Joeyschrama/topdesk-dark-mode/blob/main/PRIVACY.md>

## Test instructions tab

> The extension only changes pages of TOPdesk, a service-management product that needs an account.
> Without one, you can check the popup, which works on any tab. To try the theme on another page,
> open it, click the extension icon and choose "Enable on this domain". "Remove this domain" restores
> the page straight away. The "New look" switch in the popup is made for TOPdesk; elsewhere it only changes heading fonts.

## Images

- **Screenshots** (at least one, 1280x800): use made-up data only.
- **Small promo tile** (440x280): optional, but listings without one are ranked lower.
