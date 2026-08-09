// Background service worker pentru gestionarea extensiei

// Ascultă instalarea extensiei
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Dark Mode Extension instalată:', details.reason);
  
  // Setează valorile implicite
  chrome.storage.local.set({
    darkModeEnabled: false,
    excludedSites: []
  });
});

// Gestionează clicurile pe iconiță (toggle rapid)
chrome.action.onClicked.addListener(async (tab) => {
  try {
    const result = await chrome.storage.local.get(['darkModeEnabled']);
    const newStatus = !result.darkModeEnabled;
    
    await chrome.storage.local.set({ darkModeEnabled: newStatus });
    
    // Trimite mesaj la content script
    await chrome.tabs.sendMessage(tab.id, {
      action: 'toggleDarkMode',
      enabled: newStatus
    });
  } catch (error) {
    console.error('Eroare la toggle dark mode:', error);
  }
});

// Gestionează mesajele de la popup sau content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSettings') {
    chrome.storage.local.get(['darkModeEnabled', 'excludedSites'])
      .then(result => {
        sendResponse({
          darkModeEnabled: result.darkModeEnabled || false,
          excludedSites: result.excludedSites || []
        });
      })
      .catch(error => {
        sendResponse({ error: error.message });
      });
    return true; // Indică că vom răspunde asincron
  } else if (request.action === 'saveSettings') {
    chrome.storage.local.set({
      darkModeEnabled: request.darkModeEnabled,
      excludedSites: request.excludedSites
    })
      .then(() => {
        sendResponse({ status: 'success' });
      })
      .catch(error => {
        sendResponse({ error: error.message });
      });
    return true;
  } else if (request.action === 'broadcastToTabs') {
    // Trimite un mesaj către toate tab-urile active
    chrome.tabs.query({})
      .then(tabs => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, request.message).catch(() => {});
        });
        sendResponse({ status: 'success' });
      })
      .catch(error => {
        sendResponse({ error: error.message });
      });
    return true;
  }
});
