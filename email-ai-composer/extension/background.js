// Background service worker for Email AI Composer extension

const API_BASE_URL = 'http://localhost:3000/api';

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateEmail') {
    generateEmail(request.data)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'saveToHistory') {
    saveToHistory(request.data)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'getHistory') {
    getHistory()
      .then(history => sendResponse({ success: true, data: history }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'clearHistory') {
    clearHistory()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function generateEmail(data) {
  try {
    const response = await fetch(`${API_BASE_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to generate email');
    }

    return await response.json();
  } catch (error) {
    console.error('Error generating email:', error);
    throw error;
  }
}

async function saveToHistory(data) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['history'], (result) => {
      const history = result.history || [];
      const newEntry = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...data
      };
      
      // Keep only last 50 entries
      history.unshift(newEntry);
      if (history.length > 50) {
        history.splice(50);
      }

      chrome.storage.local.set({ history }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getHistory() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['history'], (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result.history || []);
      }
    });
  });
}

async function clearHistory() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(['history'], () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}
