// JavaScript pentru Brand Analyzer AI

document.addEventListener('DOMContentLoaded', function() {
  console.log('Brand Analyzer AI încărcat');

  // Auto-dismiss alerts după 5 secunde
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });

  // Confirmare înainte de ștergere
  const deleteButtons = document.querySelectorAll('.delete-brand, #delete-brand');
  deleteButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      if (!confirm('Ești sigur că vrei să ștergi acest brand?')) {
        e.preventDefault();
      }
    });
  });

  // Preview fișiere uploadate
  const fileInput = document.getElementById('files');
  if (fileInput) {
    fileInput.addEventListener('change', function(e) {
      const fileList = document.getElementById('file-list');
      if (fileList) {
        fileList.innerHTML = '';
        
        if (this.files.length > 0) {
          const ul = document.createElement('ul');
          let totalSize = 0;
          
          for (let i = 0; i < this.files.length; i++) {
            const li = document.createElement('li');
            const size = this.files[i].size;
            totalSize += size;
            
            let sizeText;
            if (size < 1024) {
              sizeText = `${size} B`;
            } else if (size < 1024 * 1024) {
              sizeText = `${(size / 1024).toFixed(2)} KB`;
            } else {
              sizeText = `${(size / (1024 * 1024)).toFixed(2)} MB`;
            }
            
            li.textContent = `${this.files[i].name} (${sizeText})`;
            ul.appendChild(li);
          }
          
          fileList.appendChild(ul);
          
          // Afișare total
          const totalDiv = document.createElement('div');
          totalDiv.className = 'total-size';
          let totalText;
          if (totalSize < 1024 * 1024) {
            totalText = `${(totalSize / 1024).toFixed(2)} KB`;
          } else {
            totalText = `${(totalSize / (1024 * 1024)).toFixed(2)} MB`;
          }
          totalDiv.innerHTML = `<strong>Total: ${totalText} (${this.files.length} fișiere)</strong>`;
          fileList.appendChild(totalDiv);
        }
      }
    });
  }

  // Copy prompt la click
  const promptItems = document.querySelectorAll('.prompt-item');
  promptItems.forEach(item => {
    item.addEventListener('click', function() {
      const text = this.querySelector('p').textContent;
      navigator.clipboard.writeText(text).then(() => {
        // Feedback vizual
        this.style.background = '#d1fae5';
        setTimeout(() => {
          this.style.background = '';
        }, 500);
      });
    });
    
    item.style.cursor = 'pointer';
    item.title = 'Click pentru a copia prompt-ul';
  });

  // Loading state pentru form submission
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn && !submitBtn.disabled) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-small"></span> Se procesează...';
      }
    });
  });
});

// Utilitare
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ro-RO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Export pentru utilizare în alte module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { formatDate, formatFileSize };
}
