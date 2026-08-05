// Background service worker for TikTok Ad Spy & Trend Alerts

const API_BASE_URL = 'http://localhost:3000/api/adspy';

// Install handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('TikTok Ad Spy extension installed');
  
  // Set default settings
  chrome.storage.local.set({
    adCollectionEnabled: true,
    trendMonitoringEnabled: true,
    collectedAdsCount: 0,
    lastSyncTime: null
  });
  
  // Set up alarm for periodic trend checking
  chrome.alarms.create('trendCheck', { periodInMinutes: 5 });
});

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'AD_COLLECTED') {
    handleAdCollected(message.data);
  } else if (message.type === 'TREND_DETECTED') {
    handleTrendDetected(message.data);
  } else if (message.type === 'GET_STATS') {
    getStats().then(sendResponse);
    return true; // Keep channel open for async response
  }
});

// Alarm handler for periodic tasks
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'trendCheck') {
    await checkForNewTrends();
  }
});

async function handleAdCollected(adData) {
  try {
    const response = await fetch(`${API_BASE_URL}/ads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...adData,
        collected_by_extension: true
      })
    });
    
    if (response.ok) {
      // Update count
      const stats = await chrome.storage.local.get(['collectedAdsCount']);
      const newCount = (stats.collectedAdsCount || 0) + 1;
      await chrome.storage.local.set({ collectedAdsCount: newCount });
      
      // Show notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'assets/icon48.png',
        title: 'Ad Collected',
        message: `Successfully saved ad from ${adData.advertiser_name}`
      });
    }
  } catch (error) {
    console.error('Error saving ad:', error);
  }
}

async function handleTrendDetected(trendData) {
  try {
    // Store trend locally first
    const trends = await chrome.storage.local.get(['detectedTrends']);
    const trendList = trends.detectedTrends || [];
    
    // Avoid duplicates
    const exists = trendList.some(t => t.name === trendData.name);
    if (!exists) {
      trendList.unshift({
        ...trendData,
        detectedAt: new Date().toISOString()
      });
      
      // Keep only last 50 trends
      if (trendList.length > 50) trendList.pop();
      
      await chrome.storage.local.set({ detectedTrends: trendList });
      
      // Show notification for high-virality trends
      if (trendData.viralityScore > 80) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'assets/icon48.png',
          title: '🔥 Trending Alert',
          message: `${trendData.name} is trending with score ${trendData.viralityScore}`
        });
      }
    }
  } catch (error) {
    console.error('Error handling trend:', error);
  }
}

async function checkForNewTrends() {
  // This would call the backend API to check for new trends
  // For now, just update the last sync time
  await chrome.storage.local.set({ lastSyncTime: Date.now() });
}

async function getStats() {
  const stats = await chrome.storage.local.get([
    'collectedAdsCount',
    'detectedTrends',
    'lastSyncTime'
  ]);
  
  return {
    collectedAds: stats.collectedAdsCount || 0,
    detectedTrends: (stats.detectedTrends || []).length,
    lastSyncTime: stats.lastSyncTime
  };
}
