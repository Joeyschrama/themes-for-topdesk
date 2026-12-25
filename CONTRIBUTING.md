# Contributing

## Report an unstyled element

Open an issue with:

- your browser and version, and the theme preset;
- the screen (for example "Operator Section, change card, Planning tab");
- a short description ("white box behind the date field");
- if you can, the element's markup and computed colours from the developer tools
  (right-click > **Inspect**, then the **Computed** tab).

**Never include real data.** No company or host names, ticket text, user names or e-mail addresses,
and no screenshots of production data. Replace text with dummy values before pasting markup.

## Fix it

1. Load the folder as an unpacked extension (see the [README](README.md#installation)).
2. Find where the colour comes from in the developer tools, then pick the right place:

   | The colour comes from | Change |
   |-----------------------|--------|
   | a `--ds-*` variable | `src/styles/tokens.css` |
   | a generated class (`.f46`, `.j4`, ...) or inline style | the mapping in `src/recolor.js` |
   | a classic TOPdesk class (`.memocontent`, ...) | `src/styles/operator.css` |
   | the Self-Service Portal | `src/styles/ssp.css` |
   | an editor or e-mail body | `src/styles/editors.css` (inside shadow DOM: `SHADOW_CSS` in `src/content.js`) |

3. Reload the extension, refresh TOPdesk, and check a few dark and light presets and the "off" state.
4. Run `node tests/recolor.test.js`, `node tests/features.test.js` and `node tests/contrast.test.js`.
   The last one measures text and controls in every preset and state from the stylesheets themselves
   (`--report` prints every ratio). If you add a rule that paints text on a new fill, add a line for it.

## Add a theme preset

Add its colours to `src/styles/tokens.css` (only what differs from Slate) and its id to
`src/themes.js`. Give it a name and a short description in `_locales/en/messages.json` and
`_locales/nl/messages.json` (`theme_<id>` and `about_<id>`, with `_` for `-`). The popup picks it up,
and the tests check that it is readable and that both languages have it.

The id of a light preset starts with `light-`. It inherits from the shared light block in
`tokens.css`, so give it all its surface, text, accent and menu colours.

## Selector rules

- Scope every rule to `:root[data-tdm]`, so the off switch keeps working.
- Use the `--tdm-*` variables, not literal colours.
- Prefer semantic attributes (`[role="tab"]`) and stable classic class names. Never rely on session
  IDs (`#c1AB_...`) or generated classes (`.f46`, `.h128`).
- Do not invert pages or images. Status colours must stay recognisable.
- Never change the content of editable fields from JavaScript: it could be saved into a record.
