/*
 * The day and night schedule, shared by the pages, the popup, the settings page and the
 * keyboard shortcut. Times are "HH:MM" on the computer's own clock.
 */
'use strict';

globalThis.TDM_SCHEDULE = {
  // Is it dark at this moment? The dark hours usually run over midnight.
  night(from, until, date = new Date()) {
    const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const now = date.getHours() * 60 + date.getMinutes();
    const start = minutes(from);
    const end = minutes(until);
    if (start === end) return true; // no daytime left
    return start < end ? now >= start && now < end : now >= start || now < end;
  }
};

if (typeof module !== 'undefined') module.exports = globalThis.TDM_SCHEDULE;
