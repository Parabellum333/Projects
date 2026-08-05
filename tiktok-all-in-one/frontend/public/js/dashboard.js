// Dashboard JavaScript

document.addEventListener('DOMContentLoaded', () => {
  console.log('Dashboard loaded');
  
  // Add active class to current nav item
  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.getAttribute('href') === currentPath) {
      item.classList.add('active');
    }
  });
  
  // Load dynamic data if available
  loadDashboardData();
});

async function loadDashboardData() {
  try {
    // Fetch stats from API
    const response = await fetch('/api/dashboard/stats');
    if (response.ok) {
      const data = await response.json();
      updateStats(data);
    }
  } catch (error) {
    console.log('Could not load dashboard data:', error);
  }
}

function updateStats(data) {
  // Update stat cards with real data
  if (data.products) {
    document.querySelector('.stat-card:nth-child(1) h3').textContent = data.products;
  }
  if (data.campaigns) {
    document.querySelector('.stat-card:nth-child(2) h3').textContent = data.campaigns;
  }
}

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
  return date.toLocaleDateString('ro-RO');
}
