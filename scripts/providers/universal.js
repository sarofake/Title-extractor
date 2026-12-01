// Title Extractor V3.0 — Universal microstock provider
// One content script for every supported market.
// Strategy: 1) site-specific selectors for the current host, in order
//           2) a generic fallback that works on almost any stock site
//              (result images wrapped in links / figures, using alt text)
// Titles are cleaned and de-duplicated here, and again in the side panel.
(function () {
  'use strict';
  if (window.__titleExtractorUniversalLoaded) return;
  window.__titleExtractorUniversalLoaded = true;

  const PROVIDERS = {
    'adobe.com':       { name: 'Adobe Stock', minLength: 3, selectors: ['img.js-img-protect', '.js-img-protect img', 'img[data-product-id]', '.search-result-cell img', 'a[href*="/stock/"] img[alt]', 'a[href*="/images/"] img[alt]'] },
    'stock.adobe.com': { name: 'Adobe Stock', minLength: 3, selectors: ['img.js-img-protect', '.js-img-protect img', 'img[data-product-id]', '.search-result-cell img'] },
    'freepik.com':     { name: 'Freepik', minLength: 15, selectors: ['figure[data-cy="resource-thumbnail"] img', 'a[href*="/free-photo/"] img', 'a[href*="/free-vector/"] img', 'a[href*="/premium-photo/"] img', 'a[href*="/premium-vector/"] img', 'a[href*="/photo/"] img'] },
    'magnific.com':    { name: 'Magnific', minLength: 15, selectors: ['figure[data-cy="resource-thumbnail"] img', 'a[href*="/photo/"] img', 'img[alt]'] },
    'shutterstock.com':{ name: 'Shutterstock', minLength: 3, selectors: ['a[href*="/image-photo/"] img[alt]', 'a[href*="/image-vector/"] img[alt]', 'a[href*="/image-illustration/"] img[alt]', 'a[href*="/editorial/"] img[alt]', '[data-testid="asset-grid"] img[alt]', 'img[alt][src*="shutterstock"]'] },
    'istockphoto.com': { name: 'iStock', minLength: 3, selectors: ['a[href*="/photo/"] img[alt]', 'a[href*="/illustrations/"] img[alt]', 'a[href*="/vector/"] img[alt]', 'article img[alt]', 'figure img[alt]'] },
    'gettyimages.com': { name: 'Getty Images', minLength: 3, selectors: ['a[href*="/detail/"] img[alt]', 'a[href*="/photos/"] img[alt]', 'figure img[alt]', 'article img[alt]'] },
    'gettyimages.co.uk':{ name: 'Getty Images', minLength: 3, selectors: ['a[href*="/detail/"] img[alt]', 'figure img[alt]'] },
    'dreamstime.com':  { name: 'Dreamstime', minLength: 3, selectors: ['a[href*="stock-photo"] img[alt]', 'a[href*="stock-images"] img[alt]', '.thumbnails img[alt]', 'td.thumbnail img[alt]', 'img[alt][title]'] },
    'depositphotos.com':{ name: 'Depositphotos', minLength: 3, selectors: ['a[href*="/stock-photo/"] img[alt]', 'a[href*="/stock-photos/"] img[alt]', 'a[href*="/vector-images/"] img[alt]', '.search-result img[alt]', 'figure img[alt]'] },
    '123rf.com':       { name: '123RF', minLength: 3, selectors: ['a[href*="/photo_"] img[alt]', 'a[href*="/stock-photo/"] img[alt]', '.thumbnail img[alt]', 'img[alt][id*="comp"]'] },
    'bigstockphoto.com':{ name: 'Bigstock', minLength: 3, selectors: ['a[href*="/stock-image/"] img[alt]', 'a[href*="/stock-vector/"] img[alt]', '.search-results img[alt]', 'figure img[alt]'] },
    'pixabay.com':     { name: 'Pixabay', minLength: 3, selectors: ['a[href*="/photos/"] img[alt]', 'a[href*="/illustrations/"] img[alt]', 'a[href*="/vectors/"] img[alt]', 'a[href*="/gifs/"] img[alt]', 'figure img[alt]'] },
    'unsplash.com':    { name: 'Unsplash', minLength: 3, selectors: ['a[href*="/photos/"] img[alt]', 'figure img[alt]'] },
    'pexels.com':      { name: 'Pexels', minLength: 3, selectors: ['a[href*="/photo/"] img[alt]', 'article img[alt]', 'img[alt]'] },
    'canva.com':       { name: 'Canva', minLength: 3, selectors: ['a[href*="/templates/"] img[alt]', 'a[href*="/design/"] img[alt]', 'img[alt]'] },
    'alamy.com':       { name: 'Alamy', minLength: 3, selectors: ['a[href*="/stock-photo/"] img[alt]', 'a[href*="/image/"] img[alt]', '.stock-item img[alt]', 'figure img[alt]'] },
    'pond5.com':       { name: 'Pond5', minLength: 3, selectors: ['a[href*="/stock-images/photos/"] img[alt]', 'a[href*="/stock-images/illustrations/"] img[alt]', '.search-result img[alt]', 'img[alt]'] },
    'vecteezy.com':    { name: 'Vecteezy', minLength: 3, selectors: ['a[href*="/photo/"] img[alt]', 'a[href*="/vector-art/"] img[alt]', 'a[href*="/png/"] img[alt]', 'figure img[alt]'] },
    'elements.envato.com':{ name: 'Envato Elements', minLength: 3, selectors: ['a[href*="/stock-image/"] img[alt]', 'a[href*="/photos/"] img[alt]', 'a[href*="/graphics/"] img[alt]', 'img[alt]'] },
    'envato.com':      { name: 'Envato', minLength: 3, selectors: ['a[href*="/stock-image/"] img[alt]', 'img[alt]'] },
    'storyblocks.com': { name: 'Storyblocks', minLength: 3, selectors: ['a[href*="/stock/"] img[alt]', 'img[alt]'] },
    'motionarray.com': { name: 'Motion Array', minLength: 3, selectors: ['a[href*="/stock-photos/"] img[alt]', 'img[alt]'] },
    'artgrid.io':      { name: 'Artgrid', minLength: 3, selectors: ['img[alt]'] },
    'stocksy.com':     { name: 'Stocksy', minLength: 3, selectors: ['a[href*="/photo/"] img[alt]', 'img[alt]'] },
  };

  const GENERIC_SELECTORS = [
    'figure img[alt]',
    'a[href*="/photo"] img[alt]', 'a[href*="/image"] img[alt]',
    'a[href*="/stock"] img[alt]', 'a[href*="/vector"] img[alt]',
    'a[href*="/illustration"] img[alt]', 'a[href*="/templates/"] img[alt]',
    'img[alt]'
  ];

  const DENY = [
    /logo/i, /avatar/i, /\bicon\b/i, /placeholder/i, /blank\.gif/i,
    /^free download$/i, /^download$/i, /^search$/i, /^sign (in|up)$/i,
    /\.(jpg|jpeg|png|gif|svg|webp)$/i, /^(image|photo|picture|untitled)$/i,
    /cookie/i, /^advertisement$/i
  ];

  function providerForHost(host) {
    if (PROVIDERS[host]) return PROVIDERS[host];
    for (const key of Object.keys(PROVIDERS)) {
      if (host === key || host.endsWith('.' + key)) return PROVIDERS[key];
    }
    return { name: host, minLength: 8, selectors: [] };
  }

  const provider = providerForHost(location.hostname);
  console.log('[Title Extractor] Provider loaded:', provider.name, location.hostname);

  function clean(raw) {
    if (!raw) return '';
    let t = String(raw).replace(/\s+/g, ' ').trim();
    // Strip common site suffixes stock sites append to alt text
    t = t.replace(/\s*[-–|]\s*(stock photo|stock image|stock photography|royalty[-\s]free image).*$/i, '').trim();
    return t;
  }

  function isUsable(title) {
    if (!title || title.length < provider.minLength) return false;
    if (title.length > 300) return false;
    return !DENY.some(re => re.test(title));
  }

  function titlesFrom(elements, seen, out) {
    for (const el of elements) {
      const raw = el.getAttribute && (el.getAttribute('alt') || el.getAttribute('title') || el.getAttribute('data-title'));
      const t = clean(raw);
      if (isUsable(t) && !seen.has(t)) { seen.add(t); out.push(t); }
    }
  }

  function extractTitles() {
    const seen = new Set(); const out = [];
    for (const sel of provider.selectors) {
      try { titlesFrom(document.querySelectorAll(sel), seen, out); } catch (e) { /* bad selector */ }
    }
    // Generic fallback only adds value on detail/search grids; keep it, dedup handles repeats
    for (const sel of GENERIC_SELECTORS) {
      try { titlesFrom(document.querySelectorAll(sel), seen, out); } catch (e) {}
    }
    // Detail-page fallback: the page's own main heading is the asset title
    if (out.length === 0) {
      const h1 = document.querySelector('h1');
      const t = clean(h1 && h1.textContent);
      if (isUsable(t)) out.push(t);
    }
    console.log(`[Title Extractor] ${provider.name}: found ${out.length} titles`);
    return out;
  }

  function sendTitles() {
    const titles = extractTitles();
    if (titles.length) chrome.runtime.sendMessage({ action: 'titlesExtracted', titles, source: provider.name }).catch(() => {});
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'extractTitles') {
      const titles = extractTitles();
      sendResponse({ titles, source: provider.name });
      if (titles.length) chrome.runtime.sendMessage({ action: 'titlesExtracted', titles, source: provider.name }).catch(() => {});
      return true;
    }
    if (message.action === 'scroll') {
      const d = message.direction;
      if (d === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (d === 'pageup') window.scrollBy({ top: -window.innerHeight * 0.9, behavior: 'smooth' });
      else if (d === 'pagedown') window.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' });
      else if (d === 'end') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  });

  let observer = null, debounce = null, retries = 0;
  function setupObserver() {
    if (observer) observer.disconnect();
    observer = new MutationObserver(() => { clearTimeout(debounce); debounce = setTimeout(sendTitles, 800); });
    if (document.body) observer.observe(document.body, { childList: true, subtree: true });
  }
  function scheduleRetry() {
    if (retries >= 5) return;
    retries++;
    setTimeout(() => { const t = extractTitles(); if (t.length) sendTitles(); else scheduleRetry(); }, retries * 1500);
  }
  function start() { setupObserver(); sendTitles(); scheduleRetry(); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
