// Main JavaScript for Marketing & Ads Platform

document.addEventListener('DOMContentLoaded', function() {
  console.log('MarketingAI Platform loaded');
  
  // Initialize tooltips
  initTooltips();
  
  // Initialize form validation
  initFormValidation();
  
  // Initialize AJAX handlers
  initAJAXHandlers();
});

// Tooltip initialization
function initTooltips() {
  const tooltipElements = document.querySelectorAll('[data-tooltip]');
  tooltipElements.forEach(el => {
    el.addEventListener('mouseenter', showTooltip);
    el.addEventListener('mouseleave', hideTooltip);
  });
}

function showTooltip(e) {
  const tooltip = e.target.getAttribute('data-tooltip');
  const tooltipEl = document.createElement('div');
  tooltipEl.className = 'tooltip';
  tooltipEl.textContent = tooltip;
  document.body.appendChild(tooltipEl);
  
  const rect = e.target.getBoundingClientRect();
  tooltipEl.style.position = 'absolute';
  tooltipEl.style.left = rect.left + 'px';
  tooltipEl.style.top = (rect.bottom + 5) + 'px';
}

function hideTooltip() {
  const tooltip = document.querySelector('.tooltip');
  if (tooltip) tooltip.remove();
}

// Form validation
function initFormValidation() {
  const forms = document.querySelectorAll('form[data-validate]');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      if (!validateForm(this)) {
        e.preventDefault();
      }
    });
  });
}

function validateForm(form) {
  let isValid = true;
  const inputs = form.querySelectorAll('[required]');
  
  inputs.forEach(input => {
    if (!input.value.trim()) {
      isValid = false;
      input.classList.add('error');
    } else {
      input.classList.remove('error');
    }
  });
  
  return isValid;
}

// AJAX handlers
function initAJAXHandlers() {
  // Handle AJAX form submissions
  const ajaxForms = document.querySelectorAll('form[data-ajax]');
  ajaxForms.forEach(form => {
    form.addEventListener('submit', handleAjaxSubmit);
  });
  
  // Handle delete buttons
  const deleteButtons = document.querySelectorAll('[data-delete]');
  deleteButtons.forEach(btn => {
    btn.addEventListener('click', handleDelete);
  });
}

async function handleAjaxSubmit(e) {
  e.preventDefault();
  
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.innerHTML;
  
  // Show loading state
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner"></span> Se încarcă...';
  
  try {
    const response = await fetch(form.action, {
      method: form.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    
    const result = await response.json();
    
    if (result.success) {
      showAlert('success', result.message || 'Operație reușită!');
      if (form.dataset.redirect) {
        window.location.href = form.dataset.redirect;
      }
    } else {
      showAlert('error', result.error || 'A apărut o eroare');
    }
  } catch (error) {
    showAlert('error', 'Eroare de conexiune');
    console.error('AJAX error:', error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

async function handleDelete(e) {
  e.preventDefault();
  
  const btn = e.target.closest('[data-delete]');
  const url = btn.getAttribute('data-delete');
  const confirmMsg = btn.getAttribute('data-confirm') || 'Ești sigur că vrei să ștergi acest element?';
  
  if (!confirm(confirmMsg)) return;
  
  try {
    const response = await fetch(url, {
      method: 'DELETE',
    });
    
    const result = await response.json();
    
    if (result.success) {
      showAlert('success', 'Element șters cu succes');
      btn.closest('tr')?.remove();
      btn.closest('.card')?.remove();
    } else {
      showAlert('error', result.error || 'Eroare la ștergere');
    }
  } catch (error) {
    showAlert('error', 'Eroare de conexiune');
  }
}

// Show alert message
function showAlert(type, message) {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.innerHTML = `
    <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
    <span>${message}</span>
  `;
  
  const container = document.querySelector('.content-area') || document.body;
  container.insertBefore(alertDiv, container.firstChild);
  
  setTimeout(() => {
    alertDiv.style.opacity = '0';
    alertDiv.style.transition = 'opacity 0.3s';
    setTimeout(() => alertDiv.remove(), 300);
  }, 5000);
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
  return new Date(dateString).toLocaleDateString('ro-RO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// Copy to clipboard
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showAlert('success', 'Copiat în clipboard!');
  } catch (err) {
    showAlert('error', 'Eroare la copiere');
  }
}

// API helper functions
const API = {
  async get(url) {
    const response = await fetch(url);
    return response.json();
  },
  
  async post(url, data) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },
  
  async put(url, data) {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },
  
  async delete(url) {
    const response = await fetch(url, { method: 'DELETE' });
    return response.json();
  }
};

// Chart.js helper (if charts are needed)
function createChart(ctx, config) {
  if (typeof Chart !== 'undefined') {
    return new Chart(ctx, config);
  }
  console.warn('Chart.js not loaded');
  return null;
}

// Export for use in other scripts
window.MarketingAI = {
  showAlert,
  formatCurrency,
  formatDate,
  copyToClipboard,
  API
};
