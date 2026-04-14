import { defineConfig } from 'wxt';

export default defineConfig({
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
