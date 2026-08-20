// Popup script for YouTube AI Summarizer extension

const API_BASE_URL = 'http://localhost:3000/api';
let currentVideoId = null;

// Get current video ID when popup opens
async function getCurrentVideoId() {
  const response = await chrome.runtime.sendMessage({ action: 'getCurrentVideoId' });
  if (response.success) {
    currentVideoId = response.videoId;
  }
}

getCurrentVideoId();

// Toggle feature on/off
async function toggleFeature(featureName) {
  const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
  const settings = response.settings || {};
  
  const newValue = !settings[`enable${capitalizeFirst(featureName)}`];
  settings[`enable${capitalizeFirst(featureName)}`] = newValue;
  
  await chrome.runtime.sendMessage({ 
    action: 'updateSettings', 
    settings 
  });
  
  // Update toggle UI
  const toggle = document.getElementById(`toggle-${featureName}`);
  if (toggle) {
    toggle.classList.toggle('active', newValue);
  }
}

// Show video summary
async function showSummary() {
  if (!currentVideoId) {
    alert('Please open a YouTube video first');
    return;
  }
  
  const summarizeBtn = document.getElementById('summarizeBtn');
  const summaryContent = document.getElementById('summaryContent');
  
  summarizeBtn.disabled = true;
  summaryContent.style.display = 'block';
  summaryContent.innerHTML = '<p>🤖 Generating AI summary...</p>';
  
  try {
    const response = await fetch(`${API_BASE_URL}/summary/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ videoId: currentVideoId })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      summaryContent.innerHTML = `
        <div style="padding: 0.5rem;">
          ${data.cached ? '<p style="color: green; font-size: 0.75rem;">✓ From cache</p>' : ''}
          <p style="font-weight: bold; margin-bottom: 0.5rem;">📝 Summary:</p>
          <p style="margin-bottom: 1rem; line-height: 1.4;">${data.summary}</p>
          <p style="font-weight: bold; margin-bottom: 0.5rem;">🔑 Key Points:</p>
          <ol style="padding-left: 1.25rem; line-height: 1.6;">
            ${data.keyPoints.map(point => `<li style="margin-bottom: 0.5rem;">${point}</li>`).join('')}
          </ol>
          <button class="btn" onclick="saveToHistory('${currentVideoId}', '${encodeURIComponent(JSON.stringify(data))}')" style="margin-top: 1rem;">💾 Save to History</button>
        </div>
      `;
      
      // Save to Chrome storage automatically
      await chrome.runtime.sendMessage({ 
        action: 'saveToHistory', 
        videoId: currentVideoId, 
        summary: { summary: data.summary, keyPoints: data.keyPoints }
      });
    } else {
      summaryContent.innerHTML = `<p style="color: red; padding: 0.5rem;">❌ Error: ${data.error}</p>`;
    }
  } catch (error) {
    summaryContent.innerHTML = `<p style="color: red; padding: 0.5rem;">❌ Error: ${error.message}</p>`;
  } finally {
    summarizeBtn.disabled = false;
  }
}

// Save to history (called from popup)
async function saveToHistory(videoId, encodedData) {
  const data = JSON.parse(decodeURIComponent(encodedData));
  const result = await chrome.runtime.sendMessage({ 
    action: 'saveToHistory', 
    videoId, 
    summary: { summary: data.summary, keyPoints: data.keyPoints }
  });
  
  if (result.success) {
    alert('✅ Summary saved to history!');
  } else {
    alert('❌ Failed to save to history');
  }
}

// Show history
async function showHistory() {
  const historyContent = document.getElementById('historyContent');
  historyContent.style.display = 'block';
  historyContent.innerHTML = '<p>Loading history...</p>';
  
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getHistory' });
    const history = response.history || [];
    
    if (history.length === 0) {
      historyContent.innerHTML = '<p>No summaries in history yet.</p>';
      return;
    }
    
    historyContent.innerHTML = history.map((item, index) => `
      <div class="history-item">
        <strong>Video ${index + 1}:</strong> ${item.videoId}<br>
        <em>${new Date(item.timestamp).toLocaleDateString()}</em><br>
        <p style="margin-top: 0.5rem;">${item.summary.substring(0, 100)}...</p>
      </div>
    `).join('');
  } catch (error) {
    historyContent.innerHTML = `<p style="color: red;">Error loading history: ${error.message}</p>`;
  }
}

// Open dashboard
function openDashboard() {
  chrome.tabs.create({ url: 'http://localhost:3000/dashboard' });
}

// Helper function
function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Load settings on popup open
async function loadSettings() {
  const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
  const settings = response.settings || {};
  
  // Update toggles
  Object.keys(settings).forEach(key => {
    if (key.startsWith('enable')) {
      const featureName = key.replace('enable', '').toLowerCase();
      const toggle = document.getElementById(`toggle-${featureName}`);
      if (toggle) {
        toggle.classList.toggle('active', settings[key]);
      }
    }
  });
}

loadSettings();
