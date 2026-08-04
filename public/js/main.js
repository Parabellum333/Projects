// Main JavaScript file for Cart Recovery App

document.addEventListener('DOMContentLoaded', function() {
  console.log('Cart Recovery App initialized');
  
  // Add any global JavaScript functionality here
  
  // Auto-dismiss notifications after 5 seconds
  const notifications = document.querySelectorAll('.notification');
  notifications.forEach(notification => {
    setTimeout(() => {
      notification.style.opacity = '0';
      setTimeout(() => notification.remove(), 300);
    }, 5000);
  });
  
  // Confirm delete actions
  const deleteButtons = document.querySelectorAll('[data-confirm]');
  deleteButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      const message = this.getAttribute('data-confirm') || 'Ești sigur?';
      if (!confirm(message)) {
        e.preventDefault();
      }
    });
  });
});
