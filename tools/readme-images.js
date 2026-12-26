/*
 * Draws the README pictures: the banner, the animation through all themes, one card per theme
 * and the close-ups. Writes WebP files into docs/images/.
 *
 *   node tools/readme-images.js
 *
 * Needs Playwright with Chromium and ffmpeg with libwebp. The extension itself has no dependencies.
 *
 * The TOPdesk pictures in docs/images/themes-src were captured on a live TOPdesk with every
 * name, call and text replaced by made-up data first.
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'images');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-'));
const messages = require('../_locales/en/messages.json');
const themes = require('../src/themes.js');

// 'light-paper' -> 'theme_light_paper', as in _locales
const name = (id) => messages[`theme_${id.replaceAll('-', '_')}`].message;
const all = [
  ...themes.map(({ id }) => ({ id, name: name(id), kind: id.startsWith('light-') ? 'light' : 'dark' })),
  { id: 'standard', name: 'TOPdesk', kind: 'original' }
];

const url = (file) => {
  const type = { png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' }[file.split('.').pop()];
  return `data:${type};base64,${fs.readFileSync(path.join(ROOT, file)).toString('base64')}`;
};
const theme = (id) => url(`docs/images/themes-src/${id}.jpg`);

const BASE = `* { box-sizing: border-box; margin: 0; padding: 0; }
  body { overflow: hidden; background: transparent; font-family: "Inter Display", Inter, "Segoe UI", system-ui, sans-serif; }`;

// A part of a picture: [x, y, width] of the source, shown in a box of the given size
const crop = (src, [x, y, width], box, height, extra = '') => {
  const scale = box / width;
  return `<div style="width:${box}px;height:${height}px;overflow:hidden;${extra}">
    <img src="${src}" style="display:block;transform-origin:0 0;transform:scale(${scale}) translate(${-x}px,${-y}px)"></div>`;
};

function banner() {
  const windows = [
    ['standard', 'left:700px;top:64px;width:600px;transform:rotate(-2deg)'],
    ['light-sage', 'left:626px;top:158px;width:600px;transform:rotate(-2deg)'],
    ['slate', 'left:540px;top:264px;width:640px;transform:rotate(-2deg)']
  ]
    .map(([id, place]) => `<img class="window" src="${theme(id)}" style="${place}">`)
    .join('');
  const dots = themes
    .map(({ id }) => `<i class="${id}"></i>`)
    .join('');
  const colours = ['#4c9aff', '#78a9f0', '#10131a', '#88c0d0', '#e3a44f', '#4ac78f', '#b48cff', '#67dbff',
    '#8f4d10', '#d9dce1', '#24587e', '#245c3c', '#a22c55', '#5b36a8', '#ffffff'];
  return {
    width: 1200,
    height: 570,
    html: `<style>${BASE}
      body { position: relative; width: 1200px; height: 570px; border-radius: 22px; color: #fff;
             background: radial-gradient(90% 110% at 78% 18%, #25427a 0%, #152445 42%, #0b1120 100%); }
      .glow { position: absolute; left: 610px; top: 30px; width: 420px; height: 420px; border-radius: 50%;
              background: linear-gradient(160deg, #ffd37a, #ff9f5a 40%, #6a5cff 100%); opacity: .55; filter: blur(2px); }
      .window { position: absolute; display: block; border-radius: 10px; border: 1px solid rgba(255,255,255,.22);
                box-shadow: 0 26px 60px rgba(0,0,0,.55); }
      .text { position: absolute; left: 58px; top: 112px; }
      .icon { width: 82px; height: 82px; display: block; }
      h1 { margin-top: 30px; font-size: 68px; line-height: 1.02; letter-spacing: -.035em; font-weight: 800; }
      p { margin-top: 20px; font-size: 22px; line-height: 1.45; color: #c8d5ec; }
      .dots { display: flex; flex-wrap: wrap; gap: 9px; width: 440px; margin-top: 30px; }
      i { width: 19px; height: 19px; border-radius: 50%; border: 1px solid rgba(255,255,255,.45); }
      ${themes.map(({ id }, n) => `i.${id}{background:${colours[n]}}`).join('')}
      </style>
      <div class="glow"></div>${windows}
      <div class="text"><img class="icon" src="${url('icons/icon.svg')}">
        <h1>Themes for<br>TOPdesk</h1>
        <p>Dark mode, light themes and more.<br>Fifteen themes, easy on the eyes.</p>
        <div class="dots">${dots}</div></div>`
  };
}

const frame = ({ id, name: label }) => ({
  width: 1200,
  height: 534,
  html: `<style>${BASE} body { position: relative; width: 1200px; height: 534px; }
    img { display: block; width: 1200px; }
    b { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); white-space: nowrap; padding: 11px 26px;
        border-radius: 99px; background: rgba(11,17,32,.92); color: #fff; font-size: 21px; font-weight: 700;
        border: 1px solid rgba(255,255,255,.28); box-shadow: 0 10px 28px rgba(0,0,0,.4); }</style>
    <img src="${theme(id)}"><b>${id === 'standard' ? 'Standard TOPdesk' : label}</b>`
});

const card = ({ id }) => ({
  width: 640,
  height: 360,
  html: `<style>${BASE}</style>${crop(theme(id), [0, 0, 920], 640, 360, 'border-radius:12px')}`
});

function close() {
  const panel = (src, part) => crop(src, part, 388, 390, 'border-radius:16px');
  return {
    width: 1200,
    height: 390,
    html: `<style>${BASE} body { display: flex; justify-content: space-between; width: 1200px; height: 390px; }</style>
      ${panel(url('docs/images/incident-card-espresso.png'), [580, 140, 560])}
      ${panel(theme('midnight'), [138, 40, 470])}
      ${panel(theme('light-rose'), [1180, 40, 390])}`
  };
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ deviceScaleFactor: 2 });
  const tab = await context.newPage();

  async function draw({ width, height, html }, file) {
    await tab.setViewportSize({ width, height });
    await tab.setContent(`<!doctype html><meta charset="utf-8">${html}`);
    await tab.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
    await tab.screenshot({ path: file, omitBackground: true });
  }
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);
  async function webp(picture, target, width) {
    const png = path.join(TMP, `${path.basename(target)}.png`);
    await draw(picture, png);
    ffmpeg('-i', png, '-vf', `scale=${width}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', '88', path.join(OUT, target));
    console.log(`docs/images/${target}`);
  }

  fs.mkdirSync(path.join(OUT, 'themes'), { recursive: true });
  await webp(banner(), 'banner.webp', 2400);
  await webp(close(), 'close.webp', 2400);
  for (const item of all) await webp(card(item), `themes/${item.id}.webp`, 960);

  // The animation: standard TOPdesk first, then every theme
  const order = [all[all.length - 1], ...all.slice(0, -1)];
  const list = [];
  for (const [n, item] of order.entries()) {
    const png = path.join(TMP, `frame-${String(n).padStart(2, '0')}.png`);
    await draw(frame(item), png);
    list.push(`file '${png}'`, `duration ${n === 0 ? 2 : 1.3}`);
  }
  fs.writeFileSync(path.join(TMP, 'frames.txt'), list.join('\n'));
  ffmpeg('-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'frames.txt'), '-vf', 'scale=1200:-1:flags=lanczos',
    '-c:v', 'libwebp_anim', '-quality', '86', '-loop', '0', '-fps_mode', 'vfr', path.join(OUT, 'all-themes.webp'));
  console.log('docs/images/all-themes.webp');

  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
