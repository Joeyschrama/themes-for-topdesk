// Self-check, no dependencies: node tests/recolor.test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parse, map, recolor, sheet, element, icon } = require('../src/recolor.js');

// Parsing
assert.deepStrictEqual(parse('#fff'), [255, 255, 255, 1]);
assert.deepStrictEqual(parse('white'), [255, 255, 255, 1]);
assert.deepStrictEqual(parse('rgba(1, 2, 3, 0.5)'), [1, 2, 3, 0.5]);
assert.strictEqual(parse('currentcolor'), null);

// Mapping keeps the original as fallback, so switching the theme off restores it
assert.strictEqual(map('bg', 'rgb(255, 255, 255)'), 'var(--tdm-surface, rgb(255, 255, 255))');
assert.strictEqual(map('fg', 'rgb(64, 64, 64)'), 'var(--tdm-text, rgb(64, 64, 64))');
assert.strictEqual(map('fg', 'rgb(5, 122, 171)'), 'var(--tdm-accent, rgb(5, 122, 171))');
assert.strictEqual(map('fg', 'rgb(255, 255, 255)'), null); // already light
assert.strictEqual(map('bg', 'rgb(208, 49, 49)'), null); // red status fill is semantic
assert.match(map('fg', 'rgb(208, 49, 49)'), /^color-mix.*rgb\(208, 49, 49\)/); // red text stays red
// bright fills are deepened in OKLCH; without the variables the keywords keep the original
assert.strictEqual(map('bg', 'rgb(255, 196, 64)'),
  'oklch(from rgb(255, 196, 64) min(l, var(--tdm-fill-l, l)) min(c, var(--tdm-fill-c, c)) h)');
assert.match(map('bg', 'rgb(202, 239, 247)'), /var\(--tdm-tint-l, l\)/); // pale info cards
assert.strictEqual(map('bg', 'rgba(0, 0, 0, 0.4)'), null); // modal backdrop
// A bright outline is deepened with its fill; blue ones stay accents, chart strokes stay as they are
for (const gold of ['rgb(217, 160, 0)', 'rgb(255, 196, 64)']) {
  assert.match(map('border', gold), /^oklch\(from .*--tdm-line-l.*--tdm-fill-c/);
  assert.strictEqual(map('stroke', gold), null);
}
assert.strictEqual(map('border', 'rgb(0, 200, 255)'), 'var(--tdm-accent, rgb(0, 200, 255))');
assert.strictEqual(map('border', 'rgb(208, 49, 49)'), null);
assert.strictEqual(map('stroke', 'rgb(64, 64, 64)'), 'var(--tdm-border-strong, rgb(64, 64, 64))');

// Declarations are rewritten once; var() values are left alone
const values = { color: 'rgb(0, 0, 0)', 'background-color': 'var(--x)', 'background-image': 'url("red.png")' };
const style = {
  getPropertyValue: (name) => values[name] || '',
  getPropertyPriority: () => '',
  setProperty: (name, value) => { values[name] = value; }
};
recolor(style);
recolor(style);
assert.strictEqual(values.color, 'var(--tdm-text, rgb(0, 0, 0))');
assert.strictEqual(values['background-color'], 'var(--x)');
assert.strictEqual(values['background-image'], 'url("red.png")');

// Editor content is never written to, also when the editor is read-only
const fakeElement = (inEditor) => {
  const inline = { ...style, writes: 0, getPropertyValue: (name) => (name === 'color' ? 'rgb(0, 0, 0)' : '') };
  inline.setProperty = () => { inline.writes++; };
  return { style: inline, localName: 'p', hasAttribute: (name) => name === 'style', getAttribute: () => null, closest: () => inEditor || null };
};
const readOnly = fakeElement({});
element(readOnly);
assert.strictEqual(readOnly.style.writes, 0);
const plain = fakeElement(null);
element(plain);
assert.strictEqual(plain.style.writes, 1);

// Appended rules are translated without redoing old ones; a late @import is still found
let translations = 0;
const rule = () => ({ style: { getPropertyValue: (name) => (name === 'color' ? (translations++, 'rgb(0, 0, 0)') : ''), getPropertyPriority: () => '', setProperty() {} } });
const imported = { href: 'late.css', styleSheet: null };
const stylesheet = { cssRules: [imported, rule()] };
sheet(stylesheet);
assert.strictEqual(translations, 1);
stylesheet.cssRules.push(rule());
sheet(stylesheet);
assert.strictEqual(translations, 2);
imported.styleSheet = { cssRules: [rule()] };
sheet(stylesheet);
assert.strictEqual(translations, 3);

// So is a rule added inside an existing @media block, however deep, and also when it was empty
const inner = { cssRules: [] };
const media = { cssRules: [rule(), inner] };
stylesheet.cssRules.push(media);
sheet(stylesheet);
assert.strictEqual(translations, 4);
media.cssRules.push(rule());
sheet(stylesheet);
assert.strictEqual(translations, 5, 'rule added inside @media');
inner.cssRules.push(rule());
sheet(stylesheet);
assert.strictEqual(translations, 6, 'rule added inside a nested block');
// ... and one nested in a style rule that already has nested rules
const nesting = { ...rule(), cssRules: [rule()] };
stylesheet.cssRules.push(nesting);
sheet(stylesheet);
assert.strictEqual(translations, 8);
nesting.cssRules.push(rule());
sheet(stylesheet);
assert.strictEqual(translations, 9, 'rule added inside a style rule');

// A broken image is not remembered as "no icon", and an unparsable URL cannot throw
let broken = true;
const pixels = new Uint8ClampedArray(24 * 24 * 4);
for (let i = 0; i < 100; i++) pixels[i * 4 + 3] = 255; // a small black glyph
globalThis.document = { createElement: () => ({ getContext: () => ({
  clearRect() {},
  drawImage() { if (broken) throw new Error('InvalidStateError'); },
  getImageData: () => ({ data: pixels })
}) }) };
const image = { src: 'https://a.example.com/i.png', localName: 'img', complete: true, naturalWidth: 0, offsetWidth: 16, dataset: {} };
icon(image);
broken = false;
image.naturalWidth = 16;
icon(image);
assert.strictEqual(image.dataset.tdmIcon, 'glyph');
assert.doesNotThrow(() => icon({ src: 'http://[', localName: 'input', offsetWidth: 16, dataset: {} }));
// In a sandboxed frame both origins read 'null', which must not count as "same origin"
let probes = 0;
globalThis.window = { origin: 'null' };
globalThis.Image = class { constructor() { probes++; } };
icon({ src: 'file:///icon.png', localName: 'input', offsetWidth: 16, dataset: {} });
assert.strictEqual(probes, 0);
delete globalThis.document;
delete globalThis.window;
delete globalThis.Image;

// Which granted origins need the dynamic content script
globalThis.chrome = {
  runtime: { getManifest: () => ({ content_scripts: [{ css: [], js: [] }] }), onInstalled: { addListener() {} }, onStartup: { addListener() {} } },
  permissions: { onAdded: { addListener() {} }, onRemoved: { addListener() {} } },
  storage: { onChanged: { addListener() {} } }
};
const { isCustom, relative } = require('../src/background.js');
// Chrome returns the manifest's paths as written, Firefox as full URLs
assert.deepStrictEqual(relative(['src/content.js', 'moz-extension://0a1b-2c3d/src/content.js']), ['src/content.js', 'src/content.js']);
assert.ok(isCustom('https://helpdesk.example.com/*'));
assert.ok(isCustom('http://topdesk.net/*')); // the manifest only covers https
assert.ok(isCustom('https://nottopdesk.net/*'));
for (const origin of ['https://*.topdesk.net/*', 'https://topdesk.net/*', 'https://a.topdesk.net/*', 'https://*/*', '<all_urls>']) {
  assert.ok(!isCustom(origin), origin);
}

// Every preset meets WCAG AA
const themes = require('../src/themes.js');
const css = fs.readFileSync(path.join(__dirname, '../src/styles/tokens.css'), 'utf8').replace(/\r\n/g, '\n');
const block = (id) => {
  const selector = `:is(:root, [data-tdm-swatch])[data-tdm${id ? `="${id}"` : ''}] {`;
  assert.ok(css.includes(selector), `tokens.css has no preset "${id}"`);
  return Object.fromEntries(
    [...css.split(selector)[1].split('}')[0].matchAll(/--tdm-([\w-]+): (#[0-9a-f]{6}|\d+%|0\.\d+)/g)].map((m) => [m[1], m[2]])
  );
};
const inCss = [...css.matchAll(/\[data-tdm-swatch\]\)\[data-tdm="([\w-]+)"\]/g)].map((m) => m[1]);
assert.deepStrictEqual(['slate', ...inCss], themes.map((t) => t.id), 'themes.js and tokens.css list the same presets');

// The muted and subtle design-system foregrounds must not be faded below the tested colours
assert.doesNotMatch(css, /--ds-(color-)?fg-[a-z-]*(muted|subtle)[^:]*: color-mix/);

const luminance = (hex) => {
  const [r, g, b] = parse(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : (((v / 255) + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
// color-mix(in srgb, a share, b)
const mix = (a, b, share) => toHex(parse(a).slice(0, 3).map((v, i) => v * parseFloat(share) / 100 + parse(b)[i] * (1 - parseFloat(share) / 100)));
// hsl(hue, saturation, lightness) as hex
const hsl = (hue, s, l) => toHex([0, 8, 4].map((n) => {
  const k = (n + hue / 30) % 12;
  return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
}));
// The oklch(from ...) that recolor.js writes: cap lightness and chroma, keep the hue
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gamma = (v) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function retone(colour, lightness, chroma) {
  const [r, g, b] = parse(colour).slice(0, 3).map((v) => linear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = Math.min(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Number(lightness));
  let A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  let B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const scale = Math.min(1, chroma / (Math.hypot(A, B) || 1));
  A *= scale;
  B *= scale;
  const [x, y, z] = [[0.3963377774, 0.2158037573], [-0.1055613458, -0.0638541728], [-0.0894841775, -1.291485548]]
    .map(([p, q]) => (L + p * A + q * B) ** 3);
  return toHex([4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z].map(gamma));
}
assert.strictEqual(retone('#ffc440', 1, 1), '#ffc440'); // the conversion round-trips
const check = (a, b, min, what) => assert.ok(contrast(a, b) >= min, `${what} is ${contrast(a, b).toFixed(2)}, needs ${min}`);

// Worst cases found in e-mail: highlighter fills, and dark or saturated text
const highlights = ['#ffff00', '#00ff00', '#00ffff', '#ffc000', '#ff9900', '#92d050', '#ffc440'];
const darkText = ['#800000', '#8b0000', '#4b0082', '#800080', '#006400', '#008000'];
const colouredText = ['#ff0000', '#c00000', '#d03131', '#7030a0', '#e26b0a', '#00b050'];

const isLight = (id) => id.startsWith('light-');
// The colours of one preset, stacked like the stylesheet does. In the shared light block "initial"
// brings back TOPdesk's own colour, so such a token has no value here.
const lightBlock = css.split(':is(:root, [data-tdm-swatch])[data-tdm^="light-"] {')[1].split('}')[0];
function presetOf(id) {
  if (id === 'slate') return block();
  if (!isLight(id)) return { ...block(), ...block(id) };
  const shared = Object.fromEntries([...lightBlock.matchAll(/--tdm-([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2] === 'initial' ? undefined : m[2]]));
  return { ...block(), ...shared, ...block(id) };
}

for (const { id } of themes) {
  const theme = presetOf(id);
  const min = id === 'high-contrast' || id === 'light-contrast' ? 7 : 4.5;
  for (const surface of ['bg', 'surface', 'surface-2']) {
    for (const text of ['text', 'text-2', 'accent', 'danger', 'warning', 'success', 'insight', 'attention']) {
      check(theme[text], theme[surface], min, `${id}: ${text} on ${surface}`);
    }
    check(theme['border-strong'], theme[surface], 3, `${id}: control border on ${surface}`);
  }
  for (const text of ['text', 'text-2']) check(theme[text], theme['surface-3'], 4.5, `${id}: ${text} on surface-3`);
  for (const fill of ['accent', 'accent-hover']) check(theme['on-accent'], theme[fill], 4.5, `${id}: primary button on ${fill}`);
  check('#ffffff', theme['accent-strong'], 4.5, `${id}: white on accent-strong`);
  if (isLight(id)) {
    assert.ok(luminance(theme.surface) > 0.8, `${id}: surface is not light`);
    for (const nav of ['nav', 'nav-deep']) check('#ffffff', theme[nav], 7, `${id}: menu text on ${nav}`);
    for (const share of [24, 14]) check(theme.text, mix(theme.accent, theme.surface, share), 4.5, `${id}: selected row`);
    // Fills and coloured text keep TOPdesk's lightness; only the chroma of pale fills is capped
    for (const name of ['shade', 'mid', 'tint-l', 'fill-l', 'fill-c', 'line-l', 'keep-dark']) assert.strictEqual(theme[name], undefined, `${id}: ${name}`);
    for (const colour of colouredText) {
      const min = Math.min(4.5, contrast(colour, '#ffffff')); // at least as readable as on TOPdesk's white
      for (const surface of ['bg', 'surface', 'surface-2']) check(mix(colour, theme.text, theme.keep), theme[surface], min, `${id}: ${colour} on ${surface}`);
    }
    for (let hue = 0; hue < 360; hue += 15) {
      const tint = retone(hsl(hue, 0.7, 0.9), 1, theme['tint-c']);
      for (const text of ['text', 'text-2', 'accent']) check(theme[text], tint, 4.5, `${id}: ${text} on a hue ${hue} tint`);
    }
    continue;
  }
  // Pale fills (info cards, e-mail) become quiet panels that still stand out from the surface
  const fillOf = (colour) => retone(colour, theme['fill-l'], theme['fill-c']);
  for (let hue = 0; hue < 360; hue += 15) {
    const tint = retone(hsl(hue, 0.7, 0.9), theme['tint-l'], theme['tint-c']);
    for (const text of ['text', 'text-2', 'accent']) check(theme[text], tint, 4.5, `${id}: ${text} on a hue ${hue} tint`);
    assert.ok(luminance(tint) > luminance(theme.surface), `${id}: hue ${hue} tint is not above the surface`);
    check(theme.text, fillOf(hsl(hue, 1, 0.5)), 4.5, `${id}: text on a hue ${hue} fill`);
  }
  for (const fill of highlights) check(theme.text, fillOf(fill), 4.5, `${id}: text on ${fill}`);
  for (const colour of darkText) check(mix(colour, theme.text, theme['keep-dark']), theme['surface-2'], 4.5, `${id}: ${colour} text`);
  for (const colour of colouredText) check(mix(colour, theme.text, theme.keep), theme['surface-2'], 4.5, `${id}: ${colour} text`);
}

// Every variable that recolor.js writes for a white-on-dark fill exists, and light presets override it
assert.match(map('bg', 'rgb(0, 70, 85)'), /^var\(--tdm-nav, /);
assert.match(map('bg', 'rgb(64, 64, 64)'), /^var\(--tdm-shade, /);
assert.match(map('bg', 'rgb(128, 128, 128)'), /^var\(--tdm-mid, /);
for (const name of ['nav', 'nav-deep', 'shade', 'mid']) assert.match(css, new RegExp(`--tdm-${name}: var\\(--tdm-`), name);

// The new look is opt-in: without html[data-tdm-ui] none of its rules may apply
const look = fs.readFileSync(path.join(__dirname, '../src/styles/redesign.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const preludes = [...look.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim());
assert.ok(preludes.length > 20);
for (const prelude of preludes) {
  // (...) is emptied from the inside out, so only the commas between selectors are left
  let flat = prelude;
  while (/\([^()]*\)/.test(flat)) flat = flat.replace(/\([^()]*\)/g, '');
  for (const selector of flat.split(',')) assert.match(selector.trim(), /^:root\[data-tdm-ui\]/, prelude);
}
for (const file of ['../src/content.js', '../src/popup/popup.js']) {
  assert.match(fs.readFileSync(path.join(__dirname, file), 'utf8'), /const DEFAULTS = \{[^}]*redesign: false/, file);
  assert.match(fs.readFileSync(path.join(__dirname, file), 'utf8'), /const DEFAULTS = \{[^}]*lightTheme: ''/, file);
}

// New look: the standard tokens and the preset mappings stay readable
const ui = fs.readFileSync(path.join(__dirname, '../src/styles/redesign.css'), 'utf8').replace(/\r\n/g, '\n');
const uiTokens = (selector) => Object.fromEntries(
  [...ui.split(`\n${selector} {`)[1].split('}')[0].matchAll(/--ui-([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]])
);
const hex = (colour) => toHex(parse(colour).slice(0, 3));
// A token value as [colour, alpha] under one preset
function resolve(value, theme) {
  const token = (v) => hex(v.startsWith('var(') ? theme[v.slice(10, -1)] : v);
  const mixed = value.match(/^color-mix\(in srgb, (var\([\w-]+\)) (\d+)%, (var\([\w-]+\)|transparent)\)$/);
  if (mixed) return mixed[3] === 'transparent' ? [token(mixed[1]), mixed[2] / 100] : [mix(token(mixed[1]), token(mixed[3]), mixed[2]), 1];
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), (0\.\d+)\)$/);
  if (rgba) return [toHex(rgba.slice(1, 4).map(Number)), Number(rgba[4])];
  return [token(value), 1];
}
const lightUi = uiTokens(':root[data-tdm-ui]');
const darkUi = { ...lightUi, ...uiTokens(':root[data-tdm-ui][data-tdm]') };
for (const id of ['light', ...themes.map((t) => t.id)]) {
  const theme = id === 'light' ? block() : presetOf(id);
  const set = id === 'light' ? lightUi : isLight(id) ? { ...darkUi, ...uiTokens(':root[data-tdm-ui][data-tdm^="light-"]') } : darkUi;
  const c = (name) => resolve(set[name], theme)[0];
  const [lateBg, alpha] = resolve(set['late-bg'], theme);
  const late = (under) => mix(lateBg, under, alpha * 100);
  const surfaces = ['canvas', 'surface', 'sunk'].map(c);
  for (const under of [...surfaces, c('select'), c('hidden'), late(c('surface')), late(c('select'))]) {
    check(c('ink'), under, 4.5, `new look ${id}: ink on ${under}`);
  }
  // secondary text is never set on an overdue row, but a hovered menu item or selected row has it
  for (const under of [...surfaces, c('hidden'), c('select')])check(c('ink-2'), under, 4.5, `new look ${id}: ink-2 on ${under}`);
  for (const under of surfaces) {
    check(c('accent'), under, 4.5, `new look ${id}: accent on ${under}`);
    check(c('control'), under, 3, `new look ${id}: field border on ${under}`);
  }
  for (const under of [late(c('surface')), late(c('select'))]) check(c('late'), under, 4.5, `new look ${id}: overdue date on ${under}`);
  check(c('on-accent'), c('accent'), 4.5, `new look ${id}: primary button`);
  check(c('ok'), c('surface'), 4.5, `new look ${id}: status text`);
}

// Styles for shadow roots are added to every root, so each rule names its host, and the dark theme
// translates them like any sheet, so they hold tokens only
const shadowUi = fs.readFileSync(path.join(__dirname, '../src/content.js'), 'utf8').match(/const SHADOW_UI_CSS = `([\s\S]*?)`;/)[1];
for (const rule of shadowUi.trim().split(/\r?\n/)) {
  assert.match(rule.trim(), /^:host\(/);
  assert.doesNotMatch(rule, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
}

console.log(`All checks passed for ${themes.length} presets.`);

// Design-system links are plain text: a filled --ds-link-bg-color boxes every link
assert.doesNotMatch(css, /--ds-link-bg-color/);

// Your own accent colour: every hue stays readable on every preset (styles/accent.css)
const accentCss = fs.readFileSync(path.join(__dirname, '../src/styles/accent.css'), 'utf8').replace(/\r\n/g, '\n');
const accentBlock = (selector) => {
  const body = accentCss.split(`:is(:root, [data-tdm-swatch])${selector}[data-tdm-accent] {`)[1];
  assert.ok(body, `accent.css has no block ${selector}`);
  return Object.fromEntries([...body.split('}')[0].matchAll(/--tdm-([\w-]+): oklch\(([\d.]+) ([\d.]+) var\(--tdm-hue\)\)/g)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));
};
const oklch = (L, chroma, hue) => {
  const A = chroma * Math.cos((hue * Math.PI) / 180);
  const B = chroma * Math.sin((hue * Math.PI) / 180);
  const [x, y, z] = [[0.3963377774, 0.2158037573], [-0.1055613458, -0.0638541728], [-0.0894841775, -1.291485548]]
    .map(([p, q]) => (L + p * A + q * B) ** 3);
  return toHex([4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z].map(gamma));
};
for (const { id } of themes) {
  const theme = presetOf(id);
  const accent = accentBlock(id === 'high-contrast' || id === 'light-contrast' ? `[data-tdm="${id}"]` : isLight(id) ? '[data-tdm^="light-"]' : ['slate', 'nord'].includes(id) ? `[data-tdm="${id}"]` : '[data-tdm]');
  const min = id === 'high-contrast' || id === 'light-contrast' ? 7 : 4.5;
  for (let hue = 0; hue < 360; hue += 3) {
    const colour = (name) => oklch(...accent[name], hue);
    for (const surface of ['bg', 'surface', 'surface-2']) check(colour('accent'), theme[surface], min, `${id}: accent hue ${hue} on ${surface}`);
    for (const fill of ['accent', 'accent-hover']) check(theme['on-accent'], colour(fill), 4.5, `${id}: button text on ${fill} hue ${hue}`);
    check('#ffffff', colour('accent-strong'), 4.5, `${id}: white on accent-strong hue ${hue}`);
    check(theme.text, mix(colour('accent'), theme.surface, 24), 4.5, `${id}: selected row hue ${hue}`);
  }
}
console.log('Accent colours checked.');
