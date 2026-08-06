// Background service worker pentru Clickbait Replacer

const API_BASE_URL = 'http://localhost:3000/api';

// Listener pentru mesaje de la content script sau popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getAlternativeTitle') {
    getAlternativeTitle(request.videoId)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Pentru răspuns asincron
  }
  
  if (request.action === 'submitTitle') {
    submitTitle(request.videoId, request.title, request.thumbnail, request.submittedBy)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'voteTitle') {
    voteTitle(request.videoId, request.titleId)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Obține titlu alternativ pentru un video
async function getAlternativeTitle(videoId) {
  try {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Eroare la obținerea titlului alternativ:', error);
    throw error;
  }
}

// Submit un titlu alternativ
async function submitTitle(videoId, title, thumbnail, submittedBy) {
  try {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title,
        thumbnail: thumbnail || null,
        submittedBy: submittedBy || 'Anonymous'
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Eroare la submit');
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Eroare la submit titlu:', error);
    throw error;
  }
}

// Votează un titlu
async function voteTitle(videoId, titleId) {
  try {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ titleId })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Eroare la votare');
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Eroare la votare:', error);
    throw error;
  }
}

// La instalare, inițializează storage-ul
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    enabled: true,
    serverUrl: API_BASE_URL,
    replacedCount: 0
  });
  console.log('Clickbait Replacer instalat!');
});
