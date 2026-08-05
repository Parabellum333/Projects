// Background service worker for YouTube Integrator extension

const API_BASE_URL = 'http://localhost:3000/api';

// Default settings
const defaultSettings = {
  enableSponsorBlock: true,
  enableDeArrow: false,
  enableShortsKiller: false,
  enableAutoScroll: false,
  enableDFTube: false,
  autoScrollInterval: 5,
  sponsorCategories: ['sponsor', 'selfpromo', 'interaction'],
  videoQuality: 'auto',
  playbackSpeed: 1.0,
  volumeBoost: false
};

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('YouTube Integrator installed');
  
  // Set default settings
  chrome.storage.sync.set(defaultSettings, () => {
    console.log('Default settings initialized');
  });
});

// Listen for messages from content script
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
        
      case 'getSponsorSegments':
        const segments = await getSponsorSegments(request.videoId);
        sendResponse({ success: true, segments });
        break;
        
      case 'getVideoSummary':
        const summary = await getVideoSummary(request.videoId);
        sendResponse({ success: true, summary });
        break;
        
      case 'analyzeSEO':
        const analysis = await analyzeSEO(request.videoId);
        sendResponse({ success: true, analysis });
        break;
        
      case 'getDeArrowTitle':
        const title = await getDeArrowTitle(request.videoId);
        sendResponse({ success: true, title });
        break;
        
      case 'getRecommendations':
        const recommendations = await getRecommendations();
        sendResponse({ success: true, recommendations });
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

async function getSponsorSegments(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/sponsorblock/segments/${videoId}`);
    const data = await response.json();
    return data.segments || [];
  } catch (error) {
    console.error('Error fetching sponsor segments:', error);
    return [];
  }
}

async function getVideoSummary(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/summary/${videoId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId })
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching summary:', error);
    return null;
  }
}

async function analyzeSEO(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/seo/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId })
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error analyzing SEO:', error);
    return null;
  }
}

async function getDeArrowTitle(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/dearrow/${videoId}`);
    const data = await response.json();
    return data.communityTitle || null;
  } catch (error) {
    console.error('Error fetching DeArrow title:', error);
    return null;
  }
}

async function getRecommendations() {
  try {
    const response = await fetch(`${API_BASE_URL}/othertube/anonymous`);
    const data = await response.json();
    return data.recommendations || [];
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    return [];
  }
}

// Periodic tasks
setInterval(async () => {
  // Could sync settings or perform other periodic tasks
  console.log('Background task running');
}, 3600000); // Every hour
