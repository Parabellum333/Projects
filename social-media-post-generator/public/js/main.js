// Main JavaScript file for Social Media Post Generator

document.addEventListener('DOMContentLoaded', function() {
  console.log('Social Media Post Generator loaded successfully');
  
  // Add loading state to forms
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '⏳ Se generează...';
      }
    });
  });

  // Copy functionality with better UX
  window.copyToClipboard = function(text) {
    if (!text) {
      alert('Nimic de copiat!');
      return;
    }
    
    navigator.clipboard.writeText(text).then(() => {
      showNotification('Text copiat în clipboard!', 'success');
    }).catch(err => {
      console.error('Eroare la copiere:', err);
      
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        showNotification('Text copiat în clipboard!', 'success');
      } catch (fallbackErr) {
        showNotification('Eroare la copiere', 'error');
      }
      document.body.removeChild(textArea);
    });
  };

  // Show notification
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#6366f1'};
      color: white;
      z-index: 1000;
      animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // Delete functionality
  window.deletePost = function(id) {
    if (confirm('Ești sigur că vrei să ștergi această postare? Această acțiune nu poate fi anulată.')) {
      fetch('/api/posts/' + id, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json'
        }
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          showNotification('Postare ștearsă cu succes!', 'success');
          setTimeout(() => location.reload(), 500);
        } else {
          showNotification('Eroare la ștergere: ' + data.message, 'error');
        }
      })
      .catch(err => {
        console.error('Eroare:', err);
        showNotification('A apărut o eroare la ștergerea postării.', 'error');
      });
    }
  };

  // Platform icon helper
  window.getPlatformIcon = function(platform) {
    const icons = {
      'Instagram': '📸',
      'Facebook': '📘',
      'LinkedIn': '💼',
      'X': '𝕏',
      'TikTok': '🎵'
    };
    return icons[platform] || '📱';
  };

  // Form validation
  const generateForm = document.querySelector('.generate-form');
  if (generateForm) {
    generateForm.addEventListener('submit', function(e) {
      const subject = document.getElementById('subject');
      const checkboxes = document.querySelectorAll('input[name="platforms"]:checked');
      
      if (!subject || !subject.value.trim()) {
        e.preventDefault();
        showNotification('Te rugăm să completezi subiectul.', 'error');
        return false;
      }
      
      if (checkboxes.length === 0) {
        e.preventDefault();
        showNotification('Te rugăm să selectezi cel puțin o platformă.', 'error');
        return false;
      }
    });
  }

  // Auto-resize textarea
  const textareas = document.querySelectorAll('textarea');
  textareas.forEach(textarea => {
    textarea.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = (this.scrollHeight) + 'px';
    });
  });

  // Add CSS animation for notifications
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
});
