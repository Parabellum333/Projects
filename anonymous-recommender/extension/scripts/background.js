// Background service worker for the extension

const API_BASE = 'http://localhost:3000/api';

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getRecommendations') {
    getRecommendations(request.type || 'random', request.limit || 10)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (request.action === 'submitRecommendation') {
    submitRecommendation(request.recommendation)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'vote') {
    vote(request.id, request.voteType)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'logEvent') {
    logEvent(request.eventType, request.recommendationId, request.metadata);
    sendResponse({ success: true });
    return false;
  }
});

// Fetch recommendations from server
async function getRecommendations(type = 'random', limit = 10) {
  const endpoint = type === 'top' ? 'top' : 'random';
  const response = await fetch(`${API_BASE}/recommendations/${endpoint}?limit=${limit}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch recommendations');
  }
  
  return await response.json();
}

// Submit a recommendation
async function submitRecommendation(recommendation) {
  const response = await fetch(`${API_BASE}/recommendations/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(recommendation)
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to submit recommendation');
  }
  
  return await response.json();
}

// Vote on a recommendation
async function vote(id, voteType) {
  const response = await fetch(`${API_BASE}/recommendations/${id}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voteType })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to vote');
  }
  
  return await response.json();
}

// Log analytics event
async function logEvent(eventType, recommendationId = null, metadata = null) {
  try {
    await fetch(`${API_BASE}/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'logEvent',
        eventType,
        recommendationId,
        metadata
      })
    });
  } catch (error) {
    console.error('Failed to log event:', error);
  }
}

// Store current video info when user visits YouTube
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.url && tab.url.includes('youtube.com/watch')) {
    chrome.storage.local.set({ lastVisitedVideo: { url: changeInfo.url } });
  }
});

console.log('Anonymous Recommender extension loaded');
