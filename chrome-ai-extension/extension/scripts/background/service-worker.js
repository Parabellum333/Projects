// Service Worker - Background script for Chrome Extension
import { initializeContextMenu, handleContextMenuClick } from './context-menu.js';
import { setupTabManager } from './tab-manager.js';
import { setupPriceTracker } from './price-tracker.js';
import { setupMeetingRecorder } from './meeting-recorder.js';

// Initialize extension
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  // Set default settings
  chrome.storage.local.set({
    darkModeEnabled: false,
    adBlockEnabled: true,
    grammarCheckEnabled: true,
    apiBaseUrl: 'http://localhost:3000'
  });
  
  // Create context menus
  initializeContextMenu();
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);
  
  switch (message.action) {
    case 'getPageContent':
      handleGetPageContent(sender.tab.id, sendResponse);
      return true;
      
    case 'summarizePage':
      handleSummarizePage(message.text, sendResponse);
      return true;
      
    case 'checkGrammar':
      handleCheckGrammar(message.text, sendResponse);
      return true;
      
    case 'rewriteText':
      handleRewriteText(message.text, message.style, sendResponse);
      return true;
      
    case 'getSEOMetrics':
      handleGetSEOMetrics(message.url, sendResponse);
      return true;
      
    case 'saveSession':
      handleSaveSession(message.name, message.tabs, sendResponse);
      return true;
      
    case 'restoreSession':
      handleRestoreSession(message.sessionId, sendResponse);
      return true;
      
    case 'toggleDarkMode':
      handleToggleDarkMode(message.enabled, sendResponse);
      return true;
      
    case 'addToPriceTracker':
      handleAddToPriceTracker(message.product, sendResponse);
      return true;
      
    default:
      console.warn('Unknown message action:', message.action);
  }
});

// Handle page content retrieval
async function handleGetPageContent(tabId, sendResponse) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => document.body.innerText
    });
    
    sendResponse({ success: true, content: results[0]?.result || '' });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle page summarization
async function handleSummarizePage(text, sendResponse) {
  try {
    const settings = await chrome.storage.local.get('apiBaseUrl');
    const response = await fetch(`${settings.apiBaseUrl}/api/ai/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, maxLength: 300 })
    });
    
    const data = await response.json();
    sendResponse({ success: true, summary: data.summary });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle grammar check
async function handleCheckGrammar(text, sendResponse) {
  try {
    const settings = await chrome.storage.local.get('apiBaseUrl');
    const response = await fetch(`${settings.apiBaseUrl}/api/ai/grammar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle text rewriting
async function handleRewriteText(text, style, sendResponse) {
  try {
    const settings = await chrome.storage.local.get('apiBaseUrl');
    const response = await fetch(`${settings.apiBaseUrl}/api/ai/rewrite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, style })
    });
    
    const data = await response.json();
    sendResponse({ success: true, rewritten: data.rewritten });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle SEO metrics
async function handleGetSEOMetrics(url, sendResponse) {
  try {
    const settings = await chrome.storage.local.get('apiBaseUrl');
    const response = await fetch(`${settings.apiBaseUrl}/api/seo/metrics?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle session save
async function handleSaveSession(name, tabs, sendResponse) {
  try {
    const userId = await getUserId();
    const settings = await chrome.storage.local.get('apiBaseUrl');
    
    const response = await fetch(`${settings.apiBaseUrl}/api/tabs/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, name, tabs })
    });
    
    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle session restore
async function handleRestoreSession(sessionId, sendResponse) {
  try {
    const settings = await chrome.storage.local.get('apiBaseUrl');
    const response = await fetch(`${settings.apiBaseUrl}/api/tabs/${sessionId}`);
    const data = await response.json();
    
    if (data.session && data.session.tabs) {
      for (const tab of data.session.tabs) {
        await chrome.tabs.create({ url: tab.url, active: false });
      }
      sendResponse({ success: true });
    } else {
      sendResponse({ success: false, error: 'No tabs in session' });
    }
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle dark mode toggle
async function handleToggleDarkMode(enabled, sendResponse) {
  try {
    await chrome.storage.local.set({ darkModeEnabled: enabled });
    
    // Notify all tabs
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, { 
          action: 'toggleDarkMode', 
          enabled 
        });
      } catch (e) {
        // Tab might not have content script loaded
      }
    }
    
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle adding product to price tracker
async function handleAddToPriceTracker(product, sendResponse) {
  try {
    const userId = await getUserId();
    const settings = await chrome.storage.local.get('apiBaseUrl');
    
    const response = await fetch(`${settings.apiBaseUrl}/api/prices/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...product })
    });
    
    const data = await response.json();
    sendResponse(data);
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Helper function to get user ID
async function getUserId() {
  const auth = await chrome.storage.local.get('authToken');
  if (auth.authToken) {
    try {
      const settings = await chrome.storage.local.get('apiBaseUrl');
      const response = await fetch(`${settings.apiBaseUrl}/api/users/profile`, {
        headers: { 'Authorization': `Bearer ${auth.authToken}` }
      });
      const data = await response.json();
      return data.user?.id;
    } catch (e) {
      console.error('Error getting user ID:', e);
    }
  }
  return null;
}

// Setup alarms for periodic tasks
chrome.alarms.create('checkPrices', { periodInMinutes: 30 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPrices') {
    checkPriceUpdates();
  }
});

async function checkPriceUpdates() {
  // Implement price checking logic
  console.log('Checking price updates...');
}

// Import other modules
import('./context-menu.js');
import('./tab-manager.js');
import('./price-tracker.js');
import('./meeting-recorder.js');
