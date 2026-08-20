// Popup script

const API_BASE = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {
  loadRecommendations('random');
  checkServerStatus();

  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      loadRecommendations(e.target.dataset.type);
    });
  });

  // Submit current video
  document.getElementById('submit-current').addEventListener('click', submitCurrentVideo);
});

async function loadRecommendations(type = 'random') {
  const listEl = document.getElementById('recommendations-list');
  listEl.innerHTML = '<div class="loading">Loading...</div>';

  try {
    chrome.runtime.sendMessage({ action: 'getRecommendations', type, limit: 5 }, (response) => {
      if (chrome.runtime.lastError) {
        listEl.innerHTML = '<div class="error">Extension error. Refresh the page.</div>';
        return;
      }

      if (response && response.success && response.data) {
        renderRecommendations(response.data, listEl);
      } else {
        listEl.innerHTML = '<div class="loading">No recommendations yet.</div>';
      }
    });
  } catch (error) {
    listEl.innerHTML = '<div class="error">Failed to load recommendations</div>';
  }
}

function renderRecommendations(recommendations, container) {
  if (!recommendations || recommendations.length === 0) {
    container.innerHTML = '<div class="loading">No recommendations yet.<br>Be the first!</div>';
    return;
  }

  container.innerHTML = recommendations.map(rec => `
    <div class="rec-card">
      <img src="${rec.thumbnail_url || 'https://via.placeholder.com/300x180'}" alt="${escapeHtml(rec.video_title)}">
      <h3>${escapeHtml(rec.video_title)}</h3>
      <div class="vote-buttons">
        <button class="vote-btn upvote" data-id="${rec.id}" data-vote="1">👍 ${rec.votes}</button>
        <button class="vote-btn downvote" data-id="${rec.id}" data-vote="-1">👎</button>
      </div>
    </div>
  `).join('');

  // Add vote listeners
  container.querySelectorAll('.vote-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      const voteType = parseInt(e.target.dataset.vote);
      voteOnRecommendation(id, voteType);
    });
  });
}

async function voteOnRecommendation(id, voteType) {
  try {
    chrome.runtime.sendMessage({ action: 'vote', id, voteType }, (response) => {
      if (response && response.success) {
        showMessage('Vote recorded!', 'success');
        loadRecommendations(document.querySelector('.tab.active').dataset.type);
      } else {
        showMessage(response?.error || 'Failed to vote', 'error');
      }
    });
  } catch (error) {
    showMessage('Error voting', 'error');
  }
}

async function submitCurrentVideo() {
  // Get current tab URL
  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    const currentTab = tabs[0];
    
    if (!currentTab.url.includes('youtube.com/watch')) {
      showMessage('Please open a YouTube video first', 'error');
      return;
    }

    const videoId = extractVideoId(currentTab.url);
    const title = currentTab.title.replace(' - YouTube', '');
    const thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

    if (!videoId) {
      showMessage('Could not extract video ID', 'error');
      return;
    }

    try {
      chrome.runtime.sendMessage({ 
        action: 'submitRecommendation', 
        recommendation: {
          videoId,
          title,
          url: currentTab.url,
          thumbnail,
          description: 'Submitted from Chrome Extension'
        }
      }, (response) => {
        if (response && response.success) {
          showMessage('Video submitted successfully!', 'success');
          loadRecommendations();
        } else {
          showMessage(response?.error || 'Failed to submit', 'error');
        }
      });
    } catch (error) {
      showMessage('Error submitting video', 'error');
    }
  });
}

async function checkServerStatus() {
  const statusEl = document.getElementById('server-status');
  
  try {
    const response = await fetch(`${API_BASE}/health`);
    if (response.ok) {
      statusEl.innerHTML = '<span class="status-ok">● Server Online</span>';
    } else {
      statusEl.innerHTML = '<span class="status-error">● Server Error</span>';
    }
  } catch (error) {
    statusEl.innerHTML = '<span class="status-error">● Server Offline - Start backend</span>';
  }
}

function showMessage(text, type) {
  const msgEl = document.getElementById('message');
  msgEl.innerHTML = `<div class="${type}">${text}</div>`;
  setTimeout(() => msgEl.innerHTML = '', 3000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function extractVideoId(url) {
  const match = url.match(/[?&]v=([^&]+)/);
  return match ? match[1] : null;
}
