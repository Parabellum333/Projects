// Main application JavaScript

document.addEventListener('DOMContentLoaded', function() {
  // Add any initialization code here
  console.log('Cart Recovery App loaded');
  
  // Auto-hide alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      alert.style.transition = 'opacity 0.3s';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });
});
