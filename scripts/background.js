chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    extractionActive: false,
    duplicateToggle: false,
    standaloneMode: false,
    titles: []
  });
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.action === 'titlesExtracted') {
    chrome.runtime.sendMessage(message).catch(() => {});
  }
});
