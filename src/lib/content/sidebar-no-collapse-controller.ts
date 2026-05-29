import { injectStyle } from './inject-style';

const STYLE_ID = 'cycle-sidebar-no-collapse';

// Prevents the ERP from collapsing the sidebar content to width: 0.
// We intentionally omit the data-v-* scoped attribute the ERP uses — that
// attribute is a Vue build-time ID that changes whenever the component is
// recompiled. The stable class names are sufficient; !important handles
// specificity.
const CSS = `
  .sidebar-menu.collapsed .content {
    width: var(--sidebar-width, 248px) !important;
  }

  .main-content.collapsed-top {
    margin-left: var(--sidebar-width, 248px) !important;
  }

  .sidebar-menu.collapsed .content .top-part {
    transform: translate(0) !important;
    padding: 16px 15px 12px !important;
  }

  .sidebar-menu.collapsed .content .bottom-part {
    transform: translateY(0) !important;
  }

  .sidebar-menu.collapsed .content {
    padding-inline: 0px !important;
  }
`;

export class SidebarNoCollapseController {
  mount() {
    injectStyle(STYLE_ID, CSS);
  }
}
