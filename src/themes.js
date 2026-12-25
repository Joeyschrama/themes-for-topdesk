/*
 * The list of presets, used by the popup and the tests. The colours live in
 * styles/tokens.css: add a preset in both places. Ids of light presets start with "light-".
 */
'use strict';

globalThis.TDM_THEMES = [
  { id: 'slate' },
  { id: 'charcoal' },
  { id: 'midnight' },
  { id: 'nord' },
  { id: 'espresso' },
  { id: 'forest' },
  { id: 'plum' },
  { id: 'high-contrast' },
  { id: 'light-paper' },
  { id: 'light-grey' },
  { id: 'light-mist' },
  { id: 'light-sage' },
  { id: 'light-rose' },
  { id: 'light-lavender' },
  { id: 'light-contrast' }
];

if (typeof module === 'object') module.exports = globalThis.TDM_THEMES;
