document.addEventListener('DOMContentLoaded', () => {
  const openBtn = document.getElementById('openSidePanel');
  const standaloneBtn = document.getElementById('standaloneMode');

  if (!openBtn || !standaloneBtn) {
    console.error('[Title Extractor] Popup buttons not found');
    return;
  }

  openBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) {
        console.warn('[Title Extractor] No active tab found');
        return;
      }
      await chrome.sidePanel.open({ windowId: tab.windowId });
      window.close();
    } catch (err) {
      console.error('[Title Extractor] Failed to open side panel:', err);
    }
  });

  standaloneBtn.addEventListener('click', async () => {
    try {
      await chrome.storage.local.set({ standaloneMode: true, extractionActive: false });
      await chrome.windows.create({
        url: 'sidepanel/sidepanel.html',
        type: 'popup',
        width: 420,
        height: 620
      });
      window.close();
    } catch (err) {
      console.error('[Title Extractor] Failed to open standalone window:', err);
    }
  });
});
