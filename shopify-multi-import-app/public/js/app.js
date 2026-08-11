// Main JavaScript file for Multi Import App

console.log('Multi Import App loaded');

// Utility functions
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 2rem;
    background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
    color: white;
    border-radius: 5px;
    z-index: 9999;
    animation: slideIn 0.3s ease;
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Add CSS animation for notifications
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);

// Form validation helpers
function validateUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function validateShopDomain(domain) {
  const pattern = /^[a-zA-Z0-9\-]+\.myshopify\.com$/;
  return pattern.test(domain);
}

// Local storage helpers for preferences
const Storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  },
  
  remove(key) {
    localStorage.removeItem(key);
  }
};

// Auto-save form data
function autoSaveForm(formId, storageKey) {
  const form = document.getElementById(formId);
  if (!form) return;
  
  // Load saved data
  const savedData = Storage.get(storageKey);
  if (savedData) {
    Object.entries(savedData).forEach(([key, value]) => {
      const field = form.querySelector(`[name="${key}"]`);
      if (field) field.value = value;
    });
  }
  
  // Save on input change
  form.addEventListener('input', (e) => {
    if (e.target.name) {
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      Storage.set(storageKey, data);
    }
  });
  
  // Clear on submit
  form.addEventListener('submit', () => {
    Storage.remove(storageKey);
  });
}

// Loading state helpers
function setLoading(button, loading = true) {
  if (loading) {
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.textContent = 'Loading...';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || 'Submit';
  }
}

// API helper
async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }
    
    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Export for use in other scripts
window.MultiImport = {
  showNotification,
  validateUrl,
  validateShopDomain,
  Storage,
  autoSaveForm,
  setLoading,
  apiRequest,
};
