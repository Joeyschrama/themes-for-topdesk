/*
 * Draws the store screenshots and promo tiles into screenshots/store/.
 *
 *   node tools/store-images.js
 *
 * Needs Playwright with Chromium (npm i --no-save playwright && npx playwright install chromium).
 * The extension itself has no dependencies.
 *
 * Every TOPdesk picture comes from docs/images, which shows made-up data only, and the popup is the
 * real src/popup rendered with stand-in browser APIs. Retake the captures there, then run this again.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'screenshots', 'store');
const themes = require('../src/themes.js');
const dark = themes.filter(({ id }) => !id.startsWith('light-')).length;
const light = themes.length - dark;

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const count = (n) => WORDS[n] || String(n);
const themeLine = light ? `${count(dark)} dark and ${count(light).toLowerCase()} light themes` : `${count(dark)} themes`;

const dataUrl = (file, type = 'image/png') =>
  `data:${type};base64,${fs.readFileSync(path.join(ROOT, file)).toString('base64')}`;
const icon = dataUrl('icons/icon.svg', 'image/svg+xml');

const BASE = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { overflow: hidden; color: #eef2f8; font-family: "Segoe UI Variable Display", "Segoe UI", Inter, "Helvetica Neue", Arial, sans-serif;
         background: radial-gradient(120% 90% at 85% 0%, #1d2b45 0%, #111722 55%, #0c1017 100%); }
  h1 { font-weight: 700; letter-spacing: -0.02em; }
  p { color: #a9b6c9; }
`;

const page = (width, height, css, body) => ({
  width,
  height,
  html: `<!doctype html><meta charset="utf-8"><style>${BASE}body{width:${width}px;height:${height}px}${css}</style><body>${body}</body>`
});

const footnote = '<small>Unofficial community project. All names and data shown are made up.</small>';
const header = (title, text) => `<header><h1>${title}</h1><p>${text}</p></header>${footnote}`;
const SHOT = `
  header { padding: 36px 48px 0; text-align: center; }
  h1 { font-size: 42px; line-height: 1.15; }
  p { margin-top: 8px; font-size: 19px; }
  small { position: absolute; left: 0; right: 0; bottom: 13px; text-align: center; font-size: 12px; color: #6f7d92; }
  .window { position: absolute; left: 48px; top: 164px; width: 1184px; border: 1px solid #3b4862; border-radius: 14px; overflow: hidden;
            background: #1b2333; box-shadow: 0 34px 70px rgba(0, 0, 0, 0.6), 0 0 120px rgba(76, 154, 255, 0.16); }
  .bar { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 14px; }
  .bar i { width: 11px; height: 11px; border-radius: 50%; background: #4a5772; }
  .bar span { margin: 0 auto; padding: 4px 90px; border-radius: 7px; background: #121826; font-size: 12px; color: #93a1ba; transform: translateX(-26px); }
  .view { position: relative; }
  .view img { display: block; width: 100%; }
  .view .over { position: absolute; inset: 0; }
  .view b { position: absolute; bottom: 26px; padding: 10px 22px; border-radius: 999px; font-size: 17px; box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45); }
`;
const frame = (content) =>
  `<div class="window"><div class="bar"><i></i><i></i><i></i><span>yourcompany.topdesk.net</span></div><div class="view">${content}</div></div>`;
const img = (file, extra = '') => `<img src="${dataUrl(file)}" ${extra}>`;
const capture = (file, title, text) => page(1280, 800, SHOT, `${header(title, text)}${frame(img(file))}`);

// Enlarged pieces of the list, laid over the empty preview panes underneath it
const zoom = (file, position, [x, y, width, height], scale = 1.2) =>
  `<div class="zoom" style="${position};width:${width * scale}px;height:${height * scale}px"><img src="${dataUrl(file)}"
    style="width:${1568 * scale}px;margin:${-y * scale}px 0 0 ${-x * scale}px"></div>`;
const list = (file, title, text) => page(1280, 800, SHOT + `
  .zoom { position: absolute; top: 527px; overflow: hidden; border: 2px solid #4c9aff; border-radius: 14px; box-shadow: 0 26px 50px rgba(0, 0, 0, 0.6); }
  .zoom img { display: block; max-width: none; }
`, `${header(title, text)}${frame(img(file))}${zoom(file, 'left:92px', [178, 105, 440, 166])}${zoom(file, 'right:92px', [948, 105, 406, 166])}`);

// Standard TOPdesk on the left of a slanted line, the extension on the right
const compare = (before, after) => `${img(before)}
  ${img(after, 'class="over" style="clip-path:polygon(57% 0,100% 0,100% 100%,43% 100%)"')}
  <svg class="over" viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"><line x1="57" y1="0" x2="43" y2="100" stroke="#4c9aff" stroke-width="4" vector-effect="non-scaling-stroke"/></svg>
  <b style="left:22%;background:#fff;color:#16202e">Standard TOPdesk</b><b style="right:14%;background:#4c9aff;color:#08111f">With the extension</b>`;
const beforeAfter = (kind) => compare(`docs/images/compare/${kind}-before.png`, `docs/images/compare/${kind}-after.png`);

// An extension page as it looks with the given settings, as an image
async function extensionPage(browser, file, ready, settings, width = 340) {
  const context = await browser.newContext({ viewport: { width, height: 600 }, deviceScaleFactor: 2, colorScheme: 'dark', locale: 'en-GB' });
  const messages = require('../_locales/en/messages.json');
  await context.addInitScript(([stored, words, version]) => {
    window.chrome = {
      i18n: {
        getMessage: (key, values = []) => {
          const entry = words[key];
          if (!entry) return '';
          const named = (name) => entry.placeholders[name.toLowerCase()].content;
          return entry.message.replace(/\$(\w+)\$/g, (_, name) => named(name)).replace(/\$(\d)/g, (_, n) => values[n - 1] ?? '');
        }
      },
      storage: {
        sync: { get: async (defaults) => ({ ...defaults, ...stored }), set: async () => {} },
        local: { get: async (defaults) => defaults, set: async () => {} }
      },
      commands: { getAll: async () => [{ name: 'toggle-dark-mode', shortcut: 'Alt+Shift+D' }] },
      tabs: { query: async () => [{ url: 'https://example.topdesk.net/tas/secure/' }] },
      permissions: { contains: async () => true },
      runtime: { getManifest: () => ({ version }) }
    };
  }, [settings, messages, require('../manifest.json').version]);
  const tab = await context.newPage();
  await tab.goto(pathToFileURL(path.join(ROOT, file)).href);
  await tab.waitForSelector(ready, { state: 'attached' });
  await tab.evaluate(() => document.fonts.ready);
  const png = await tab.locator('body').screenshot();
  await context.close();
  return `data:image/png;base64,${png.toString('base64')}`;
}

const popup = (browser, settings) => extensionPage(browser, 'src/popup/popup.html', 'footer[data-state]', settings);

async function settingsShot(browser) {
  // The schedule stays off, so the picture does not depend on when it is drawn
  const settings = { accent: 280 };
  const src = await extensionPage(browser, 'src/options/options.html', '#hue', settings, 560);
  const css = `${SHOT}
    header { position: absolute; left: 80px; top: 230px; width: 500px; padding: 0; }
    p { line-height: 1.5; }
    .shot { position: absolute; right: 96px; top: 40px; height: 716px; border: 1px solid #38445a; border-radius: 14px; box-shadow: 0 30px 60px rgba(0, 0, 0, 0.55); }
  `;
  return page(1280, 800, css, `${header('Make it yours',
    'Your own accent colour, a day and night schedule, a theme per site, and a backup of your settings.')}
    <img class="shot" src="${src}">`);
}

async function popupShot(browser) {
  const popups = [await popup(browser, { theme: 'slate' })];
  if (light) popups.push(await popup(browser, { enabled: false, lightTheme: themes[dark].id }));
  const css = `${SHOT}
    .popups { position: absolute; left: 0; right: 0; top: 160px; bottom: 44px; display: flex; justify-content: center; gap: 72px; }
    .popups img { align-self: center; max-height: 100%; border: 1px solid #38445a; border-radius: 14px; box-shadow: 0 30px 60px rgba(0, 0, 0, 0.55); }
  `;
  return page(1280, 800, css, `${header(themeLine, 'Pick one from the toolbar. It applies at once, in every open tab.')}
    <div class="popups">${popups.map((src) => `<img src="${src}">`).join('')}</div>`);
}

// The presets' own background and accent colours, read from tokens.css
function swatches() {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
  const block = (id) => css.split(`[data-tdm${id ? `="${id}"` : ''}] {`)[1].split('}')[0];
  const value = (id, name) =>
    (block(id).match(new RegExp(`--tdm-${name}: (#[0-9a-f]{6})`)) || block('').match(new RegExp(`--tdm-${name}: (#[0-9a-f]{6})`)))[1];
  return themes
    .map(({ id }) => {
      const preset = id === 'slate' ? '' : id;
      return `<i style="background:linear-gradient(135deg, ${value(preset, 'surface')} 50%, ${value(preset, 'accent')} 50%)"></i>`;
    })
    .join('');
}

function tile(width, height, scale) {
  const css = `
    body { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: ${16 * scale}px; text-align: center; }
    .title { display: flex; align-items: center; gap: ${14 * scale}px; }
    .title img { width: ${52 * scale}px; height: ${52 * scale}px; }
    h1 { font-size: ${30 * scale}px; }
    p { font-size: ${16 * scale}px; }
    .swatches { display: flex; flex-wrap: wrap; justify-content: center; gap: ${8 * scale}px; max-width: ${dark * 30 * scale}px; margin-top: ${8 * scale}px; }
    i { background-origin: border-box !important; width: ${22 * scale}px; height: ${22 * scale}px; border-radius: 50%; border: ${scale}px solid rgba(255, 255, 255, 0.28); }
  `;
  return page(width, height, css, `<div class="title"><img src="${icon}"><h1>Themes for TOPdesk</h1></div>
    <p>Dark mode, light themes and more. Unofficial.</p><div class="swatches">${swatches()}</div>`);
}

// node tools/store-images.js --readme also redraws the popup and settings pictures of the README
async function readmeImages(browser) {
  const pictures = {
    popup: await popup(browser, { theme: 'slate' }),
    settings: await extensionPage(browser, 'src/options/options.html', '#hue', { accent: 280 }, 560)
  };
  for (const [name, src] of Object.entries(pictures)) {
    fs.writeFileSync(path.join(ROOT, 'docs/images', `${name}.png`), Buffer.from(src.split(',')[1], 'base64'));
  }
  const context = await browser.newContext({ viewport: { width: 1568, height: 698 } });
  const tab = await context.newPage();
  for (const kind of ['card', 'list']) {
    const css = `.view { position: relative; } .view img { display: block; width: 100%; } .over { position: absolute; inset: 0; }
      b { position: absolute; bottom: 34px; padding: 14px 30px; border-radius: 999px; font-size: 24px; box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45); }`;
    await tab.setContent(page(1568, 698, css, `<div class="view">${beforeAfter(kind)}</div>`).html);
    await tab.screenshot({ path: path.join(ROOT, 'docs/images', `before-after-${kind}.png`) });
  }
  await context.close();
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--lang=en-GB'] });
  const images = {
    '01-incident-card': capture('docs/images/incident-card.png', 'TOPdesk, easy on the eyes',
      'A calm dark theme, down to cards, editors and incoming e-mail.'),
    '02-incident-list': list('docs/images/incident-list.png', 'Nothing important gets lost',
      'Overdue calls and status colours stay recognisable.'),
    '03-before-after': page(1280, 800, SHOT, `${header('Before and after',
      'The same ticket, the same layout. Only easier to look at.')}${frame(beforeAfter('card'))}`),
    '04-themes': await popupShot(browser),
    '05-new-look': list('docs/images/new-look-list.png', 'A new look, if you want one',
      'An optional cleaner design (beta) that also works without dark mode.'),
    '06-settings': await settingsShot(browser),
    'promo-tile-440x280': tile(440, 280, 1),
    'edge-promo-1400x560': tile(1400, 560, 2.4),
    'edge-logo-300': { ...page(300, 300, 'body{background:none}img{width:300px;height:300px;display:block}', `<img src="${icon}">`), transparent: true }
  };

  const context = await browser.newContext();
  const tab = await context.newPage();
  for (const [name, { width, height, html, transparent }] of Object.entries(images)) {
    await tab.setViewportSize({ width, height });
    await tab.setContent(html);
    await tab.screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: Boolean(transparent) });
    console.log(`screenshots/store/${name}.png  ${width}x${height}`);
  }
  if (process.argv.includes('--readme')) await readmeImages(browser);
  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
