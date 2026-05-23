import { injectStyle } from './inject-style';

const STYLE_ID = 'cycle-signature-flash-style';
const MANAGED_ATTRIBUTE = 'data-cycle-signature-highlight';

const KEYFRAMES = `
@keyframes cycle-signature-flash {
  0%, 100% {
    background-color: #dc3545;
    border-color: #dc3545;
    color: #fff;
    box-shadow: 0 0 6px 3px rgba(220, 53, 69, 0.7);
  }
  50% {
    background-color: #a71d2a;
    border-color: #a71d2a;
    color: #fff;
    box-shadow: 0 0 2px 0 rgba(220, 53, 69, 0.1);
  }
}
`;

export class UnterschriftHighlightController {
  apply(btn: HTMLButtonElement | null) {
    if (!btn || btn.hasAttribute(MANAGED_ATTRIBUTE)) {
      return;
    }

    injectStyle(STYLE_ID, KEYFRAMES);

    btn.setAttribute(MANAGED_ATTRIBUTE, 'true');
    btn.style.animation = 'cycle-signature-flash 1.5s ease-in-out infinite';
  }
}
