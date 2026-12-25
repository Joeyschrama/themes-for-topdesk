// Contrast of text and controls in every preset and state, no dependencies: node tests/contrast.test.js
// Add --report to print every ratio.
//
// The colours are not repeated here. Each check names a rule in a stylesheet, or a colour of
// TOPdesk that recolor.js translates, and resolves it for every preset the way a browser would.
// So a change to a preset or to one of these rules is measured again.
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parse, map } = require('../src/recolor.js');
const themes = require('../src/themes.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');

// ---------- Stylesheets ----------

// Every style rule as { selectors, declarations }. Comments go first; @media blocks are skipped.
function rules(css) {
  const found = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = {};
    for (const line of body.split(/;(?![^(]*\))/)) {
      const at = line.indexOf(':');
      if (at > 0) declarations[line.slice(0, at).trim()] = line.slice(at + 1).replace('!important', '').trim();
    }
    found.push({ selector: selector.trim().replace(/\s+/g, ' '), declarations });
  }
  return found;
}

const SHEETS = Object.fromEntries(['tokens', 'base', 'operator', 'redesign', 'accent'].map((name) => [name, rules(read(`styles/${name}.css`))]));
SHEETS.popup = rules(read('popup/popup.css'));

/** The value one rule gives a property. The selector must match a whole rule's selector. */
function css(sheet, selector, property) {
  const matches = SHEETS[sheet].filter((rule) => rule.selector === selector && rule.declarations[property] !== undefined);
  assert.ok(matches.length, `${sheet}.css has no "${property}" in "${selector}"`);
  return matches[matches.length - 1].declarations[property];
}

const block = (sheet, selector) =>
  Object.assign({}, ...SHEETS[sheet].filter((rule) => rule.selector === selector).map((rule) => rule.declarations));

// ---------- The variables of one preset ----------

const PRESET = ':is(:root, [data-tdm-swatch])[data-tdm';
const isLight = (id) => id.startsWith('light-');

// Your own accent colour (accent.css): every check also runs for hues all round the circle
function accent(id, hue) {
  if (hue === null) return {};
  const rule = (extra) => block('accent', `${PRESET}${extra}[data-tdm-accent]`);
  return {
    '--tdm-hue': String(hue),
    ...rule(']'),
    ...(isLight(id) && rule('^="light-"]')),
    ...rule(`="${id}"]`)
  };
}

function variables(id, hue) {
  return {
    ...block('tokens', `${PRESET}]`),
    ...(isLight(id) && block('tokens', `${PRESET}^="light-"]`)),
    ...(id !== 'slate' && block('tokens', `${PRESET}="${id}"]`)),
    ...block('tokens', ':root[data-tdm]'),
    ...(!isLight(id) && block('tokens', ':root[data-tdm]:where(:not([data-tdm^="light-"]))')),
    ...block('redesign', ':root[data-tdm-ui]'),
    ...block('redesign', ':root[data-tdm-ui][data-tdm]'),
    ...(isLight(id) && block('redesign', ':root[data-tdm-ui][data-tdm^="light-"]')),
    ...accent(id, hue),
    ...popupAliases
  };
}

// The popup's own names for the preset's colours, prefixed so they cannot clash with anything
const popupAliases = Object.fromEntries(
  Object.entries(block('popup', 'body'))
    .filter(([name]) => name.startsWith('--'))
    .map(([name, value]) => [name.replace('--', '--popup-'), value])
);
const popup = (value) => value.replace(/var\(--(?!tdm-)/g, 'var(--popup-');

// ---------- Colours ----------

// Splits at the top level: commas or spaces inside brackets stay together
function split(text, separator) {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;
    if (depth === 0 && char === separator) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

const inside = (text) => text.slice(text.indexOf('(') + 1, text.lastIndexOf(')'));

// sRGB <-> OKLab, for the oklch(from ...) that recolor.js writes
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
function oklab(L, A, B, alpha) {
  const [p, q, t] = [
    L + 0.3963377774 * A + 0.2158037573 * B,
    L - 0.1055613458 * A - 0.0638541728 * B,
    L - 0.0894841775 * A - 1.291485548 * B
  ].map((v) => v ** 3);
  return [
    4.0767416621 * p - 3.3077115913 * q + 0.2309699292 * t,
    -1.2684380046 * p + 2.6097574011 * q - 0.3413193965 * t,
    -0.0041960863 * p - 0.7034186147 * q + 1.707614701 * t
  ].map((c) => gamma(c) * 255).concat(alpha);
}
function retone([r, g, b, a], maxLightness, maxChroma) {
  const [x, y, z] = [r, g, b].map((c) => linear(c / 255));
  const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z);
  const m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z);
  const s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
  const L = Math.min(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, maxLightness);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const keep = C > maxChroma ? maxChroma / C : 1;
  return oklab(L, A * keep, B * keep, a);
}

/** Puts in the variables, using a fallback where a variable is unset or "initial". */
function expand(value, vars) {
  const start = value.indexOf('var(');
  if (start < 0) return value;
  let end = start + 4;
  for (let depth = 1; depth; end++) depth += value[end] === '(' ? 1 : value[end] === ')' ? -1 : 0;
  const [name, ...rest] = split(value.slice(start + 4, end - 1), ',');
  let next = vars[name];
  if (next === undefined || next === 'initial') next = rest.length ? rest.join(', ') : undefined;
  if (next === undefined) return 'unset';
  return expand(value.slice(0, start) + next + value.slice(end), vars);
}

/** [r, g, b, alpha] of a CSS colour, with the variables of a preset. */
function colour(value, vars) {
  const text = expand(value, vars).trim();
  if (text === 'transparent') return [0, 0, 0, 0];
  if (text.startsWith('color-mix(')) {
    const [space, ...sides] = split(inside(text), ',');
    assert.strictEqual(space, 'in srgb', value);
    const [first, second] = sides.map((side) => {
      const percent = side.match(/\s([\d.]+)%$/);
      return { rgba: colour(percent ? side.slice(0, percent.index) : side, vars), share: percent && percent[1] / 100 };
    });
    const share = first.share ?? (second.share === null ? 0.5 : 1 - second.share);
    const alpha = first.rgba[3] * share + second.rgba[3] * (1 - share);
    return [0, 1, 2]
      .map((i) => (alpha ? (first.rgba[i] * first.rgba[3] * share + second.rgba[i] * second.rgba[3] * (1 - share)) / alpha : 0))
      .concat(alpha);
  }
  if (text.startsWith('oklch(from ')) {
    const parts = split(inside(text).slice(5), ' ');
    // "l" and "c" stand for the original's own value: no limit
    const limit = (part) => {
      const max = split(inside(part), ',')[1];
      return max === 'l' || max === 'c' || max === 'unset' ? Infinity : Number(max);
    };
    return retone(colour(parts[0], vars), limit(parts[1]), limit(parts[2]));
  }
  // accent.css writes its colours as oklch(lightness chroma hue)
  const lch = text.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/);
  if (lch) {
    const [L, C, H] = lch.slice(1).map(Number);
    return oklab(L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180), 1);
  }
  const rgba = parse(text);
  assert.ok(rgba, `not a colour: "${text}" from "${value}"`);
  return rgba;
}

const over = ([r, g, b, a], under) => [r, g, b].map((c, i) => c * a + under[i] * (1 - a)).concat(1);
const luminance = (rgb) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => sum + weight * linear(rgb[i] / 255), 0);
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- The checks ----------

// WCAG 2.1: 4.5 for text, 3 for the outline of a control, a focus ring or a state's marker.
// The two high contrast presets promise more for text (AAA).
const TEXT = 4.5;
const PARTS = 3;

const results = [];
/** fg on bg, where bg may be a stack of layers, the bottom (opaque) one first. */
function check(id, vars, what, fg, bg, min, { opacity = 1 } = {}) {
  const layers = [].concat(bg).map((value) => colour(value, vars));
  const under = layers.reduce((below, layer) => over(layer, below), [255, 255, 255, 1]);
  const [r, g, b, a] = colour(fg, vars);
  results.push({ id, what, min, ratio: ratio(over([r, g, b, a * opacity], under), under) });
}

const t = (name) => `var(--tdm-${name})`;
const ui = (name) => `var(--ui-${name})`;
const ds = (name) => `var(--ds-${name})`;

// filter: brightness() on a filled button
const brighter = (value, factor, vars) => {
  const [r, g, b] = colour(value, vars).map((c) => Math.min(255, c * factor));
  return `rgb(${r}, ${g}, ${b})`;
};

const HUES = [null, ...Array.from({ length: 120 }, (_, i) => i * 3)]; // null: the preset's own accent
for (const hue of HUES) for (const { id: preset } of themes) {
  const vars = variables(preset, hue);
  const id = preset;
  const from = results.length;
  const high = id.endsWith('contrast');
  const text = high ? 7 : TEXT;
  const is = (what, fg, bg, min, options) => check(id, vars, what, fg, bg, min, options);
  const root = ':root[data-tdm]';
  const look = ':root[data-tdm-ui]';

  // Classic toolbars, buttons, menus and grids (operator.css)
  const button = `${root} a.button`;
  const hover = `${root} a.button:hover, ${root} a.button.autorefresh-toggled`;
  const preferred = `${root} a.button.preferred`;
  is('button', css('operator', button, 'color'), css('operator', button, 'background-color'), text);
  is('button, hover or on', css('operator', button, 'color'), css('operator', hover, 'background-color'), text);
  is('button outline, hover or on', css('operator', hover, 'border-color'), t('surface'), PARTS);
  is('primary button', css('operator', preferred, 'color'), css('operator', preferred, 'background-color'), TEXT);
  is('primary button, hover', css('operator', preferred, 'color'), css('operator', `${preferred}:hover`, 'background-color'), TEXT);
  is('menu item, hover', css('operator', `${root} .menu-item`, 'color'), css('operator', `${root} .menu-item:hover`, 'background-color'), text);
  is('tooltip', css('operator', `${root} [role="tooltip"]`, 'color'), css('operator', `${root} [role="tooltip"]`, 'background-color'), text);
  is('drop-down list', css('operator', `${root} select.dropdownselect`, 'color'), css('operator', `${root} select.dropdownselect`, 'background-color'), text);
  is('placeholder', css('base', `${root} ::placeholder`, 'color'), t('surface-2'), TEXT);
  for (const [state, selector] of [['selected', `${root} .selected`], ['selected, out of focus', `${root} .selected.nofocus`]]) {
    const row = css('operator', selector, 'background-color');
    is(`${state} row`, t('text'), row, text);
    is(`${state} row, secondary text`, t('text-2'), row, TEXT);
    is(`${state} row, link`, t('accent'), row, TEXT);
    is(`${state} row, overdue`, css('operator', `${root} .overduealarm`, 'color'), row, TEXT);
    is(`focus ring on ${state} row`, t('accent'), row, PARTS);
  }
  for (const surface of ['bg', 'surface', 'surface-2', 'surface-3']) {
    is(`focus ring on ${surface}`, t('accent'), t(surface), PARTS);
    is(`control outline on ${surface}`, t('border-strong'), t(surface), PARTS);
    if (surface !== 'surface-3') is(`link hover on ${surface}`, t('accent-hover'), t(surface), TEXT);
  }
  // On a filled button the ring is drawn inside, against the fill
  is('focus ring on primary button', css('base', `${preferred}:focus-visible`, 'outline-color'), css('operator', preferred, 'background-color'), PARTS);
  is('selected text', css('base', `${root} ::selection`, 'color'), css('base', `${root} ::selection`, 'background-color'), TEXT);

  // TOPdesk's own greys, as recolor.js translates them. White text on its darker greys must stay
  // as readable as it is in TOPdesk itself.
  for (const grey of ['#404040', '#666666', '#808080', '#8a8a8a', '#999999']) {
    const fill = map('bg', grey);
    const original = ratio(parse('#fff'), parse(grey));
    is(`white on TOPdesk's ${grey} fill`, '#ffffff', fill, Math.min(TEXT, original));
  }
  // Text of every grey strength, disabled ones included, on every pale fill
  for (const fg of ['#000000', '#333333', '#555555', '#777777', '#999999', '#aaaaaa']) {
    for (const bg of ['#ffffff', '#f7f7f7', '#eeeeee', '#dddddd']) {
      // Light presets keep TOPdesk's own greys where recolor.js has no preset colour for them
      is(`TOPdesk's ${fg} text on ${bg}`, map('fg', fg) || fg, map('bg', bg), TEXT);
    }
  }

  // Design system pages (tokens.css). The light presets keep TOPdesk's own status colours.
  for (const bg of ['bg-default', 'bg-mild', 'bg-soft', 'bg-subtle']) {
    for (const fg of ['fg-default', 'fg-muted', 'fg-primary-default']) is(`design system ${fg} on ${bg}`, ds(`color-${fg}`), ds(`color-${bg}`), TEXT);
    is(`design system field outline on ${bg}`, ds('color-field-border'), ds(`color-${bg}`), PARTS);
  }
  is('design system field', ds('color-field-fg'), ds('color-field-bg'), text);
  is('design system field label', ds('color-field-label-fg'), ds('color-bg-default'), TEXT);
  is('design system field icon', ds('color-field-icon-fg'), ds('color-field-bg'), PARTS);
  is('design system checked field', ds('color-field-checked-label'), ds('color-field-checked-bg'), text);
  is('design system check mark', ds('color-field-checked-fg'), ds('color-field-checked-bg'), PARTS);
  if (!isLight(id)) {
    is('design system field button', ds('color-field-button-fg'), ds('color-bg-default'), text);
    is('design system field button, hover', ds('color-field-button-fg'), ds('color-field-button-bg-hover'), TEXT);
    is('design system link, hover', ds('link-hover-fg-color'), ds('color-bg-default'), TEXT);
    is('design system link, focus', ds('link-hover-fg-color'), ds('link-focus-bg-color'), TEXT);
    for (const status of ['danger', 'warning', 'success', 'insight', 'attention']) {
      const fg = ds(`color-fg-${status}-default`);
      is(`${status} text`, fg, ds('color-bg-default'), TEXT);
      for (const strength of ['default', 'mild', 'soft']) {
        const bg = ds(`color-bg-${status}-${strength}`);
        is(`text on ${status} ${strength}`, ds('color-fg-default'), bg, TEXT);
        if (strength !== 'soft') is(`${status} text on ${status} ${strength}`, fg, bg, TEXT);
        else is(`strong ${status} text on ${status} soft`, ds(`color-fg-${status}-emphasis`), bg, TEXT);
      }
      is(`white on ${status} emphasis`, '#ffffff', ds(`color-bg-${status}-emphasis`), TEXT);
      is(`white on ${status} mid`, '#ffffff', ds(`color-bg-${status}-mid`), PARTS);
    }
    for (const strength of ['emphasis', 'mid']) is(`white on primary ${strength}`, '#ffffff', ds(`color-bg-primary-${strength}`), PARTS);
  }

  // The new look (redesign.css)
  const select = ui('select');
  const lateBg = ui('late-bg');
  for (const surface of ['canvas', 'surface', 'sunk', 'select']) {
    is(`new look: text on ${surface}`, ui('ink'), ui(surface), text);
    is(`new look: secondary text on ${surface}`, ui('ink-2'), ui(surface), TEXT);
    is(`new look: accent text on ${surface}`, ui('accent'), ui(surface), TEXT);
    is(`new look: focus ring on ${surface}`, css('redesign', `${look} :is(a, button, input, select, textarea, [role="button"], [role="tab"], [role="menuitem"]):focus-visible`, 'outline').replace(/^2px solid /, ''), ui(surface), PARTS);
  }
  for (const surface of ['surface', 'sunk']) is(`new look: field outline on ${surface}`, ui('control'), ui(surface), PARTS);
  is('new look: overdue date', ui('late'), ui('surface'), TEXT);
  is('new look: overdue date, tinted row', ui('late'), [ui('surface'), lateBg], TEXT);
  is('new look: overdue date, selected row', ui('late'), [select, lateBg], TEXT);
  is('new look: overdue row text', ui('ink'), [select, lateBg], text);
  is('new look: hidden entry', ui('ink'), ui('hidden'), text);
  is('new look: hidden entry, secondary text', ui('ink-2'), ui('hidden'), TEXT);
  is('new look: hidden entry stripe', ui('module'), ui('hidden'), PARTS);
  is('new look: available stripe', ui('ok'), ui('surface'), PARTS);
  is('new look: current page and primary button', ui('on-accent'), ui('accent'), TEXT);
  is('new look: primary button, hover', ui('on-accent'), brighter(ui('accent'), 1.12, vars), TEXT);
  const filled = `${look} :is(#actionbar > a.button.preferred:not(a.preferred ~ a.preferred), [role="menuitem"][handle="dataSave"], .divpopuproot button.primary, .navigation .currentpage):focus-visible`;
  const save = css('redesign', `${look} [role="menuitem"][handle="dataSave"]:not([disabled])`, 'background-color');
  is('new look: focus ring on primary button', css('redesign', filled, 'outline-color'), save, PARTS);

  // The popup wears the preset too (popup.css)
  const p = (selector, property) => popup(css('popup', selector, property));
  const page = popup('var(--bg)');
  const card = popup('var(--surface)');
  is('popup: group switch', p('#groups label', 'color'), p('#groups', 'background'), TEXT);
  is('popup: group switch, hover', p('#groups label:hover', 'color'), p('#groups', 'background'), text);
  is('popup: group switch, selected', p('#groups label:has(:checked)', 'color'), p('#groups label:has(:checked)', 'background'), text);
  is('popup: theme name', p('fieldset label', 'color'), page, TEXT);
  is('popup: selected theme ring', popup('var(--accent)'), page, PARTS);
  is('popup: button', p('button', 'color'), p('button', 'background'), TEXT);
  is('popup: button, hover', p('button', 'color'), brighter(p('button', 'background'), 1.08, vars), TEXT);
  is('popup: second button, hover', p('button.secondary', 'color'), p('button.secondary:hover', 'background'), text);
  is('popup: switch off', popup('var(--control)'), card, PARTS);
  is('popup: switch on', popup('var(--accent)'), card, PARTS);
  is('popup: switch knob, on', popup('var(--on-accent)'), popup('var(--accent)'), PARTS);
  // Disabled controls are exempt from WCAG, but must not vanish
  const faded = Number(css('popup', 'input:disabled, .settings label:has(:disabled)', 'opacity'));
  is('popup: disabled setting', popup('var(--text)'), card, 3, { opacity: faded });
  if (hue !== null) for (const result of results.slice(from)) result.id = `${preset}, accent hue ${hue}`;
}

if (process.argv.includes('--report')) {
  for (const r of results) console.log(`${r.ratio < r.min ? 'LOW ' : '    '}${r.id.padEnd(15)} ${r.ratio.toFixed(2).padStart(5)} / ${r.min.toFixed(1)}  ${r.what}`);
}

const low = results.filter((r) => r.ratio < r.min);
assert.ok(
  !low.length,
  `${low.length} of ${results.length} contrast checks failed:\n${low.map((r) => `  ${r.id}: ${r.what} is ${r.ratio.toFixed(2)}, needs ${r.min.toFixed(1)}`).join('\n')}`
);
console.log(`contrast: ${results.length} checks passed`);
