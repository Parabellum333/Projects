// Background service worker pentru extensia Chrome

// Creare meniu contextual la instalare
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "rewriteText",
    title: "Rescrie textul",
    contexts: ["selection"]
  });
});

// Ascultă click-ul pe meniul contextual
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "rewriteText" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      action: "rewriteSelectedText",
      selectedText: info.selectionText
    });
  }
});

// Mesaje de la content script sau popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getAPIKey") {
    chrome.storage.local.get(['openaiApiKey', 'backendUrl'], (result) => {
      sendResponse({
        apiKey: result.openaiApiKey || '',
        backendUrl: result.backendUrl || 'http://localhost:3000'
      });
    });
    return true; // Pentru răspuns asincron
  }

  if (request.action === "saveSettings") {
    chrome.storage.local.set({
      openaiApiKey: request.apiKey,
      backendUrl: request.backendUrl
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === "rewriteText") {
    // Trimite cererea către backend
    fetch(request.backendUrl + '/api/rewrite', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${request.apiKey}`
      },
      body: JSON.stringify({
        text: request.text,
        styles: ['shorter', 'formal', 'persuasive']
      })
    })
    .then(response => response.json())
    .then(data => {
      sendResponse({ success: true, data: data });
    })
    .catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Pentru răspuns asincron
  }
});
