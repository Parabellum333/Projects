// Content script for YouTube AI Summarizer extension
// Minimal content script - sidebar handles the main functionality

let settings = {};

// Initialize
async function init() {
  console.log('YouTube AI Summarizer: Initializing...');
  
  // Get settings from background script
  const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
  settings = response.settings || {};
  
  console.log('YouTube AI Summarizer: Settings loaded', settings);
}

// Helper: Get current video ID
function getVideoId() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('v');
}

// Listen for URL changes (for SPA navigation)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    console.log('YouTube AI Summarizer: URL changed, reinitializing...');
    setTimeout(init, 1000);
  }
}).observe(document, { subtree: true, childList: true });

// Initialize on load
init();
