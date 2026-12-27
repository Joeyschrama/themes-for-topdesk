# Firefox Add-ons (AMO): submission kit

Submit at <https://addons.mozilla.org/developers/addon/submit/> with a Mozilla account.

## Files

| What | File |
|------|------|
| Package | `themes-for-topdesk-v<version>-firefox-store.zip` from the [latest GitHub release](https://github.com/Joeyschrama/themes-for-topdesk/releases/latest) |
| Screenshots, 1280x800 | `screenshots/store/01` to `06` (made-up data, English) |

The icon comes from the package. Draw the images with `node tools/store-images.js`.

The store package has `.1` behind its version number, such as 1.6.1.1: Mozilla accepts each number
once, and the version signed for GitHub already uses 1.6.1. Upload the `.xpi` nowhere: the store
refuses its update address. To upload a second time, raise `STORE_BUILD` in `tools/build.mjs`.

**Do not submit 1.1.0 to Firefox.** In it, a domain you enable yourself turns light again after a
reload. Publish a newer release first.

## Test before you submit

1. Open `about:debugging#/runtime/this-firefox`.
2. Unzip the package. Click **Load Temporary Add-on** and pick the `manifest.json` in that folder.
3. Open TOPdesk. If it stays light, open the popup and click **Allow access**.
4. Check the homepage, an incident list, an incident card and its editor. Do not save anything while
   testing.
5. In the popup, switch dark themes, turn dark mode off, pick a few under **Light themes**, choose **TOPdesk**
   there for the original colours, and try **Follow system theme**.
6. Reload a TOPdesk tab: it should not flash white.
7. Turn **New look** on and check a list, a card, the TOPdesk Menu, a drop-down list and the filter
   window, with dark mode on and off.
8. On another `https` site, click **Enable on this domain**. If the popup closes while Firefox asks
   for permission, open it again. Check that the page is dark, **reload it** and check that it is
   still dark, then click **Remove this domain**.
9. In `about:debugging`, click **Inspect** on the extension and check the console for errors.
10. Press **Alt+Shift+D** twice: dark mode goes off and on again.
11. Under **This site**, set **Mark as** to **Test** and check the label, then set it back to **None**.
12. Open a report or the dashboard: charts are dark and their colours unchanged.
13. Open the print preview of an incident while dark mode is on: it uses TOPdesk's own colours.
   Close it without printing.
14. With the browser set to Dutch, the popup is in Dutch.
15. Open the settings page with the button at the top of the popup. Turn on **Your own accent colour**,
   move the slider and check a TOPdesk tab, then turn it off.
16. Turn on **Dark on a schedule** with times around now and check that TOPdesk follows, then turn it off.
17. Click **Export settings**, then **Import settings** with that file.
18. In the popup, turn on **Own theme for this site**, pick another theme, then turn it off again.

Temporary add-ons disappear when Firefox closes.

## Steps

1. Choose **On this site**. For an update, use **Upload New Version** on the existing add-on.
2. Upload the package and wait for validation. Expect no errors and one warning about Firefox for
   Android (`KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION`); it does not matter for a
   desktop-only listing.
3. Compatibility: tick **Firefox** only, **not Firefox for Android**. The extension has not been
   designed or tested for phones.
4. Source code: **No**. Nothing is minified, bundled or generated.
5. Fill in the fields below, then **Submit Version**.

## Fields

- **Name:** `Themes for TOPdesk`
- **Category:** Appearance
- **Tags:** pick any that fit, such as dark mode or dark theme
- **Support website:** `https://github.com/Joeyschrama/themes-for-topdesk/issues`
- **Homepage:** `https://github.com/Joeyschrama/themes-for-topdesk`
- **License:** MIT License
- **Experimental / requires payment:** leave unticked
- **Privacy policy:** nothing is transmitted, so it is optional. To add it anyway, paste the text of
  `PRIVACY.md`.

**Summary** (250 characters at most)

```text
Dark mode, light themes and more for TOPdesk: eight dark, seven light, Test and Live markers and an optional new look (beta). Works on *.topdesk.net and on your own TOPdesk domain. No account, no tracking, no data collection. Unofficial community project.
```

**Description**

```text
Dark mode, light themes and more for **TOPdesk**, the service desk and ITSM tool: calm, readable
colours, with an optional new look.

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

**Notes to reviewer**

```text
The extension only changes pages of TOPdesk, a service management product that needs an account. No test account is needed to check it:

1. Open any https website and click the extension icon.
2. Click "Enable on this domain" and accept the permission prompt. The page turns dark.
3. In the popup, pick any of the eight dark themes. Turn dark mode off and pick a light theme. Alt+Shift+D also turns dark mode on and off. The button at the top of the popup opens the settings page (accent colour, schedule, export and import).
4. Click "Remove this domain". The page returns to normal and the permission is revoked.

"New look" is made for TOPdesk; on other sites it only changes heading fonts.

Permissions: storage saves the settings, plus per site its own theme and its Test, Acceptance or Live marker (on this device only); activeTab lets the popup read the current address; scripting applies the theme on domains the user enables; https://*.topdesk.net/* is TOPdesk's hosted service; the optional http and https access is requested for one hostname at a time, only on a click. No data is collected or sent.

The code is plain JavaScript and CSS with no build step, minification or third-party libraries. Source: https://github.com/Joeyschrama/themes-for-topdesk
```

**Version notes**

```text
New logo. The welcome page now has the "New look" switch, and "More settings" opens the settings
page in the same tab, with a Back button. No new permissions, and nothing changes in how your data is
handled.
```

## Dutch listing

The listing can be translated separately from the extension. If the edit page lets you add
**Nederlands**, paste these.

**Summary**

```text
Donkere modus, lichte thema's en meer voor TOPdesk: acht donkere, zeven lichte, test- en productielabels en een nieuw design (bèta). Werkt op *.topdesk.net en op je eigen TOPdesk-domein. Geen account, geen tracking, geen dataverzameling. Onofficieel communityproject.
```

**Description**

```text
Donkere modus, lichte thema's en meer voor **TOPdesk**, de servicedesk- en ITSM-tool: rustige,
goed leesbare kleuren, met een optioneel nieuw design.

- Acht donkere thema's, van zacht antraciet tot OLED-zwart en hoog contrast
- Zeven lichte thema's, van warm papier tot hoog contrast, of de eigen kleuren van TOPdesk
- Schakelt direct om, ook met Alt+Shift+D, of volgt de licht/donker-instelling van je systeem
- Werkt in overzichten, kaarten, menu's, tekstverwerkers en HTML-mail
- SLA-waarschuwingen, statuskleuren, avatars en foto's blijven herkenbaar
- Maakt rapportgrafieken en dashboardlijntjes donker en laat hun kleuren zoals ze zijn
- Een eigen accentkleur, leesbaar in elk thema
- Een dag- en nachtschema dat wisselt tussen je lichte en donkere thema
- Als je wilt een eigen thema voor een TOPdesk-site
- Zet je instellingen in een bestand en lees ze weer in
- Markeert een TOPdesk-site als Test, Acceptatie of Productie met een gekleurd label
- Print meldingen in de eigen kleuren van TOPdesk
- Pop-up en instellingenpagina in het Nederlands en Engels
- Werkt op *.topdesk.net, en op je eigen TOPdesk-domein nadat je dat inschakelt
- Nieuw design (bèta, standaard uit): een rustiger uiterlijk voor meldingen, assets, menu's,
  keuzelijsten en klassieke vensters, met of zonder donker thema

Geen account, geen tracking, geen dataverzameling. Open source onder de MIT-licentie.

De stijlen voor de Selfserviceportal zijn inbegrepen, maar nog niet op een live portal getest.

Dit is een onofficieel communityproject, niet verbonden aan of goedgekeurd door TOPdesk.
```
