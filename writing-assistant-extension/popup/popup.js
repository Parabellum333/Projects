// Popup JavaScript
document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveApiKeyBtn = document.getElementById('saveApiKey');
  const apiKeyStatus = document.getElementById('apiKeyStatus');
  const languageSelect = document.getElementById('languageSelect');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistory');

  // Load saved API key
  loadApiKey();
  
  // Load saved language preference
  loadLanguagePreference();
  
  // Load history
  loadHistory();

  // Save API key
  saveApiKeyBtn.addEventListener('click', saveApiKey);
  
  // Clear history
  clearHistoryBtn.addEventListener('click', clearHistory);
  
  // Auto-save language on change
  languageSelect.addEventListener('change', saveLanguagePreference);
});

// Load API key from storage
function loadApiKey() {
  chrome.storage.sync.get(['openaiApiKey'], (result) => {
    if (result.openaiApiKey) {
      apiKeyInput.value = result.openaiApiKey;
      showApiKeyStatus('API key is configured', 'success');
    }
  });
}

// Save API key to storage
function saveApiKey() {
  const apiKey = apiKeyInput.value.trim();
  
  if (!apiKey) {
    showApiKeyStatus('Please enter a valid API key', 'error');
    return;
  }
  
  if (!apiKey.startsWith('sk-')) {
    showApiKeyStatus('API key should start with "sk-"', 'error');
    return;
  }
  
  chrome.storage.sync.set({ openaiApiKey: apiKey }, () => {
    showApiKeyStatus('API key saved successfully!', 'success');
  });
}

// Show API key status message
function showApiKeyStatus(message, type) {
  apiKeyStatus.textContent = message;
  apiKeyStatus.className = `status-message ${type}`;
  
  setTimeout(() => {
    apiKeyStatus.className = 'status-message';
  }, 3000);
}

// Load language preference
function loadLanguagePreference() {
  chrome.storage.sync.get(['language'], (result) => {
    languageSelect.value = result.language || 'auto';
  });
}

// Save language preference
function saveLanguagePreference() {
  const language = languageSelect.value;
  chrome.storage.sync.set({ language }, () => {
    console.log('Language preference saved:', language);
  });
}

// Load history from storage
function loadHistory() {
  chrome.runtime.sendMessage({ action: 'getHistory' }, (response) => {
    const history = response.history || [];
    
    if (history.length === 0) {
      historyList.innerHTML = '<p class="empty-state">No history yet</p>';
      return;
    }
    
    historyList.innerHTML = history.map(item => `
      <div class="history-item">
        <div class="history-action">${formatAction(item.action)}</div>
        <div class="history-text" title="${escapeHtml(item.originalText)}">${escapeHtml(truncate(item.originalText, 50))}</div>
        <div class="history-timestamp">${formatTimestamp(item.timestamp)}</div>
      </div>
    `).join('');
  });
}

// Clear history
function clearHistory() {
  chrome.runtime.sendMessage({ action: 'clearHistory' }, (response) => {
    if (response.success) {
      loadHistory();
    }
  });
}

// Format action name
function formatAction(action) {
  const actions = {
    reformulate: 'Reformulate',
    correct: 'Correct',
    clarify: 'Clarify'
  };
  return actions[action] || action;
}

// Format timestamp
function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  } else {
    return date.toLocaleDateString();
  }
}

// Truncate text
function truncate(text, maxLength) {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength) + '...';
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
