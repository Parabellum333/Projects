// Instagram All-in-One Frontend JavaScript

document.addEventListener('DOMContentLoaded', function() {
  // Auto-dismiss alerts
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.transition = 'opacity 0.3s';
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });

  // Confirm delete actions
  document.querySelectorAll('[data-confirm]').forEach(btn => {
    btn.addEventListener('click', function(e) {
      const message = this.getAttribute('data-confirm') || 'Are you sure?';
      if (!confirm(message)) {
        e.preventDefault();
      }
    });
  });

  // Hashtag generator
  const hashtagForm = document.getElementById('hashtagGeneratorForm');
  if (hashtagForm) {
    hashtagForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      const formData = new FormData(this);
      const response = await fetch('/hashtags/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(formData))
      });
      
      const result = await response.json();
      if (result.success) {
        document.getElementById('generatedHashtags').value = result.hashtags.join(' ');
      }
    });
  }

  // Copy to clipboard
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', function() {
      const target = document.querySelector(this.getAttribute('data-copy'));
      if (target) {
        navigator.clipboard.writeText(target.value).then(() => {
          const originalText = this.textContent;
          this.textContent = 'Copied!';
          setTimeout(() => this.textContent = originalText, 2000);
        });
      }
    });
  });

  // Chart initialization for analytics
  const followerChart = document.getElementById('followerChart');
  if (followerChart && typeof Chart !== 'undefined') {
    const ctx = followerChart.getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Followers',
          data: [],
          borderColor: '#405DE6',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        }
      }
    });
  }
});

// Utility functions
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}
