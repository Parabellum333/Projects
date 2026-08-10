// Main JavaScript file for Influencer Discovery App

// Utility functions
function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// API helper functions
async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
}

// Fit Score calculation
async function calculateFitScore(influencerId, campaignCriteria) {
  return apiRequest(`/influencers/${influencerId}/fit-score`, {
    method: 'POST',
    body: JSON.stringify({ campaignCriteria })
  });
}

// Outreach message generation
async function generateOutreachMessage(influencerId, campaignDetails) {
  return apiRequest('/outreach/generate', {
    method: 'POST',
    body: JSON.stringify({ influencerId, campaignDetails })
  });
}

// Save outreach message
async function saveOutreachMessage(influencerId, message) {
  return apiRequest('/outreach/save', {
    method: 'POST',
    body: JSON.stringify({ influencerId, message })
  });
}

// Update message status
async function updateMessageStatus(messageId, status) {
  return apiRequest(`/outreach/${messageId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
}

// Delete message
async function deleteMessage(messageId) {
  return apiRequest(`/outreach/${messageId}`, {
    method: 'DELETE'
  });
}

// Delete influencer
async function deleteInfluencer(influencerId) {
  return apiRequest(`/influencers/${influencerId}`, {
    method: 'DELETE'
  });
}

// Copy to clipboard utility
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      textArea.remove();
      return Promise.resolve();
    } catch (err) {
      textArea.remove();
      return Promise.reject(err);
    }
  }
}

// Show toast notification
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `alert alert-${type}`;
  toast.textContent = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.right = '20px';
  toast.style.zIndex = '1000';
  toast.style.minWidth = '300px';

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Confirm dialog
function confirmAction(message) {
  return confirm(message);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  console.log('Influencer Discovery App initialized');

  // Add any global event listeners here
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', (e) => {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Loading...';
      }
    });
  });
});

// Export functions for use in other scripts
window.InfluencerApp = {
  formatNumber,
  formatDate,
  apiRequest,
  calculateFitScore,
  generateOutreachMessage,
  saveOutreachMessage,
  updateMessageStatus,
  deleteMessage,
  deleteInfluencer,
  copyToClipboard,
  showToast,
  confirmAction
};
