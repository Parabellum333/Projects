// Popup script for YouTube Shorts Auto Scroller

let isAutoScrolling = false;
let scrollInterval = 5000;

// DOM elements
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');
const intervalInput = document.getElementById('interval-input');
const toggleBtn = document.getElementById('toggle-btn');
const saveBtn = document.getElementById('save-btn');

// Load settings from chrome.storage
function loadSettings() {
  chrome.storage.sync.get(['autoScrollEnabled', 'scrollInterval'], (result) => {
    isAutoScrolling = result.autoScrollEnabled || false;
    scrollInterval = result.scrollInterval || 5000;
    
    // Update UI
    intervalInput.value = scrollInterval / 1000;
    updateStatusUI();
  });
}

// Save settings to chrome.storage
function saveSettings() {
  chrome.storage.sync.set({
    autoScrollEnabled: isAutoScrolling,
    scrollInterval: scrollInterval
  }, () => {
    console.log('Settings saved');
  });
}

// Update status UI
function updateStatusUI() {
  if (isAutoScrolling) {
    statusIndicator.className = 'status-indicator active';
    statusText.textContent = 'Auto-Scroll Active';
    toggleBtn.textContent = 'Stop Auto-Scroll';
    toggleBtn.style.backgroundColor = '#f87171';
  } else {
    statusIndicator.className = 'status-indicator inactive';
    statusText.textContent = 'Auto-Scroll Inactive';
    toggleBtn.textContent = 'Start Auto-Scroll';
    toggleBtn.style.backgroundColor = '#ff0000';
  }
}

// Toggle auto-scroll
function toggleAutoScroll() {
  isAutoScrolling = !isAutoScrolling;
  saveSettings();
  updateStatusUI();
  
  // Send message to content script
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'toggleAutoScroll',
        enabled: isAutoScrolling,
        interval: scrollInterval
      });
    }
  });
}

// Save interval setting
function saveInterval() {
  const newInterval = parseInt(intervalInput.value) * 1000;
  
  if (newInterval >= 3000 && newInterval <= 10000) {
    scrollInterval = newInterval;
    saveSettings();
    
    // Send message to content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'updateInterval',
          interval: scrollInterval
        });
      }
    });
    
    alert('Settings saved successfully!');
  } else {
    alert('Please enter a value between 3 and 10 seconds');
    intervalInput.value = scrollInterval / 1000;
  }
}

// Event listeners
toggleBtn.addEventListener('click', toggleAutoScroll);
saveBtn.addEventListener('click', saveInterval);

// Initialize
loadSettings();
