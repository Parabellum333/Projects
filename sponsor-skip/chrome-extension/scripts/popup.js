// Popup script for Sponsor Skip extension

let currentVideoId = null;
let userId = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Get user ID
  const result = await chrome.storage.local.get(['userId']);
  userId = result.userId || 'anonymous';

  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tab && tab.url.includes('youtube.com/watch')) {
    const urlParams = new URLSearchParams(new URL(tab.url).search);
    currentVideoId = urlParams.get('v');
    
    if (currentVideoId) {
      document.getElementById('noVideo').classList.add('hidden');
      document.getElementById('videoInfo').classList.remove('hidden');
      loadSegments();
    } else {
      showNoVideo();
    }
  } else {
    showNoVideo();
  }

  // Setup form submission
  document.getElementById('submitForm').addEventListener('submit', handleSubmit);
});

function showNoVideo() {
  document.getElementById('videoInfo').classList.add('hidden');
  document.getElementById('noVideo').classList.remove('hidden');
}

function showStatus(message, type = 'info') {
  const statusEl = document.getElementById('status');
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
  statusEl.classList.remove('hidden');
  
  setTimeout(() => {
    statusEl.classList.add('hidden');
  }, 3000);
}

async function handleSubmit(e) {
  e.preventDefault();
  
  const startTime = parseFloat(document.getElementById('startTime').value);
  const endTime = parseFloat(document.getElementById('endTime').value);
  const category = document.getElementById('category').value;
  
  if (startTime >= endTime) {
    showStatus('Start time must be less than end time', 'error');
    return;
  }
  
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'submitSegment',
      data: { videoId: currentVideoId, startTime, endTime, category }
    });
    
    if (response.success) {
      showStatus('Segment submitted successfully!', 'success');
      document.getElementById('submitForm').reset();
      loadSegments();
    } else {
      showStatus(response.error || 'Failed to submit segment', 'error');
    }
  } catch (error) {
    showStatus('Connection error', 'error');
  }
}

async function loadSegments() {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'getSegments',
      data: { videoId: currentVideoId }
    });
    
    if (response.success) {
      renderSegments(response.segments || []);
    } else {
      document.getElementById('segmentsList').innerHTML = 
        '<div class="loading">Failed to load segments</div>';
    }
  } catch (error) {
    document.getElementById('segmentsList').innerHTML = 
      '<div class="loading">Connection error</div>';
  }
}

function renderSegments(segments) {
  const container = document.getElementById('segmentsList');
  
  if (segments.length === 0) {
    container.innerHTML = '<div class="loading">No segments submitted yet</div>';
    return;
  }
  
  container.innerHTML = segments.map(segment => `
    <div class="segment-item">
      <span class="category ${segment.category}">${segment.category}</span>
      <span class="time">${formatTime(segment.startTime)} - ${formatTime(segment.endTime)}</span>
      <div class="votes">
        <button class="vote-btn" onclick="vote(${segment.id}, 1)">👍</button>
        <button class="vote-btn" onclick="vote(${segment.id}, -1)">👎</button>
        <span>${segment.votes}</span>
      </div>
    </div>
  `).join('');
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function vote(segmentId, voteType) {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'voteSegment',
      data: { segmentId, userId, voteType }
    });
    
    if (response.success) {
      loadSegments();
    } else {
      showStatus(response.error || 'Failed to vote', 'error');
    }
  } catch (error) {
    showStatus('Connection error', 'error');
  }
}

// Expose vote function to global scope for inline handlers
window.vote = vote;
