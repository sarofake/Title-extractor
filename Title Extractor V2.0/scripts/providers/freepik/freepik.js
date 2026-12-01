console.log('[Title Extractor] Freepik/Magnific Provider Loaded');

function extractTitles() {
  const titles = [];
  const seen = new Set();

  const selectors = [
    'figure[data-cy="resource-thumbnail"] img',
    'a[href*="/free-photo/"] img',
    'a[href*="/free-vector/"] img',
    'a[href*="/premium-photo/"] img',
    'a[href*="/premium-vector/"] img'
  ];

  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    for (const el of elements) {
      const alt = el.getAttribute('alt');
      if (alt && alt.trim() && alt.trim().length > 15 && !seen.has(alt.trim())) {
        titles.push(alt.trim());
        seen.add(alt.trim());
      }
    }
  }

  console.log(`[Title Extractor] Found ${titles.length} titles on this page.`);
  return titles;
}

function sendTitles() {
  const titles = extractTitles();
  if (titles.length > 0) {
    chrome.runtime.sendMessage({ action: 'titlesExtracted', titles }).catch(() => {});
  } else {
    setTimeout(() => {
      const retry = extractTitles();
      if (retry.length > 0) {
        chrome.runtime.sendMessage({ action: 'titlesExtracted', titles: retry }).catch(() => {});
      }
    }, 2000);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'extractTitles') {
    const titles = extractTitles();
    sendResponse({ titles });
    chrome.runtime.sendMessage({ action: 'titlesExtracted', titles }).catch(() => {});
    return true;
  }
  if (message.action === 'scroll') {
    const dir = message.direction;
    if (dir === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (dir === 'pageup') {
      window.scrollBy({ top: -window.innerHeight * 0.9, behavior: 'smooth' });
    } else if (dir === 'pagedown') {
      window.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' });
    } else if (dir === 'end') {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  }
});

let observer = null;
let debounceTimer = null;
let retryCount = 0;

function setupObserver() {
  if (observer) observer.disconnect();
  observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      sendTitles();
    }, 800);
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: false });
}

function scheduleRetry() {
  if (retryCount < 5) {
    retryCount++;
    setTimeout(() => {
      const titles = extractTitles();
      if (titles.length > 0) {
        chrome.runtime.sendMessage({ action: 'titlesExtracted', titles }).catch(() => {});
      } else {
        scheduleRetry();
      }
    }, retryCount * 1500);
  }
}

if (document.body) {
  setupObserver();
  sendTitles();
  scheduleRetry();
} else {
  document.addEventListener('DOMContentLoaded', () => {
    setupObserver();
    sendTitles();
    scheduleRetry();
  });
}
