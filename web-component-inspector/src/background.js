/**
 * Web Component Inspector - Background Service Worker
 * Handles extension lifecycle and cross-tab communication
 */

// Load inspection history on startup
chrome.runtime.onInstalled.addListener(() => {
  console.log('[WCI] Extension installed');
  
  // Initialize storage
  chrome.storage.local.set({
    inspectionHistory: [],
    settings: {
      autoHighlight: true,
      maxHistoryItems: 50
    }
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getActiveTab':
      getActiveTab().then(sendResponse);
      return true;
    
    case 'injectScript':
      injectScript(request.tabId).then(sendResponse);
      return true;
    
    case 'saveToHistory':
      saveToHistory(request.item).then(sendResponse);
      return true;
    
    case 'getFromStorage':
      chrome.storage.local.get(request.keys).then(sendResponse);
      return true;
    
    case 'setInStorage':
      chrome.storage.local.set(request.data).then(sendResponse);
      return true;
  }
  return false;
});

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function injectScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/content.js']
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function saveToHistory(item) {
  try {
    const result = await chrome.storage.local.get(['inspectionHistory']);
    const history = result.inspectionHistory || [];
    
    history.unshift(item);
    
    // Limit history size
    const settings = await chrome.storage.local.get(['settings']);
    const maxItems = settings.settings?.maxHistoryItems || 50;
    
    if (history.length > maxItems) {
      history.pop();
    }
    
    await chrome.storage.local.set({ inspectionHistory: history });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  // Could clean up any tab-specific data here
  console.log(`[WCI] Tab ${tabId} closed`);
});
