import { defineConfig } from 'wxt';

export default defineConfig({
  webExt: {
    binaries: process.env.CHROMIUM_BIN
      ? {
          chromium: process.env.CHROMIUM_BIN,
        }
      : undefined,
  },
  manifest: {
    name: 'Cycle Customiser',
    description: 'Enhances the ERP rental page with configurable workflow helpers.',
    permissions: ['storage'],
    host_permissions: ['https://erp.app-room.ch/rental/*'],
    action: {
      default_title: 'Cycle Customiser',
      default_popup: 'popup.html',
    },
  },
});
