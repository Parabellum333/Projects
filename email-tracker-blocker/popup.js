// Email Tracker Blocker - Popup Script

document.addEventListener('DOMContentLoaded', () => {
  const enableToggle = document.getElementById('enable-toggle');
  const statusText = document.getElementById('status-text');
  const blockedCountEl = document.getElementById('blocked-count');
  const trackerCountEl = document.getElementById('tracker-count');
  const trackersListEl = document.getElementById('trackers-list');
  const refreshBtn = document.getElementById('refresh-btn');
  const clearBtn = document.getElementById('clear-btn');

  // Inițializare
  loadStatus();

  // Ascultă pentru toggle
  enableToggle.addEventListener('change', toggleEnabled);

  // Ascultă pentru butoane
  refreshBtn.addEventListener('click', loadStatus);
  clearBtn.addEventListener('click', resetCounter);

  // Ascultă mesajele de la background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'TRACKER_BLOCKED') {
      updateDisplay(message.data.count, null);
    }
  });
});

// Încarcă starea curentă
function loadStatus() {
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Eroare la obținerea statusului:', chrome.runtime.lastError);
      return;
    }
    
    updateDisplay(response.blockedCount, response.blockedTrackers);
    updateToggleState(response.enabled);
  });
}

// Actualizează afișajul
function updateDisplay(count, trackers) {
  // Actualizează contorul
  const blockedCountEl = document.getElementById('blocked-count');
  const trackerCountEl = document.getElementById('tracker-count');
  const trackersListEl = document.getElementById('trackers-list');
  
  if (blockedCountEl) {
    animateNumber(blockedCountEl, count);
  }
  
  // Actualizează lista de trackere
  if (trackers && trackers.length > 0) {
    if (trackerCountEl) {
      trackerCountEl.textContent = trackers.length;
    }
    
    renderTrackersList(trackers);
  } else {
    if (trackerCountEl) {
      trackerCountEl.textContent = '0';
    }
    if (trackersListEl) {
      trackersListEl.innerHTML = '<p class="empty-message">Nu există trackere blocate încă.</p>';
    }
  }
}

// Randare listă trackere
function renderTrackersList(trackers) {
  const trackersListEl = document.getElementById('trackers-list');
  if (!trackersListEl) return;
  
  trackersListEl.innerHTML = '';
  
  trackers.forEach(tracker => {
    const item = document.createElement('div');
    item.className = 'tracker-item';
    
    const timeAgo = formatTimeAgo(tracker.timestamp);
    const count = tracker.count || 1;
    
    item.innerHTML = `
      <span class="tracker-icon">👁️</span>
      <div class="tracker-info">
        <div class="tracker-domain">${escapeHtml(tracker.domain)}</div>
        <div class="tracker-meta">${count} blocări • ${tracker.type || 'image'}</div>
      </div>
      <span class="tracker-time">${timeAgo}</span>
    `;
    
    trackersListEl.appendChild(item);
  });
}

// Actualizează starea toggle-ului
function updateToggleState(enabled) {
  const enableToggle = document.getElementById('enable-toggle');
  const statusText = document.getElementById('status-text');
  
  if (enableToggle) {
    enableToggle.checked = enabled;
  }
  
  if (statusText) {
    statusText.textContent = enabled ? 'Activ' : 'Dezactivat';
    statusText.className = enabled ? 'active' : 'inactive';
  }
}

// Toggle ON/OFF
function toggleEnabled() {
  const enableToggle = document.getElementById('enable-toggle');
  
  chrome.runtime.sendMessage({ type: 'TOGGLE_ENABLED' }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Eroare la toggle:', chrome.runtime.lastError);
      enableToggle.checked = !enableToggle.checked; // Revert
      return;
    }
    
    updateToggleState(response.enabled);
  });
}

// Resetează contorul
function resetCounter() {
  if (confirm('Ești sigur că vrei să resetezi contorul și istoricul?')) {
    chrome.runtime.sendMessage({ type: 'RESET_COUNT' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Eroare la resetare:', chrome.runtime.lastError);
        return;
      }
      
      loadStatus();
    });
  }
}

// Formatează timpul trecut
function formatTimeAgo(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}z în urmă`;
  } else if (hours > 0) {
    return `${hours}h în urmă`;
  } else if (minutes > 0) {
    return `${minutes}m în urmă`;
  } else {
    return 'chiar acum';
  }
}

// Animație număr
function animateNumber(element, target) {
  const current = parseInt(element.textContent) || 0;
  const diff = target - current;
  
  if (diff === 0) return;
  
  const steps = 20;
  const increment = diff / steps;
  let step = 0;
  
  const timer = setInterval(() => {
    step++;
    const value = Math.round(current + (increment * step));
    element.textContent = value;
    
    if (step >= steps) {
      clearInterval(timer);
      element.textContent = target;
    }
  }, 30);
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
