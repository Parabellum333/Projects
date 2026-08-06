// Background service worker for YouTube AI Summarizer extension

const API_BASE_URL = 'http://localhost:3000/api';

// Default settings
const defaultSettings = {
  enableSidebar: true,
  autoSummarize: false,
  summaryLanguage: 'en'
};

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('YouTube AI Summarizer installed');
  
  // Set default settings
  chrome.storage.sync.set(defaultSettings, () => {
    console.log('Default settings initialized');
  });
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Keep message channel open for async response
});

async function handleMessage(request, sender, sendResponse) {
  try {
    switch (request.action) {
      case 'getSettings':
        const settings = await getSettings();
        sendResponse({ success: true, settings });
        break;
        
      case 'updateSettings':
        await chrome.storage.sync.set(request.settings);
        sendResponse({ success: true });
        break;
        
      case 'getVideoSummary':
        const summary = await getVideoSummary(request.videoId);
        sendResponse({ success: true, summary });
        break;
        
      case 'getCurrentVideoId':
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs[0]?.url) {
          const urlParams = new URLSearchParams(new URL(tabs[0].url).search);
          const videoId = urlParams.get('v');
          sendResponse({ success: true, videoId });
        } else {
          sendResponse({ success: false, error: 'No YouTube video found' });
        }
        break;
        
      case 'saveToHistory':
        const saved = await saveToHistory(request.videoId, request.summary);
        sendResponse({ success: saved });
        break;
        
      case 'getHistory':
        const history = await getHistory();
        sendResponse({ success: true, history });
        break;
        
      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }
  } catch (error) {
    console.error('Error handling message:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(null, (items) => {
      resolve({ ...defaultSettings, ...items });
    });
  });
}

async function getVideoSummary(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/summary/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ videoId })
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching summary:', error);
    return null;
  }
}

async function saveToHistory(videoId, summary) {
  try {
    // Summary is already saved in database when generated
    // This stores it in Chrome storage for offline access
    const history = await getHistory();
    const newEntry = {
      videoId,
      summary: summary.summary,
      keyPoints: summary.keyPoints,
      timestamp: new Date().toISOString()
    };
    
    // Add to beginning of array, keep max 50 entries
    history.unshift(newEntry);
    if (history.length > 50) history.pop();
    
    await chrome.storage.local.set({ summaryHistory: history });
    return true;
  } catch (error) {
    console.error('Error saving to history:', error);
    return false;
  }
}

async function getHistory() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['summaryHistory'], (result) => {
      resolve(result.summaryHistory || []);
    });
  });
}

// Periodic cleanup - remove old history entries older than 30 days
setInterval(async () => {
  const history = await getHistory();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const filteredHistory = history.filter(entry => 
    new Date(entry.timestamp) > thirtyDaysAgo
  );
  
  if (filteredHistory.length !== history.length) {
    await chrome.storage.local.set({ summaryHistory: filteredHistory });
    console.log('Cleaned up old history entries');
  }
}, 86400000); // Run daily
