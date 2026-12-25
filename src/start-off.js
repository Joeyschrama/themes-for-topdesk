/*
 * Registered by background.js while dark mode is off. A site visited for the first time has no
 * remembered preference and storage answers only after the page has started to paint, so this
 * says it at once. It may run before or after content.js.
 */
'use strict';

globalThis.tdmStartOff = true;
globalThis.tdmContent?.startOff();
