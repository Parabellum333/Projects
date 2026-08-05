// Content script for YouTube Integrator extension

let settings = {};
let autoScrollInterval = null;

// Initialize
async function init() {
  console.log('YouTube Integrator: Initializing...');
  
  // Get settings from background script
  const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
  settings = response.settings || {};
  
  console.log('YouTube Integrator: Settings loaded', settings);
  
  // Apply features based on settings
  applyFeatures();
}

// Apply all enabled features
function applyFeatures() {
  if (settings.enableSponsorBlock) {
    initSponsorBlock();
  }
  
  if (settings.enableDeArrow) {
    initDeArrow();
  }
  
  if (settings.enableShortsKiller) {
    initShortsKiller();
  }
  
  if (settings.enableAutoScroll) {
    initAutoScroll();
  }
  
  if (settings.enableDFTube) {
    initDFTube();
  }
  
  initEnhancer();
  initOtherTube();
}

// Feature 1: SponsorBlock - Skip sponsored segments
async function initSponsorBlock() {
  console.log('YouTube Integrator: SponsorBlock enabled');
  
  const videoId = getVideoId();
  if (!videoId) return;
  
  try {
    const response = await chrome.runtime.sendMessage({ 
      action: 'getSponsorSegments', 
      videoId 
    });
    
    if (response.success && response.segments.length > 0) {
      skipSponsors(response.segments);
    }
  } catch (error) {
    console.error('YouTube Integrator: SponsorBlock error', error);
  }
}

function skipSponsors(segments) {
  const video = document.querySelector('video');
  if (!video) {
    setTimeout(() => skipSponsors(segments), 500);
    return;
  }
  
  video.addEventListener('timeupdate', () => {
    const currentTime = video.currentTime;
    
    for (const segment of segments) {
      if (currentTime >= segment.startTime && currentTime < segment.endTime) {
        console.log('YouTube Integrator: Skipping sponsor segment');
        video.currentTime = segment.endTime;
        
        // Show skip notification
        showNotification(`Skipped ${segment.category}`);
        break;
      }
    }
  });
}

// Feature 2: DeArrow - Replace clickbait titles
async function initDeArrow() {
  console.log('YouTube Integrator: DeArrow enabled');
  
  const videoId = getVideoId();
  if (!videoId) return;
  
  try {
    const response = await chrome.runtime.sendMessage({ 
      action: 'getDeArrowTitle', 
      videoId 
    });
    
    if (response.success && response.title) {
      const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer');
      if (titleElement) {
        titleElement.textContent = response.title;
      }
    }
  } catch (error) {
    console.error('YouTube Integrator: DeArrow error', error);
  }
}

// Feature 3: Shorts Killer - Block all Shorts
function initShortsKiller() {
  console.log('YouTube Integrator: Shorts Killer enabled');
  
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (isShort(node)) {
          node.remove();
        }
      });
    });
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
  
  // Remove existing shorts
  document.querySelectorAll('ytd-reel-video-renderer, ytd-short-shelf-renderer').forEach(el => {
    el.remove();
  });
}

function isShort(node) {
  if (!node.tagName) return false;
  return node.tagName === 'YTD-REEL-VIDEO-RENDERER' || 
         node.tagName === 'YTD-SHORT-SHELF-RENDERER' ||
         (node.classList && node.classList.contains('shorts'));
}

// Feature 4: AutoScroll for Shorts
function initAutoScroll() {
  console.log('YouTube Integrator: AutoScroll enabled');
  
  const interval = (settings.autoScrollInterval || 5) * 1000;
  
  autoScrollInterval = setInterval(() => {
    if (isOnShorts()) {
      const nextButton = document.querySelector('button.ytd-arrow-control[aria-label*="Next"]');
      if (nextButton) {
        nextButton.click();
      }
    }
  }, interval);
}

function isOnShorts() {
  return window.location.pathname.includes('/shorts/');
}

// Feature 5: DF Tube - Distraction Free
function initDFTube() {
  console.log('YouTube Integrator: DF Tube enabled');
  
  hideElement('#related');
  hideElement('#comments');
  hideElement('#playlist');
  hideElement('.ytd-merch-shelf-renderer');
  hideElement('ytd-compact-promoted-video-renderer');
}

function hideElement(selector) {
  const element = document.querySelector(selector);
  if (element) {
    element.style.display = 'none';
  }
}

// Feature 6: Enhancer - Advanced controls
function initEnhancer() {
  console.log('YouTube Integrator: Enhancer enabled');
  
  const video = document.querySelector('video');
  if (!video) return;
  
  // Set playback speed
  if (settings.playbackSpeed && settings.playbackSpeed !== 1) {
    video.playbackRate = settings.playbackSpeed;
  }
  
  // Volume boost
  if (settings.volumeBoost) {
    video.style.setProperty('--volume-boost', '1.5');
  }
  
  // Keyboard shortcuts
  document.addEventListener('keydown', handleKeyboardShortcuts);
}

function handleKeyboardShortcuts(e) {
  // S - Toggle speed
  if (e.key === 's' && !e.target.matches('input, textarea')) {
    const video = document.querySelector('video');
    if (video) {
      video.playbackRate = video.playbackRate === 1 ? 2 : 1;
      showNotification(`Speed: ${video.playbackRate}x`);
    }
  }
}

// Feature 7: OtherTube - Anonymous recommendations
function initOtherTube() {
  console.log('YouTube Integrator: OtherTube ready');
  // Recommendations shown in popup
}

// Helper: Get current video ID
function getVideoId() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('v');
}

// Helper: Show notification
function showNotification(message) {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 10px 20px;
    border-radius: 4px;
    z-index: 9999;
    animation: fadeInOut 3s forwards;
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => notification.remove(), 3000);
}

// Listen for URL changes
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    console.log('YouTube Integrator: URL changed, reinitializing...');
    setTimeout(init, 1000);
  }
}).observe(document, { subtree: true, childList: true });

// Initialize on load
init();
