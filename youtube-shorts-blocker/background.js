// Background script pentru redirecționarea URL-urilor /shorts/

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!changeInfo.url) return;
  
  // Verificăm dacă URL-ul conține /shorts/
  const shortsMatch = changeInfo.url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/);
  
  if (shortsMatch) {
    const videoId = shortsMatch[1];
    const newUrl = `https://www.youtube.com/watch?v=${videoId}`;
    
    // Redirecționăm către pagina normală de vizionare
    chrome.tabs.update(tabId, { url: newUrl });
  }
});

// Gestionăm și navigarea directă
chrome.webNavigation?.onBeforeNavigate?.addListener((details) => {
  if (details.frameId !== 0) return;
  
  const shortsMatch = details.url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/);
  
  if (shortsMatch) {
    const videoId = shortsMatch[1];
    const newUrl = `https://www.youtube.com/watch?v=${videoId}`;
    
    chrome.tabs.update(details.tabId, { url: newUrl });
  }
});

// Listener pentru mesaje de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getBlockedStatus') {
    chrome.storage.sync.get(['shortsBlocked'], (result) => {
      sendResponse({ blocked: result.shortsBlocked !== false });
    });
    return true; // Pentru răspuns asincron
  }
  
  if (request.action === 'setBlockedStatus') {
    chrome.storage.sync.set({ shortsBlocked: request.blocked }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
