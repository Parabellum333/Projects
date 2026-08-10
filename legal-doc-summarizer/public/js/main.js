// Legal Doc Summarizer - Main JavaScript

/**
 * Format file size in human-readable format
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted file size
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Show notification message
 * @param {string} message - Message to display
 * @param {string} type - Type of notification (success, error, info)
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => notification.classList.add('show'), 10);
  
  // Remove after 5 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

/**
 * Check document processing status
 * @param {string} docId - Document ID
 * @returns {Promise<object>} Status response
 */
async function checkDocumentStatus(docId) {
  try {
    const response = await fetch(`/documents/${docId}/status`);
    if (!response.ok) throw new Error('Failed to fetch status');
    return await response.json();
  } catch (error) {
    console.error('Error checking document status:', error);
    throw error;
  }
}

/**
 * Poll for document processing completion
 * @param {string} docId - Document ID
 * @param {Function} onComplete - Callback when processing is complete
 * @param {Function} onProcessing - Callback while processing
 */
function pollDocumentStatus(docId, onComplete, onProcessing) {
  const checkInterval = setInterval(async () => {
    try {
      const status = await checkDocumentStatus(docId);
      
      if (status.status === 'completed') {
        clearInterval(checkInterval);
        if (onComplete) onComplete(status);
      } else if (status.status === 'failed') {
        clearInterval(checkInterval);
        if (onComplete) onComplete(status);
      } else {
        if (onProcessing) onProcessing(status);
      }
    } catch (error) {
      console.error('Error polling status:', error);
      clearInterval(checkInterval);
    }
  }, 5000); // Check every 5 seconds
  
  return checkInterval;
}

/**
 * Delete document with confirmation
 * @param {string} docId - Document ID
 * @returns {Promise<boolean>} Success status
 */
async function deleteDocument(docId) {
  if (!confirm('Ești sigur că vrei să ștergi acest document? Această acțiune nu poate fi anulată.')) {
    return false;
  }
  
  try {
    const response = await fetch(`/documents/${docId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (response.ok) {
      showNotification('Documentul a fost șters cu succes.', 'success');
      return true;
    } else {
      const data = await response.json();
      showNotification(data.error || 'Eroare la ștergerea documentului', 'error');
      return false;
    }
  } catch (error) {
    console.error('Error deleting document:', error);
    showNotification('Eroare la ștergerea documentului', 'error');
    return false;
  }
}

/**
 * Auto-refresh page when document processing completes
 * @param {string} docId - Document ID
 */
function autoRefreshOnComplete(docId) {
  pollDocumentStatus(
    docId,
    () => {
      showNotification('Documentul a fost procesat! Pagina se reîncarcă...', 'success');
      setTimeout(() => location.reload(), 1500);
    },
    (status) => {
      console.log('Document still processing:', status.status);
    }
  );
}

/**
 * Initialize drag and drop for file upload
 * @param {HTMLElement} dropZone - Drop zone element
 * @param {HTMLInputElement} fileInput - File input element
 */
function initDragAndDrop(dropZone, fileInput) {
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });
  
  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }
  
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
  });
  
  dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
      fileInput.files = files;
      triggerFileChange(fileInput);
    } else {
      showNotification('Te rugăm să încarci un fișier PDF valid.', 'error');
    }
  }, false);
}

/**
 * Trigger change event on file input
 * @param {HTMLInputElement} input - File input element
 */
function triggerFileChange(input) {
  const event = new Event('change', { bubbles: true });
  input.dispatchEvent(event);
}

/**
 * Initialize on DOM ready
 */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize any global functionality here
  console.log('Legal Doc Summarizer initialized');
  
  // Add notification styles if not present
  addNotificationStyles();
});

/**
 * Add notification CSS styles dynamically
 */
function addNotificationStyles() {
  const styleId = 'notification-styles';
  if (document.getElementById(styleId)) return;
  
  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    .notification {
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      color: white;
      font-weight: 500;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      transform: translateX(400px);
      transition: transform 0.3s ease;
      z-index: 1000;
      max-width: 350px;
    }
    
    .notification.show {
      transform: translateX(0);
    }
    
    .notification-success {
      background: #10b981;
    }
    
    .notification-error {
      background: #ef4444;
    }
    
    .notification-info {
      background: #3b82f6;
    }
  `;
  
  document.head.appendChild(style);
}

// Export functions for global use
window.formatFileSize = formatFileSize;
window.showNotification = showNotification;
window.checkDocumentStatus = checkDocumentStatus;
window.deleteDocument = deleteDocument;
window.autoRefreshOnComplete = autoRefreshOnComplete;
window.initDragAndDrop = initDragAndDrop;
