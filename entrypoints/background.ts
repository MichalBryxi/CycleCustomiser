import { defineBackground } from '#imports';
import { storage } from 'wxt/utils/storage';
import { CUPS_PRINT_JOBS, handleCupsPrintNavigation } from '../src/lib/cups-print-jobs';
import { STORAGE_KEY } from '../src/lib/content/registration-to-rental-automation';
import { randomTheme } from '../src/lib/themes';

const RESULT_URL_FILTER = {
  url: [{ pathEquals: '/customer_registration/result', hostEquals: 'erp.app-room.ch' }],
} as const;

const CUPS_PRINT_URL_FILTER = {
  url: CUPS_PRINT_JOBS.map((job) => ({
    hostEquals: job.hostEquals,
    pathEquals: job.pathEquals,
    queryContains: job.queryContains,
  })),
} as const;

export default defineBackground({
  type: 'module',
  main() {
    // Redirect from the customer-registration result page to the rental page.
    // Done in background because wxt:locationchange does not fire for this
    // Angular SPA navigation. Two listeners are needed:
    //   onCompleted        — full HTTP page load (form POSTed to server)
    //   onHistoryStateUpdated — SPA pushState navigation (Angular router)
    const handleResultPage = async (details: chrome.webNavigation.WebNavigationFramedCallbackDetails) => {
      const state = await storage.getItem(STORAGE_KEY);
      if (!state) {
        return;
      }
      await chrome.tabs.update(details.tabId, { url: 'https://erp.app-room.ch/rental/rent' });
    };

    chrome.webNavigation.onCompleted.addListener(handleResultPage, RESULT_URL_FILTER);
    chrome.webNavigation.onHistoryStateUpdated.addListener(handleResultPage, RESULT_URL_FILTER);

    // Auto-print klebetiketten/auftrag/kassenbon PDFs to a local CUPS printer. The
    // PDF still loads normally in the tab via Chrome's built-in viewer; this fires a
    // second, independent fetch + IPP submission in the background. See CUPS_PRINT_JOBS.
    //
    // Both events are needed. URLs that answer with an HTML wrapper page (Auftrag)
    // reach onCompleted, but URLs that answer with the PDF itself (Kassenbon) are
    // handed to Chrome's PDF viewer and only reliably reach onCommitted.
    // handleCupsPrintNavigation() de-duplicates the overlap.
    const handleCupsPrintPage = (details: chrome.webNavigation.WebNavigationFramedCallbackDetails) =>
      void handleCupsPrintNavigation(details.url);

    chrome.webNavigation.onCommitted.addListener(handleCupsPrintPage, CUPS_PRINT_URL_FILTER);
    chrome.webNavigation.onCompleted.addListener(handleCupsPrintPage, CUPS_PRINT_URL_FILTER);

    const setSessionAccessLevel = () =>
      chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });

    // Give everyone a random theme the first time (new install, or the update that
    // introduced themes). Once a theme is stored — randomly or picked by the user — keep it.
    const assignTheme = async () => {
      if ((await storage.getItem('local:theme')) === null) {
        await storage.setItem('local:theme', randomTheme());
      }
    };

    chrome.runtime.onInstalled.addListener(() => {
      void setSessionAccessLevel();
      void assignTheme();
    });
    chrome.runtime.onStartup.addListener(() => { void setSessionAccessLevel(); });
    void setSessionAccessLevel();

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      void (async () => {
        const { isSavePrintJobMessage, savePrintJobFromBackground } = await import('../src/lib/print-job');
        if (isSavePrintJobMessage(message)) {
          await savePrintJobFromBackground(message.payload);
          sendResponse({ ok: true });
          return;
        }

        sendResponse(undefined);
      })();

      return true;
    });

  },
});
