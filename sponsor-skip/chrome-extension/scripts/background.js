// Background service worker for Sponsor Skip extension

const API_BASE = 'http://localhost:3000/api';

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender).then(sendResponse);
  return true; // Keep message channel open for async response
});

async function handleMessage(request, sender) {
  const { action, data } = request;

  switch (action) {
    case 'getSegments':
      return await fetchSegments(data.videoId);
    
    case 'submitSegment':
      return await submitSegment(data);
    
    case 'voteSegment':
      return await voteSegment(data);
    
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

async function fetchSegments(videoId) {
  try {
    const response = await fetch(`${API_BASE}/segments/${videoId}`);
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to fetch segments');
    }
    
    return { success: true, segments: result.segments };
  } catch (error) {
    console.error('Error fetching segments:', error);
    return { success: false, error: error.message };
  }
}

async function submitSegment({ videoId, startTime, endTime, category }) {
  try {
    const response = await fetch(`${API_BASE}/segments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, startTime, endTime, category })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to submit segment');
    }
    
    return { success: true, segment: result.segment };
  } catch (error) {
    console.error('Error submitting segment:', error);
    return { success: false, error: error.message };
  }
}

async function voteSegment({ segmentId, userId, voteType }) {
  try {
    const response = await fetch(`${API_BASE}/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ segmentId, userId, voteType })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to submit vote');
    }
    
    return { success: true, ...result };
  } catch (error) {
    console.error('Error submitting vote:', error);
    return { success: false, error: error.message };
  }
}

// Generate a unique user ID for voting
function generateUserId() {
  return 'user_' + Math.random().toString(36).substring(2, 15);
}

// Store user ID in chrome storage
chrome.storage.local.get(['userId'], (result) => {
  if (!result.userId) {
    const userId = generateUserId();
    chrome.storage.local.set({ userId });
  }
});
