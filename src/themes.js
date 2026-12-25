/*
 * The list of presets, used by the popup and the tests. The colours live in
 * styles/tokens.css: add a preset in both places. Ids of light presets start with "light-".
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
  { id: 'high-contrast', name: 'High Contrast', description: 'Maximum legibility' },
  { id: 'light-paper', name: 'Warm Paper', description: 'Cream and amber' },
  { id: 'light-grey', name: 'Soft Grey', description: 'Less glare' },
  { id: 'light-mist', name: 'Nordic Mist', description: 'Cool blue-grey' },
  { id: 'light-sage', name: 'Garden Sage', description: 'Soft green' },
  { id: 'light-rose', name: 'Dusty Rose', description: 'Pink and berry' },
  { id: 'light-lavender', name: 'Lavender', description: 'Violet accent' },
  { id: 'light-contrast', name: 'High Contrast', description: 'Black on white' }
];

if (typeof module === 'object') module.exports = globalThis.TDM_THEMES;
