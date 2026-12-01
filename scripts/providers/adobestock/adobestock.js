console.log('[Title Extractor] Adobe Stock Provider Loaded');

function extractTitles() {
  const titles = [];
  // Primary target: img.js-img-protect as specified in plan
  // Secondary: any img with alt in a search result or detail page
  const selectors = [
    'img.js-img-protect',
    '.js-img-protect img',
    'img[data-product-id]',
    '.search-result-cell img'
  ];
  
  const seen = new Set();
  
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    for (const el of elements) {
      const alt = el.getAttribute('alt') || el.getAttribute('title');
      if (alt && alt.trim() && !seen.has(alt.trim())) {
        const cleaned = alt.trim();
        titles.push(cleaned);
        seen.add(cleaned);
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

function setupObserver() {
  if (observer) observer.disconnect();
  observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(sendTitles, 500);
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

if (document.body) {
  setupObserver();
  sendTitles();
} else {
  document.addEventListener('DOMContentLoaded', () => {
    setupObserver();
    sendTitles();
  });
}
