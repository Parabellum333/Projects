// Main JavaScript file for Keyword Tracker

document.addEventListener('DOMContentLoaded', function() {
  // Auto-hide alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      setTimeout(() => alert.remove(), 300);
    }, 5000);
  });

  // Confirm delete actions
  const deleteForms = document.querySelectorAll('form[onsubmit*="confirm"]');
  deleteForms.forEach(form => {
    form.addEventListener('submit', function(e) {
      if (!confirm('Ești sigur că vrei să ștergi acest cuvânt cheie?')) {
        e.preventDefault();
      }
    });
  });

  // Textarea auto-resize
  const textareas = document.querySelectorAll('textarea');
  textareas.forEach(textarea => {
    textarea.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = (this.scrollHeight) + 'px';
    });
  });

  // Count keywords in textarea
  const keywordTextarea = document.querySelector('textarea[name="keywords"]');
  if (keywordTextarea) {
    keywordTextarea.addEventListener('input', function() {
      const count = this.value.split(/[,\n]+/).filter(k => k.trim().length > 0).length;
      const hint = document.querySelector('.hint');
      if (hint && count > 0) {
        hint.textContent = `${count} cuvinte cheie (maxim 10)`;
        if (count > 10) {
          hint.style.color = '#EF4444';
        } else {
          hint.style.color = '#6B7280';
        }
      }
    });
  }
});

// Export to CSV functionality
function exportToCSV() {
  const table = document.querySelector('table');
  if (!table) return;

  let csv = [];
  const rows = table.querySelectorAll('tr');

  rows.forEach(row => {
    const cols = row.querySelectorAll('td, th');
    const rowData = [];
    cols.forEach(col => {
      rowData.push(`"${col.innerText.replace(/"/g, '""')}"`);
    });
    csv.push(rowData.join(','));
  });

  const csvContent = csv.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'keyword-rankings.csv';
  a.click();
  window.URL.revokeObjectURL(url);
}
