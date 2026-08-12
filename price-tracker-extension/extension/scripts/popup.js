// Popup script pentru interfața extensiei
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadTrackedProducts();
  loadSettings();
  
  // Adaugă produs nou
  document.getElementById('add-btn').addEventListener('click', addProduct);
  
  // Salvează setări API
  document.getElementById('save-api-key').addEventListener('click', saveApiKey);
  
  // Schimbă setări
  document.getElementById('price-alerts').addEventListener('change', saveSettings);
  document.getElementById('cashback-enabled').addEventListener('change', saveSettings);
  document.getElementById('check-interval').addEventListener('change', saveSettings);
  
  // Selectează produs pentru istoric
  document.getElementById('product-select').addEventListener('change', showPriceHistory);
});

// Inițializare tab-uri
function initTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;
      
      // Remove active from all
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      // Add active to current
      btn.classList.add('active');
      document.getElementById(tabId).classList.add('active');
      
      // Reload data based on tab
      if (tabId === 'tracked') {
        loadTrackedProducts();
      } else if (tabId === 'history') {
        loadProductSelect();
      }
    });
  });
}

// Încarcă produsele urmărite
async function loadTrackedProducts() {
  const productsList = document.getElementById('products-list');
  productsList.innerHTML = '<p class="empty-state">Se încarcă...</p>';
  
  chrome.runtime.sendMessage({ action: 'getTrackedProducts' }, (response) => {
    if (response && response.products && response.products.length > 0) {
      productsList.innerHTML = response.products.map(product => `
        <div class="product-item" data-id="${product.id}">
          <div class="product-header">
            <div class="product-name">${escapeHtml(product.name)}</div>
            <div class="product-price">${product.currentPrice.toFixed(2)} RON</div>
          </div>
          <div class="product-url">${escapeHtml(product.url)}</div>
          <div class="product-actions">
            <button class="btn-small btn-view" onclick="viewProduct('${product.id}')">Istoric</button>
            <button class="btn-small btn-delete" onclick="deleteProduct('${product.id}')">Șterge</button>
          </div>
        </div>
      `).join('');
    } else {
      productsList.innerHTML = '<p class="empty-state">Nu ai produse urmărite încă.</p>';
    }
  });
}

// Adaugă produs nou
function addProduct() {
  const urlInput = document.getElementById('product-url');
  const url = urlInput.value.trim();
  
  if (!url) {
    alert('Te rog introdu un URL valid');
    return;
  }
  
  // Trimite mesaj către background script pentru a extrage informațiile
  chrome.runtime.sendMessage({ action: 'getProductInfo', url }, (response) => {
    if (response && response.error) {
      // Dacă nu se pot extrage date automat, cere utilizatorului să introducă manual
      const name = prompt('Nume produs:', 'Produs');
      const price = parseFloat(prompt('Preț:', '0'));
      
      if (name && !isNaN(price)) {
        trackProduct({ name, price, url });
      }
    } else if (response && response.name && response.price) {
      trackProduct(response);
    } else {
      alert('Nu s-au putut extrage datele produsului. Încearcă din nou.');
    }
    
    urlInput.value = '';
  });
}

// Urmărește un produs
function trackProduct(product) {
  chrome.runtime.sendMessage(
    { action: 'trackProduct', product },
    (response) => {
      if (response && response.success) {
        alert(response.message);
        loadTrackedProducts();
      } else {
        alert(response?.message || 'Eroare la adăugarea produsului');
      }
    }
  );
}

// Șterge un produs
function deleteProduct(productId) {
  if (!confirm('Ești sigur că vrei să ștergi acest produs?')) {
    return;
  }
  
  chrome.runtime.sendMessage(
    { action: 'removeProduct', productId },
    (response) => {
      if (response && response.success) {
        loadTrackedProducts();
        loadProductSelect();
      } else {
        alert('Eroare la ștergerea produsului');
      }
    }
  );
}

// Vizualizează istoricul unui produs
function viewProduct(productId) {
  // Switch to history tab
  document.querySelector('[data-tab="history"]').click();
  
  // Select product in dropdown
  const select = document.getElementById('product-select');
  select.value = productId;
  
  // Show history
  showPriceHistory();
}

// Încarcă dropdown-ul pentru istoric
function loadProductSelect() {
  chrome.runtime.sendMessage({ action: 'getTrackedProducts' }, (response) => {
    const select = document.getElementById('product-select');
    select.innerHTML = '<option value="">Selectează un produs</option>';
    
    if (response && response.products && response.products.length > 0) {
      response.products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = product.name;
        select.appendChild(option);
      });
    }
  });
}

// Afișează istoricul prețurilor
function showPriceHistory() {
  const productId = document.getElementById('product-select').value;
  const chartContainer = document.getElementById('price-chart');
  
  if (!productId) {
    chartContainer.innerHTML = '<p class="empty-state">Selectează un produs pentru a vedea istoricul prețurilor.</p>';
    return;
  }
  
  chrome.runtime.sendMessage({ action: 'getTrackedProducts' }, (response) => {
    if (response && response.products) {
      const product = response.products.find(p => p.id === productId);
      
      if (product && product.priceHistory && product.priceHistory.length > 0) {
        // Sortează istoricul după dată
        const history = [...product.priceHistory].sort((a, b) => 
          new Date(b.timestamp) - new Date(a.timestamp)
        );
        
        chartContainer.innerHTML = `
          <h3 style="margin-bottom: 12px; font-size: 14px;">${escapeHtml(product.name)}</h3>
          <div class="price-history">
            ${history.map(entry => `
              <div class="price-history-item">
                <span class="price-date">${formatDate(entry.timestamp)}</span>
                <span class="price-value">${entry.price.toFixed(2)} RON</span>
              </div>
            `).join('')}
          </div>
        `;
      } else {
        chartContainer.innerHTML = '<p class="empty-state">Nu există istoric de prețuri pentru acest produs.</p>';
      }
    }
  });
}

// Încarcă setările
function loadSettings() {
  chrome.storage.local.get(['priceAlerts', 'cashbackEnabled', 'checkInterval', 'apiKey'], (data) => {
    if (data.priceAlerts !== undefined) {
      document.getElementById('price-alerts').checked = data.priceAlerts;
    }
    if (data.cashbackEnabled !== undefined) {
      document.getElementById('cashback-enabled').checked = data.cashbackEnabled;
    }
    if (data.checkInterval !== undefined) {
      document.getElementById('check-interval').value = data.checkInterval.toString();
    }
    if (data.apiKey !== undefined) {
      document.getElementById('api-key').value = data.apiKey;
    }
  });
}

// Salvează setările
function saveSettings() {
  const settings = {
    priceAlerts: document.getElementById('price-alerts').checked,
    cashbackEnabled: document.getElementById('cashback-enabled').checked,
    checkInterval: parseInt(document.getElementById('check-interval').value)
  };
  
  chrome.storage.local.set(settings, () => {
    // Actualizează alarma cu noul interval
    chrome.alarms.clear('checkPrices', () => {
      chrome.alarms.create('checkPrices', {
        periodInMinutes: settings.checkInterval
      });
    });
  });
}

// Salvează cheia API
function saveApiKey() {
  const apiKey = document.getElementById('api-key').value.trim();
  
  if (!apiKey) {
    alert('Te rog introdu o cheie API validă');
    return;
  }
  
  chrome.storage.local.set({ apiKey }, () => {
    alert('Cheie API salvată cu succes!');
  });
}

// Utilitare
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('ro-RO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Expose functions for inline onclick handlers
window.deleteProduct = deleteProduct;
window.viewProduct = viewProduct;
