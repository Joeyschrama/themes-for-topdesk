/* Like start-off.js, registered while "Follow system theme" is on: a light system stays light. */
'use strict';

if (matchMedia('(prefers-color-scheme: light)').matches) {
  globalThis.tdmStartOff = true;
  globalThis.tdmContent?.startOff();
}
