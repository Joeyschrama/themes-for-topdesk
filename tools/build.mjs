// Makes one folder per kind of release in dist/. Only the manifest differs.
//   chromium       Chrome, Edge and Brave
//   firefox        signed by Mozilla, installed from GitHub, updates itself from there
//   firefox-store  uploaded by hand to addons.mozilla.org, which updates it itself
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'https://github.com/Joeyschrama/themes-for-topdesk';
const FILES = ['_locales', 'src', 'icons', 'LICENSE'];

// Mozilla accepts each version number once, for GitHub and the store together, so the store package
// gets this number behind it (1.6.1.1). Raise it to upload again; back to 1 for a new version.
const STORE_BUILD = 1;

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const { version } = manifest;
const { gecko } = manifest.browser_specific_settings;

function chromium({ browser_specific_settings, background: { scripts, ...background }, ...m }) {
  return { ...m, background };
}

function firefoxStore({ minimum_chrome_version, background: { service_worker, ...background }, ...m }) {
  return { ...m, version: `${version}.${STORE_BUILD}`, background };
}

// The store refuses an update_url; without one, the GitHub version would never update.
function firefox(m) {
  const update_url = `${REPO}/releases/latest/download/firefox-updates.json`;
  return { ...firefoxStore(m), version, browser_specific_settings: { gecko: { ...gecko, update_url } } };
}

fs.rmSync(dist, { recursive: true, force: true });
for (const [name, content] of Object.entries({
  chromium: chromium(manifest),
  firefox: firefox(manifest),
  'firefox-store': firefoxStore(manifest),
})) {
  const dir = path.join(dist, name);
  for (const file of FILES) fs.cpSync(path.join(root, file), path.join(dir, file), { recursive: true });
  fs.writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(content, null, 2)}\n`);
}

// Tells installed Firefox copies where the newest signed version is.
fs.writeFileSync(path.join(dist, 'firefox-updates.json'), `${JSON.stringify({
  addons: {
    [gecko.id]: {
      updates: [{
        version,
        update_link: `${REPO}/releases/download/v${version}/themes-for-topdesk-v${version}-firefox.xpi`,
        applications: { gecko: { strict_min_version: gecko.strict_min_version } },
      }],
    },
  },
}, null, 2)}\n`);
console.log(`built ${version}: dist/chromium, dist/firefox, dist/firefox-store`);
