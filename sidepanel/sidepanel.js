let titles = [];
let extractionActive = false;
let duplicateToggle = false;
let currentTabId = null;

const powerSwitch = document.getElementById('powerSwitch');
const duplicateToggleEl = document.getElementById('duplicateToggle');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const titleBox = document.getElementById('titleBox');
const totalCount = document.getElementById('totalCount');
const spinner = document.getElementById('spinner');
const forceBtn = document.getElementById('forceBtn');
const homeBtn = document.getElementById('homeBtn');
const pageUpBtn = document.getElementById('pageUpBtn');
const pageDownBtn = document.getElementById('pageDownBtn');
const endBtn = document.getElementById('endBtn');

async function init() {
  const data = await chrome.storage.local.get([
    'extractionActive', 'duplicateToggle', 'standaloneMode', 'titles'
  ]);

  if (data.standaloneMode) {
    extractionActive = false;
    await chrome.storage.local.set({ extractionActive: false, standaloneMode: false });
  } else if (data.extractionActive) {
    extractionActive = true;
  }

  if (data.duplicateToggle === undefined) {
    await chrome.storage.local.set({ duplicateToggle: true });
  }
  duplicateToggle = data.duplicateToggle !== false;
  titles = data.titles || [];

  powerSwitch.checked = extractionActive;
  duplicateToggleEl.checked = duplicateToggle;
  syncUI();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) currentTabId = tab.id;

  if (extractionActive && currentTabId) {
    requestExtraction();
  }
}

powerSwitch.addEventListener('change', async () => {
  extractionActive = powerSwitch.checked;
  await chrome.storage.local.set({ extractionActive });
  if (extractionActive) {
    duplicateToggle = true;
    duplicateToggleEl.checked = true;
    await chrome.storage.local.set({ duplicateToggle: true });
  }
  syncUI();
  if (extractionActive && currentTabId) {
    await chrome.tabs.reload(currentTabId);
    setTimeout(() => requestExtraction(), 500);
  }
});

duplicateToggleEl.addEventListener('change', async () => {
  duplicateToggle = duplicateToggleEl.checked;
  await chrome.storage.local.set({ duplicateToggle });
  if (duplicateToggle) {
    const unique = [...new Set(titles)];
    if (unique.length !== titles.length) {
      titles = unique;
      await chrome.storage.local.set({ titles });
      syncUI();
    }
  }
});

homeBtn.addEventListener('click', () => scrollTab('home'));
pageUpBtn.addEventListener('click', () => scrollTab('pageup'));
pageDownBtn.addEventListener('click', () => scrollTab('pagedown'));
endBtn.addEventListener('click', () => scrollTab('end'));

forceBtn.addEventListener('click', async () => {
  if (currentTabId) {
    await chrome.tabs.reload(currentTabId);
  }
});

copyBtn.addEventListener('click', async () => {
  if (!titles.length) return;
  await navigator.clipboard.writeText(titles.join('\n'));
  copyBtn.textContent = 'Copied!';
  copyBtn.classList.add('copied');
  setTimeout(() => {
    copyBtn.textContent = 'Copy';
    copyBtn.classList.remove('copied');
  }, 2000);
});

clearBtn.addEventListener('click', async () => {
  titles = [];
  await chrome.storage.local.set({ titles });
  syncUI();
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.action === 'titlesExtracted' && extractionActive) {
    const newTitles = message.titles || [];
    for (const title of newTitles) {
      if (duplicateToggle && titles.includes(title)) continue;
      titles.push(title);
    }
    chrome.storage.local.set({ titles });
    syncUI();
  }
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  currentTabId = activeInfo.tabId;
  if (extractionActive) {
    setTimeout(() => requestExtraction(), 300);
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (tabId === currentTabId && changeInfo.status === 'complete' && extractionActive) {
    setTimeout(() => requestExtraction(), 500);
  }
});

async function scrollTab(direction) {
  if (!currentTabId) return;
  try {
    await chrome.tabs.sendMessage(currentTabId, { action: 'scroll', direction });
  } catch {
    console.log('Content script not available for scrolling');
  }
}

async function requestExtraction() {
  if (!currentTabId) return;
  try {
    await chrome.tabs.sendMessage(currentTabId, { action: 'extractTitles' });
  } catch {
    console.log('Content script not available on this page');
  }
}

function syncUI() {
  spinner.classList.toggle('active', extractionActive);
  if (titles.length === 0) {
    titleBox.innerHTML = '<span class="empty-placeholder">Extracted titles will appear here...</span>';
  } else {
    titleBox.innerHTML = titles.map((t, i) =>
      `<span class="num">${i + 1}.</span> ${escapeHtml(t)}`
    ).join('\n');
  }
  totalCount.textContent = titles.length;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

window.addEventListener('beforeunload', async () => {
  await chrome.storage.local.set({ extractionActive: false });
});

init();
