// Main JavaScript file for Meeting Summarizer AI

document.addEventListener('DOMContentLoaded', function() {
  // Auto-hide alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });

  // Modal close on outside click
  window.onclick = function(event) {
    const modal = document.getElementById('uploadModal');
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  };

  // File input change handler
  const fileInput = document.getElementById('meetingFile');
  const fileNameDisplay = document.getElementById('fileName');
  
  if (fileInput) {
    fileInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (file) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
        fileNameDisplay.textContent = `${file.name} (${sizeMB} MB)`;
        fileNameDisplay.style.display = 'block';
        
        // Validate file size (50MB limit)
        if (file.size > 50 * 1024 * 1024) {
          alert('Fișierul depășește limita de 50MB');
          fileInput.value = '';
          fileNameDisplay.style.display = 'none';
        }
      }
    });
  }
});
