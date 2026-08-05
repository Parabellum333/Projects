// Popup script for TikTok Ad Spy extension

document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  
  document.getElementById('refreshStats').addEventListener('click', loadStats);
  
  document.getElementById('openDashboard').addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:3000/dashboard/adspy' });
  });
});

async function loadStats() {
  try {
    const stats = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
    
    document.getElementById('adsCount').textContent = stats.collectedAds || 0;
    document.getElementById('trendsCount').textContent = stats.detectedTrends || 0;
    
    if (stats.lastSyncTime) {
      const lastSync = new Date(stats.lastSyncTime);
      document.getElementById('lastSync').textContent = lastSync.toLocaleTimeString();
    } else {
      document.getElementById('lastSync').textContent = 'Never';
    }
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}
