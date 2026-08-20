// Background service worker pentru extensie

// Ascultă instalarea extensiei
chrome.runtime.onInstalled.addListener((details) => {
  console.log('YouTube Focus Mode installed:', details.reason);
  
  // Setează valoarea default în storage
  chrome.storage.sync.set({ focusModeEnabled: true }, () => {
    console.log('Focus mode enabled by default');
  });
});

// Gestionează mesajele de la content script sau popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getFocusModeStatus') {
    chrome.storage.sync.get(['focusModeEnabled'], (result) => {
      sendResponse({ enabled: result.focusModeEnabled !== false });
    });
    return true; // Pentru răspuns asincron
  }
});
