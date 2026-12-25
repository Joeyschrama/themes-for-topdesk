# Microsoft Edge Add-ons: submission kit

Publishing is free. Dashboard: <https://partner.microsoft.com/dashboard/microsoftedge/public/login>

## Files

| What | File |
|------|------|
| Package | `themes-for-topdesk-v<version>-chromium.zip` from the [latest GitHub release](https://github.com/Joeyschrama/themes-for-topdesk/releases/latest) |
| Extension logo, 300x300 | `screenshots/store/edge-logo-300.png` |
| Small promo tile, 440x280 | `screenshots/store/promo-tile-440x280.png` |
| Large promo tile, 1400x560 | `screenshots/store/edge-promo-1400x560.png` |
| Screenshots, 1280x800 | `screenshots/store/01` to `06` (made-up data, English) |

Draw the images with `node tools/store-images.js`.

## Test before you submit

1. Open `edge://extensions` and turn on **Developer mode**.
2. Unzip the package. Click **Load unpacked** and pick that folder.
3. Open TOPdesk and check the homepage, an incident list, an incident card and its editor. Do not
   save anything while testing.
4. In the popup, switch dark themes, turn dark mode off, pick a few under **Light themes**, choose **TOPdesk**
   there for the original colours, and try **Follow system theme**.
5. Reload a TOPdesk tab: it should not flash white.
6. Turn **New look** on and check a list, a card, the TOPdesk Menu, a drop-down list and the filter
   window, with dark mode on and off.
7. On another `https` site, click **Enable on this domain**, check that it turns dark and stays dark
   after a reload, then click **Remove this domain** and check that it turns back.
8. Back on `edge://extensions`, there should be no **Errors** button on the extension.
9. Press **Alt+Shift+D** twice: dark mode goes off and on again.
10. Under **This site**, set **Mark as** to **Test** and check the label, then set it back to **None**.
11. Open a report or the dashboard: charts are dark and their colours unchanged.
12. Open the print preview of an incident while dark mode is on: it uses TOPdesk's own colours.
   Close it without printing.
13. With the browser set to Dutch, the popup is in Dutch.
14. Open the settings page with the button at the top of the popup. Turn on **Your own accent colour**,
   move the slider and check a TOPdesk tab, then turn it off.
15. Turn on **Dark on a schedule** with times around now and check that TOPdesk follows, then turn it off.
16. Click **Export settings**, then **Import settings** with that file.
17. In the popup, turn on **Own theme for this site**, pick another theme, then turn it off again.

## Account

Register in Partner Center under **Account settings > Programs > Microsoft Edge > Get started**.
You need a personal Microsoft account (a GitHub account can create one); work and school accounts
cannot register. Choose **Individual**: the account type cannot be changed later. The publisher name
is public.

## Steps

**Create new extension**, upload the package, then work through the pages below.

### Availability

- Visibility: **Public**. Markets: all.

### Properties

- Category: **Accessibility** (or **Productivity** if that is not offered)
- Website: `https://github.com/Joeyschrama/themes-for-topdesk`
- Support contact: `https://github.com/Joeyschrama/themes-for-topdesk/issues`
- Mature content: leave unticked

### Privacy

**Single purpose**

```text
Restyle TOPdesk pages: accessible dark and light themes and an optional cleaner look.
```

**storage**

```text
Saves the on/off switch, the chosen dark and light themes, the follow-system setting, the new-look switch, the accent colour and schedule, and per site its own theme and its Test, Acceptance or Live marker.
```

**activeTab**

```text
Reads the current tab's address when the popup is opened, to show and change whether the theme is enabled for that site.
```

**scripting**

```text
Registers and injects the theme's own bundled scripts and styles on TOPdesk domains that the user enables.
```

**Host permissions**

```text
TOPdesk's hosted service runs on *.topdesk.net, and the theme restyles those pages. Many organisations run TOPdesk on their own domain, which cannot be listed in advance, so the optional http and https permissions cover those. They are never requested on install. Access is requested for the current hostname only, when the user clicks "Enable on this domain", and the code ignores blanket "all sites" grants. Restyling happens locally in the browser; no page content is stored or sent.
```

- Remote code: **No**
- Data usage: tick no data types, tick all certifications
- Privacy policy URL: `https://github.com/Joeyschrama/themes-for-topdesk/blob/main/PRIVACY.md`

### Store listing (English)

**Description**

```text
Dark mode, light themes and more for TOPdesk, the service desk and ITSM tool: calm, readable colours, with an optional new look.

- Eight dark themes, from a soft charcoal to OLED black and high contrast
- Seven light themes, from warm paper to high contrast, or TOPdesk's own colours
- Switches instantly, also with Alt+Shift+D, or follows your system's light and dark setting
- Covers grids, cards, menus, rich-text editors and HTML e-mail
- Keeps SLA warnings, status colours, avatars and photos recognisable
- Darkens report charts and dashboard sparklines, and keeps their colours as they are
- Your own accent colour, readable in every theme
- A day and night schedule that switches between your light and dark theme
- Its own theme for a TOPdesk site, if you like
- Export your settings to a file and import them again
- Marks a TOPdesk site as Test, Acceptance or Live, with a coloured label and in the tab title
- Prints tickets in TOPdesk's own colours
- Popup and settings page in English and Dutch
- Works on *.topdesk.net, and on your own TOPdesk domain after you enable it
- New look (beta, off by default): a cleaner design for incidents, assets, menus, drop-down
  lists and classic dialogs, with or without the dark theme

No account, no tracking, no data collection. Open source under the MIT license.

Styles for the Self-Service Portal are included but have not been tested on a live portal yet.

This is an unofficial community project. It is not affiliated with or endorsed by TOPdesk.
```

**Search terms** (add one at a time)

```text
TOPdesk
TOPdesk dark mode
dark mode
dark theme
service desk
helpdesk
ITSM
```

Upload the logo, both tiles and the screenshots on the same page.

### Publish

Click **Publish**, paste this into **Notes for certification**, then click **Publish** again. Review
can take up to seven business days.

```text
The extension only changes pages of TOPdesk, a service management product that needs an account. No test account is needed to check it:

1. Open any https website and click the extension icon.
2. Click "Enable on this domain" and accept the permission prompt. The page turns dark.
3. In the popup, pick any of the eight dark themes. Turn dark mode off and pick a light theme. Alt+Shift+D also turns dark mode on and off. The button at the top of the popup opens the settings page (accent colour, schedule, export and import).
4. Click "Remove this domain". The page returns to normal and the permission is revoked.

"New look" is made for TOPdesk; on other sites it only changes heading fonts.

The code is plain JavaScript and CSS with no build step. Source: https://github.com/Joeyschrama/themes-for-topdesk
```

## Dutch listing

The package declares Dutch, so **Store listings** also offers **Nederlands**. Paste the Dutch
description from [store-firefox.md](store-firefox.md#dutch-listing), without the `**` marks, and add
the same images.
