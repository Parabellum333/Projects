// Popup script for SEO Evaluator Extension

document.addEventListener('DOMContentLoaded', () => {
  checkBackendStatus();
  
  document.getElementById('open-sidebar').addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch (error) {
      console.error('Failed to open sidebar:', error);
      // Fallback: send message to content script to show sidebar
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'showSidebar' });
      });
    }
  });
  
  document.getElementById('analyze-page').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'performAnalysis' });
    });
  });
});

async function checkBackendStatus() {
  const statusElement = document.getElementById('backend-status');
  
  try {
    const response = await fetch('http://localhost:3001/api/health');
    if (response.ok) {
      statusElement.innerHTML = '<span class="status-indicator status-active"></span> Conectat';
    } else {
      throw new Error('Backend unavailable');
    }
  } catch (error) {
    statusElement.innerHTML = '<span class="status-indicator status-inactive"></span> Offline (mod local)';
  }
}
