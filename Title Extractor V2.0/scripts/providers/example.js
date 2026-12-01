// Example Title Provider Template
// Copy this file and rename to create a new site provider.
// Update the match pattern in manifest.json for your target site.

function extractTitles() {
  const titles = [];
  // TODO: Replace with your site-specific selector
  const elements = document.querySelectorAll('[data-title]');
  for (const el of elements) {
    const title = el.getAttribute('data-title');
    if (title && title.trim()) {
      titles.push(title.trim());
    }
  }
  return titles;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'extractTitles') {
    const titles = extractTitles();
    sendResponse({ titles });
    chrome.runtime.sendMessage({ action: 'titlesExtracted', titles }).catch(() => {});
    return true;
  }
});

// Uncomment to enable auto-detection of DOM changes:
// const observer = new MutationObserver(() => { /* throttled re-extract */ });
// observer.observe(document.body, { childList: true, subtree: true });
