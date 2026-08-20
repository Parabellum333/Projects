// Client-side JavaScript for Instagram Follower Tracker

// Auto-refresh chart data every 5 minutes on dashboard
document.addEventListener('DOMContentLoaded', function() {
    const isDashboard = window.location.pathname === '/';
    
    if (isDashboard) {
        // Refresh chart data periodically
        setInterval(refreshChartData, 300000); // 5 minutes
        
        // Show notification badge count
        updateNotificationBadge();
    }
});

// Fetch and update chart data
async function refreshChartData() {
    try {
        const response = await fetch('/api/chart-data?days=30');
        const result = await response.json();
        
        if (result.success) {
            console.log('Chart data refreshed:', result.data.length, 'records');
            // Could update chart dynamically here if needed
        }
    } catch (error) {
        console.error('Failed to refresh chart data:', error);
    }
}

// Update notification badge in navbar
async function updateNotificationBadge() {
    try {
        // Badge is already rendered server-side, but could be updated via AJAX
        const badge = document.querySelector('.nav-links .badge');
        if (badge) {
            const count = parseInt(badge.textContent);
            if (count > 0) {
                badge.style.display = 'inline-block';
            }
        }
    } catch (error) {
        console.error('Failed to update notification badge:', error);
    }
}

// Confirmation dialog for destructive actions
function confirmAction(message) {
    return confirm(message || 'Ești sigur că vrei să continui?');
}

// Format numbers with locale
function formatNumber(num) {
    return new Intl.NumberFormat('ro-RO').format(num);
}

// Format date
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('ro-RO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Copy to clipboard utility
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copiat în clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#6366f1'};
        color: white;
        border-radius: 0.5rem;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add CSS animation for toast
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

// Export helper functions
window.IGTracker = {
    formatNumber,
    formatDate,
    copyToClipboard,
    showToast,
    confirmAction
};

console.log('📊 Instagram Follower Tracker loaded successfully');
