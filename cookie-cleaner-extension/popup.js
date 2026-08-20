// Cookie Cleaner - Popup Script
// Gestionează interfața utilizatorului

document.addEventListener('DOMContentLoaded', () => {
  const enableToggle = document.getElementById('enableToggle');
  const totalDeletedEl = document.getElementById('totalDeleted');
  const lastCleanupEl = document.getElementById('lastCleanup');
  const domainInput = document.getElementById('domainInput');
  const addDomainBtn = document.getElementById('addDomainBtn');
  const domainList = document.getElementById('domainList');
  const cleanupBtn = document.getElementById('cleanupBtn');
  const resetBtn = document.getElementById('resetBtn');
  const statusMessage = document.getElementById('statusMessage');

  // Încarcă setările inițiale
  loadSettings();
  loadStats();

  // Ascultă mesajele de la background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'cookiesDeleted') {
      loadStats();
      showStatus(`${message.count} cookie-uri șterse!`);
    }
  });

  // Toggle ON/OFF
  enableToggle.addEventListener('change', () => {
    chrome.runtime.sendMessage({ 
      action: 'toggleEnabled', 
      value: enableToggle.checked 
    }, () => {
      showStatus(enableToggle.checked ? 'Curățare activată' : 'Curățare dezactivată');
    });
  });

  // Adaugă domeniu exclus
  addDomainBtn.addEventListener('click', addExcludedDomain);
  domainInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addExcludedDomain();
    }
  });

  // Curăță acum
  cleanupBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'cleanupNow' }, (response) => {
      if (response && response.success) {
        loadStats();
        showStatus('Curățare completă efectuată!');
      }
    });
  });

  // Resetează statisticile
  resetBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'resetStats' }, (response) => {
      if (response && response.success) {
        loadStats();
        showStatus('Statistici resetate!');
      }
    });
  });

  function loadSettings() {
    chrome.runtime.sendMessage({ action: 'getSettings' }, (settings) => {
      if (settings) {
        enableToggle.checked = settings.isEnabled;
        renderDomainList(settings.excludedDomains);
      }
    });
  }

  function loadStats() {
    chrome.runtime.sendMessage({ action: 'getStats' }, (stats) => {
      if (stats) {
        totalDeletedEl.textContent = stats.totalDeleted || 0;
        if (stats.lastCleanup) {
          const date = new Date(stats.lastCleanup);
          lastCleanupEl.textContent = date.toLocaleString('ro-RO');
        } else {
          lastCleanupEl.textContent = '-';
        }
      }
    });
  }

  function addExcludedDomain() {
    let domain = domainInput.value.trim().toLowerCase();
    
    if (!domain) {
      showStatus('Introdu un domeniu valid!');
      return;
    }

    // Elimină www. și orice path
    try {
      if (domain.includes('/')) {
        domain = new URL(domain.startsWith('http') ? domain : 'https://' + domain).hostname;
      }
      domain = domain.replace('www.', '');
    } catch (e) {
      // Domeniu invalid, încearcă să-l folosim așa cum e
    }

    if (!domain || domain.length > 253) {
      showStatus('Domeniu invalid!');
      return;
    }

    chrome.runtime.sendMessage({ 
      action: 'addExcludedDomain', 
      domain: domain 
    }, (response) => {
      if (response && response.success) {
        renderDomainList(response.excludedDomains);
        domainInput.value = '';
        showStatus(`Domeniul ${domain} a fost exclus!`);
      }
    });
  }

  function removeExcludedDomain(domain) {
    chrome.runtime.sendMessage({ 
      action: 'removeExcludedDomain', 
      domain: domain 
    }, (response) => {
      if (response && response.success) {
        renderDomainList(response.excludedDomains);
        showStatus(`Domeniul ${domain} nu mai este exclus!`);
      }
    });
  }

  function renderDomainList(domains) {
    domainList.innerHTML = '';

    if (!domains || domains.length === 0) {
      domainList.innerHTML = '<div class="empty-list">Nu există site-uri excluse</div>';
      return;
    }

    domains.forEach(domain => {
      const item = document.createElement('div');
      item.className = 'domain-item';
      item.innerHTML = `
        <span>🔒 ${domain}</span>
        <span class="domain-remove" data-domain="${domain}">✕</span>
      `;
      
      item.querySelector('.domain-remove').addEventListener('click', () => {
        removeExcludedDomain(domain);
      });
      
      domainList.appendChild(item);
    });
  }

  function showStatus(message) {
    statusMessage.textContent = message;
    statusMessage.classList.add('success');
    
    setTimeout(() => {
      statusMessage.classList.remove('success');
    }, 3000);
  }
});
