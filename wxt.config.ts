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
  // Offset from WXT's default 3000 so the dev server does not collide with the
  // other projects in this workspace.
  dev: {
    server: {
      port: 3040,
    },
  },
  webExt: {
    startUrls: ['https://erp.app-room.ch'],
    chromiumArgs: [
      '--user-data-dir=.wxt/chrome-data',
      // `pnpm dev:screenshots` sets CDP_PORT so screenshots/run.sh can attach to this
      // browser (logged-in profile + dev extension) via the Chrome DevTools Protocol.
      ...(process.env.CDP_PORT ? [`--remote-debugging-port=${process.env.CDP_PORT}`] : []),
    ],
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
    permissions: ['storage', 'webNavigation'],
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
