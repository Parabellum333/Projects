// YouTube Shorts Auto Scroller - Content Script

let isAutoScrolling = false;
let scrollInterval = 5000; // Default 5 seconds
let intervalId = null;
let floatingButton = null;

// Load saved settings from chrome.storage
function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['autoScrollEnabled', 'scrollInterval'], (result) => {
      isAutoScrolling = result.autoScrollEnabled || false;
      scrollInterval = result.scrollInterval || 5000;
      resolve(result);
    });
  });
}

// Save settings to chrome.storage
function saveSettings() {
  chrome.storage.sync.set({
    autoScrollEnabled: isAutoScrolling,
    scrollInterval: scrollInterval
  });
}

// Check if we're on a Shorts page
function isShortsPage() {
  return window.location.href.includes('/shorts/');
}

// Get the current video element container
function getShortsContainer() {
  const containers = document.querySelectorAll('ytd-reel-video-renderer');
  if (containers.length > 0) {
    return containers[0];
  }
  
  // Alternative selector for newer YouTube layouts
  const alternativeContainers = document.querySelectorAll('.reel-video-container');
  if (alternativeContainers.length > 0) {
    return alternativeContainers[0];
  }
  
  return null;
}

// Scroll to next Short
function scrollToNextShort() {
  if (!isShortsPage()) {
    return;
  }
  
  const currentContainer = getShortsContainer();
  if (!currentContainer) {
    console.log('Shorts container not found');
    return;
  }
  
  // Find the shorts feed element
  const shortsFeed = document.querySelector('ytd-app[ytd-page-manager_=""] ytd-watch-flexy') || 
                     document.querySelector('ytd-app') ||
                     document.querySelector('html');
  
  // Try different scrolling methods
  const videoElement = currentContainer.querySelector('video');
  if (videoElement) {
    // Method 1: Use keyboard event (most reliable)
    const arrowDownEvent = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      code: 'ArrowDown',
      keyCode: 40,
      bubbles: true,
      cancelable: true
    });
    document.dispatchEvent(arrowDownEvent);
    
    // Also try clicking and scrolling
    setTimeout(() => {
      window.scrollBy({
        top: window.innerHeight * 0.9,
        behavior: 'smooth'
      });
    }, 100);
  } else {
    // Method 2: Direct scroll
    window.scrollBy({
      top: window.innerHeight * 0.9,
      behavior: 'smooth'
    });
  }
  
  console.log('Scrolled to next Short');
}

// Start auto-scrolling
function startAutoScroll() {
  if (intervalId) {
    clearInterval(intervalId);
  }
  
  isAutoScrolling = true;
  saveSettings();
  updateFloatingButton();
  
  intervalId = setInterval(() => {
    if (isShortsPage() && isAutoScrolling) {
      scrollToNextShort();
    }
  }, scrollInterval);
  
  console.log(`Auto-scroll started with ${scrollInterval}ms interval`);
}

// Stop auto-scrolling
function stopAutoScroll() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  
  isAutoScrolling = false;
  saveSettings();
  updateFloatingButton();
  
  console.log('Auto-scroll stopped');
}

// Toggle auto-scrolling
function toggleAutoScroll() {
  if (isAutoScrolling) {
    stopAutoScroll();
  } else {
    startAutoScroll();
  }
}

// Create floating button
function createFloatingButton() {
  if (floatingButton) {
    return;
  }
  
  floatingButton = document.createElement('div');
  floatingButton.id = 'shorts-auto-scroll-btn';
  floatingButton.innerHTML = `
    <button id="shorts-scroll-toggle" title="Toggle Auto-Scroll">
      <span class="icon">▶</span>
    </button>
    <div class="settings-panel">
      <label>
        Interval (seconds):
        <input type="number" id="scroll-interval-input" min="3" max="10" value="${scrollInterval / 1000}">
      </label>
      <button id="scroll-interval-save">Save</button>
    </div>
  `;
  
  // Style the floating button
  Object.assign(floatingButton.style, {
    position: 'fixed',
    bottom: '100px',
    right: '20px',
    zIndex: '9999',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  });
  
  const toggleBtn = floatingButton.querySelector('#shorts-scroll-toggle');
  Object.assign(toggleBtn.style, {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: '#ff0000',
    color: 'white',
    fontSize: '20px',
    cursor: 'pointer',
    boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.3s ease'
  });
  
  toggleBtn.addEventListener('mouseenter', () => {
    toggleBtn.style.transform = 'scale(1.1)';
  });
  
  toggleBtn.addEventListener('mouseleave', () => {
    toggleBtn.style.transform = 'scale(1)';
  });
  
  toggleBtn.addEventListener('click', toggleAutoScroll);
  
  // Settings panel
  const settingsPanel = floatingButton.querySelector('.settings-panel');
  Object.assign(settingsPanel.style, {
    backgroundColor: 'rgba(0,0,0,0.9)',
    padding: '15px',
    borderRadius: '8px',
    display: 'none',
    flexDirection: 'column',
    gap: '10px',
    color: 'white',
    fontSize: '12px'
  });
  
  const intervalInput = floatingButton.querySelector('#scroll-interval-input');
  Object.assign(intervalInput.style, {
    width: '60px',
    padding: '5px',
    marginLeft: '10px',
    borderRadius: '4px',
    border: '1px solid #ccc'
  });
  
  const saveBtn = floatingButton.querySelector('#scroll-interval-save');
  Object.assign(saveBtn.style, {
    padding: '8px 15px',
    backgroundColor: '#3ea6ff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  });
  
  saveBtn.addEventListener('click', () => {
    const newInterval = parseInt(intervalInput.value) * 1000;
    if (newInterval >= 3000 && newInterval <= 10000) {
      scrollInterval = newInterval;
      saveSettings();
      
      if (isAutoScrolling) {
        startAutoScroll(); // Restart with new interval
      }
      
      alert(`Interval saved: ${intervalInput.value} seconds`);
    } else {
      alert('Please enter a value between 3 and 10 seconds');
    }
  });
  
  // Show/hide settings on right-click
  toggleBtn.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    settingsPanel.style.display = settingsPanel.style.display === 'flex' ? 'none' : 'flex';
  });
  
  // Make button draggable
  let isDragging = false;
  let startX, startY, initialX, initialY;
  
  toggleBtn.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // Only left click
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = floatingButton.getBoundingClientRect();
    initialX = rect.left;
    initialY = rect.top;
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    floatingButton.style.left = `${initialX + dx}px`;
    floatingButton.style.top = `${initialY + dy}px`;
    floatingButton.style.right = 'auto';
    floatingButton.style.bottom = 'auto';
  });
  
  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
  
  document.body.appendChild(floatingButton);
  updateFloatingButton();
}

// Update floating button appearance based on state
function updateFloatingButton() {
  if (!floatingButton) return;
  
  const icon = floatingButton.querySelector('.icon');
  const toggleBtn = floatingButton.querySelector('#shorts-scroll-toggle');
  
  if (isAutoScrolling) {
    icon.textContent = '⏸';
    toggleBtn.style.backgroundColor = '#ff6b6b';
    toggleBtn.title = 'Pause Auto-Scroll (Right-click for settings)';
  } else {
    icon.textContent = '▶';
    toggleBtn.style.backgroundColor = '#ff0000';
    toggleBtn.title = 'Start Auto-Scroll (Right-click for settings)';
  }
}

// Initialize when page loads
async function init() {
  await loadSettings();
  
  // Create floating button
  createFloatingButton();
  
  // Start auto-scroll if enabled in settings
  if (isAutoScrolling && isShortsPage()) {
    startAutoScroll();
  }
  
  // Monitor URL changes for SPA navigation
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      
      if (isShortsPage() && isAutoScrolling) {
        startAutoScroll();
      } else {
        stopAutoScroll();
      }
    }
  }).observe(document, { subtree: true, childList: true });
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Re-initialize button if removed (YouTube SPA)
setInterval(() => {
  if (!document.getElementById('shorts-auto-scroll-btn')) {
    createFloatingButton();
  }
}, 2000);
