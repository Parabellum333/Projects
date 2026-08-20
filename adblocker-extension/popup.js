// Elemente DOM
const toggleSwitch = document.getElementById('toggleSwitch');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const blockedCountEl = document.getElementById('blockedCount');
const domainCountEl = document.getElementById('domainCount');
const domainInput = document.getElementById('domainInput');
const addDomainBtn = document.getElementById('addDomainBtn');
const domainList = document.getElementById('domainList');
const resetCountBtn = document.getElementById('resetCountBtn');

// Încarcă starea inițială
function loadStatus() {
  chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
    if (response) {
      updateUI(response);
    }
  });
}

// Actualizează interfața
function updateUI(status) {
  // Toggle switch
  toggleSwitch.checked = status.isEnabled;
  
  // Status indicator
  if (status.isEnabled) {
    statusIndicator.className = 'status-indicator status-on';
    statusText.textContent = 'Activat';
  } else {
    statusIndicator.className = 'status-indicator status-off';
    statusText.textContent = 'Dezactivat';
  }
  
  // Blocked count
  blockedCountEl.textContent = status.blockedCount;
  
  // Custom domains
  domainCountEl.textContent = status.customDomains.length;
  renderDomainList(status.customDomains);
}

// Randare listă domenii
function renderDomainList(domains) {
  if (domains.length === 0) {
    domainList.innerHTML = '<div class="empty-message">Nu există domenii custom</div>';
    return;
  }
  
  domainList.innerHTML = domains.map(domain => `
    <div class="domain-item">
      <span>${escapeHtml(domain)}</span>
      <button class="btn btn-danger" data-domain="${escapeHtml(domain)}">Șterge</button>
    </div>
  `).join('');
  
  // Adaugă event listeners pentru butoanele de ștergere
  domainList.querySelectorAll('.btn-danger').forEach(btn => {
    btn.addEventListener('click', () => {
      const domain = btn.getAttribute('data-domain');
      removeCustomDomain(domain);
    });
  });
}

// Escape HTML pentru securitate
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Toggle ON/OFF
toggleSwitch.addEventListener('change', () => {
  const enabled = toggleSwitch.checked;
  chrome.runtime.sendMessage({ 
    action: 'toggle', 
    enabled 
  }, (response) => {
    if (response && response.success) {
      updateUIStatus(enabled);
    }
  });
});

// Actualizează doar statusul UI
function updateUIStatus(enabled) {
  if (enabled) {
    statusIndicator.className = 'status-indicator status-on';
    statusText.textContent = 'Activat';
  } else {
    statusIndicator.className = 'status-indicator status-off';
    statusText.textContent = 'Dezactivat';
  }
}

// Adaugă domeniu custom
addDomainBtn.addEventListener('click', () => {
  const domain = domainInput.value.trim();
  if (domain) {
    chrome.runtime.sendMessage({ 
      action: 'addCustomDomain', 
      domain 
    }, (response) => {
      if (response && response.success) {
        domainInput.value = '';
        loadStatus();
      } else {
        alert(response?.error || 'Eroare la adăugarea domeniului');
      }
    });
  }
});

// Enter key pentru adăugare domeniu
domainInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addDomainBtn.click();
  }
});

// Șterge domeniu custom
function removeCustomDomain(domain) {
  chrome.runtime.sendMessage({ 
    action: 'removeCustomDomain', 
    domain 
  }, (response) => {
    if (response && response.success) {
      loadStatus();
    } else {
      alert(response?.error || 'Eroare la ștergerea domeniului');
    }
  });
}

// Resetează contorul
resetCountBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'resetCount' }, (response) => {
    if (response && response.success) {
      blockedCountEl.textContent = '0';
    }
  });
});

// Încarcă starea la deschidere
loadStatus();
