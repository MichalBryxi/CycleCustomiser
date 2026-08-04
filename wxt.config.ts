import { existsSync } from 'node:fs';
import { platform } from 'node:os';

import { defineConfig } from 'wxt';

function getDefaultChromiumBinary() {
  if (process.env.CHROMIUM_BIN) {
    return process.env.CHROMIUM_BIN;
  }

  const candidates =
    platform() === 'darwin'
      ? ['/Applications/Chromium.app/Contents/MacOS/Chromium']
      : ['/usr/bin/chromium', '/usr/bin/chromium-browser'];

  return candidates.find((candidate) => existsSync(candidate));
}

const chromiumBinary = getDefaultChromiumBinary();

export default defineConfig({
  outDir: 'build',
  webExt: {
    startUrls: ['https://erp.app-room.ch'],
    chromiumArgs: ['--user-data-dir=.wxt/chrome-data'],
    binaries: chromiumBinary
      ? {
          chrome: chromiumBinary,
        }
      : undefined,
  },
  manifest: {
    name: 'Cycle Customiser',
    description: 'Customises the ERP interface with configurable workflow helpers.',
    homepage_url: 'https://github.com/MichalBryxi/cycle-customiser',
    permissions: ['storage', 'webNavigation', 'scripting'],
    host_permissions: ['https://erp.app-room.ch/*'],
    // The CUPS server address is user-configured per device (options page), so its
    // origin is requested at runtime via chrome.permissions.request() rather than
    // baked into host_permissions. These patterns just define the eligible superset.
    optional_host_permissions: ['http://*/*', 'https://*/*'],
    action: {
      default_title: 'Cycle Customiser',
      default_popup: 'popup.html',
    },
  },
});
