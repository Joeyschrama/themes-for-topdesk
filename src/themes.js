/*
 * The list of presets, used by the popup and the tests. The colours live in
 * styles/tokens.css: add a preset in both places.
 */
'use strict';

globalThis.TDM_THEMES = [
  { id: 'slate', name: 'Slate Dark', description: 'Default' },
  { id: 'charcoal', name: 'Dimmed Charcoal', description: 'Softer contrast' },
  { id: 'midnight', name: 'Midnight', description: 'Black, for OLED' },
  { id: 'nord', name: 'Nordic Frost', description: 'Cool blue-grey' },
  { id: 'espresso', name: 'Warm Espresso', description: 'Warm, amber accent' },
  { id: 'forest', name: 'Deep Forest', description: 'Pine and mint' },
  { id: 'plum', name: 'Royal Plum', description: 'Lavender accent' },
  { id: 'high-contrast', name: 'High Contrast', description: 'Maximum legibility' }
];

if (typeof module === 'object') module.exports = globalThis.TDM_THEMES;
