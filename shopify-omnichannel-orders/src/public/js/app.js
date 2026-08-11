// Main JavaScript file for Omnichannel Orders App

// Auto-dismiss alerts after 5 seconds
document.addEventListener('DOMContentLoaded', function() {
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });
});

// Confirm before bulk actions
function confirmBulkAction(action) {
  return confirm(`Are you sure you want to ${action} the selected orders?`);
}

// Format currency
function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount);
}

// Format date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Copy to clipboard
function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!');
  }).catch(err => {
    console.error('Failed to copy:', err);
  });
}

// Refresh dashboard data
function refreshDashboard() {
  location.reload();
}

// Export table data (placeholder for future implementation)
function exportTableData(format) {
  console.log(`Exporting data as ${format}...`);
  // Implementation would use libraries like:
  // - json2csv for CSV export
  // - SheetJS for Excel export
  // - pdfkit or jsPDF for PDF export
}
