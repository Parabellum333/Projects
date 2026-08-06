// TikTok Scheduler - Frontend JavaScript

// Utility function for formatting numbers
function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('ro-RO').format(num);
}

// Utility function for formatting dates
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('ro-RO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  // Add smooth scrolling to all links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Auto-hide alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      alert.style.transition = 'opacity 0.5s';
      setTimeout(() => alert.remove(), 500);
    }, 5000);
  });

  // Form validation enhancement
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      const requiredFields = form.querySelectorAll('[required]');
      let isValid = true;
      
      requiredFields.forEach(field => {
        if (!field.value.trim()) {
          isValid = false;
          field.style.borderColor = 'var(--error)';
        } else {
          field.style.borderColor = 'rgba(255, 255, 255, 0.2)';
        }
      });
      
      if (!isValid) {
        e.preventDefault();
        alert('Te rog completează toate câmpurile obligatorii');
      }
    });
  });

  // Character count for textareas
  const textareas = document.querySelectorAll('textarea[maxlength]');
  textareas.forEach(textarea => {
    textarea.addEventListener('input', function() {
      const maxLength = this.getAttribute('maxlength');
      const currentLength = this.value.length;
      const countDisplay = this.parentElement.querySelector('.char-count span');
      
      if (countDisplay) {
        countDisplay.textContent = currentLength;
        
        if (currentLength > maxLength * 0.9) {
          countDisplay.style.color = 'var(--error)';
        } else {
          countDisplay.style.color = 'var(--text-secondary)';
        }
      }
    });
  });
});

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
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'A apărut o eroare');
    }
    
    return data;
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
}

// Chart data formatter (if using external chart library)
function prepareChartData(analyticsData) {
  return {
    labels: analyticsData.map(d => new Date(d.date).toLocaleDateString('ro-RO', { 
      day: 'numeric', 
      month: 'short' 
    })),
    datasets: [{
      label: 'Vizualizări',
      data: analyticsData.map(d => d.views || 0),
      borderColor: '#fe2c55',
      backgroundColor: 'rgba(254, 44, 85, 0.1)',
      tension: 0.4
    }, {
      label: 'Like-uri',
      data: analyticsData.map(d => d.likes || 0),
      borderColor: '#25f4ee',
      backgroundColor: 'rgba(37, 244, 238, 0.1)',
      tension: 0.4
    }]
  };
}

// Export functionality
function exportToCSV(data, filename) {
  const csvRows = [];
  
  // Get headers
  const headers = Object.keys(data[0]);
  csvRows.push(headers.join(','));
  
  // Get values
  for (const row of data) {
    const values = headers.map(header => {
      const value = row[header];
      // Escape quotes and wrap in quotes if contains comma
      const escaped = ('' + value).replace(/"/g, '\\"');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  }
  
  // Download
  const csv = csvRows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('hidden', '');
  a.setAttribute('href', url);
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

console.log('TikTok Scheduler initialized');
