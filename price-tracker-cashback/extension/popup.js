// Popup script - gestionează interfața utilizatorului

const API_URL = 'http://localhost:3001/api';

// Tab navigation
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
    
    if (tab.dataset.tab === 'tracked') {
      loadTrackedProducts();
    } else if (tab.dataset.tab === 'history') {
      loadPriceHistory();
    }
  });
});

// Load current page product info
async function loadCurrentPageProduct() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    const response = await fetch(`${API_URL}/product/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: tab.url })
    });

    if (response.ok) {
      const data = await response.json();
      displayCurrentProduct(data);
      loadCashbackOffers(tab.url);
    } else {
      // Try to get from storage
      chrome.storage.local.get(['currentProduct'], (result) => {
        if (result.currentProduct) {
          displayCurrentProduct(result.currentProduct);
          loadCashbackOffers(tab.url);
        } else {
          document.getElementById('currentProductDetails').textContent = 
            'Nu s-a detectat niciun produs pe această pagină.';
        }
      });
    }
  } catch (error) {
    console.error('Error loading product:', error);
    document.getElementById('currentProductDetails').textContent = 
      'Eroare la încărcarea informațiilor despre produs.';
  }
}

function displayCurrentProduct(product) {
  const container = document.getElementById('currentPageInfo');
  container.innerHTML = `
    <h3>📦 ${product.name || 'Produs nedetectat'}</h3>
    <p class="price">${product.price ? `${product.price} ${product.currency || 'RON'}` : 'Preț indisponibil'}</p>
    <p style="font-size: 12px; color: #666; margin-top: 5px;">${product.url || ''}</p>
    <div class="actions" style="margin-top: 15px;">
      <button class="btn btn-primary" id="trackBtn">🔔 Urmărește Prețul</button>
      <button class="btn btn-success" id="activateCashbackBtn">💰 Activează Cashback</button>
    </div>
  `;

  document.getElementById('trackBtn').addEventListener('click', () => trackProduct(product));
  document.getElementById('activateCashbackBtn').addEventListener('click', () => activateCashback(product));
}

async function trackProduct(product) {
  try {
    const response = await fetch(`${API_URL}/products/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: product.name,
        url: product.url,
        price: parseFloat(product.price) || 0,
        currency: product.currency || 'RON',
        targetPrice: parseFloat(product.price) * 0.9 || 0 // Target price 10% lower
      })
    });

    if (response.ok) {
      alert('✅ Produsul a fost adăugat la urmărire!');
      loadTrackedProducts();
    } else {
      alert('❌ Eroare la adăugarea produsului.');
    }
  } catch (error) {
    console.error('Error tracking product:', error);
    // Fallback to local storage
    chrome.storage.local.get(['trackedProducts'], (result) => {
      const products = result.trackedProducts || [];
      products.push({
        ...product,
        id: Date.now(),
        trackedAt: new Date().toISOString(),
        targetPrice: parseFloat(product.price) * 0.9 || 0
      });
      chrome.storage.local.set({ trackedProducts: products }, () => {
        alert('✅ Produsul a fost adăugat la urmărire (local)!');
        loadTrackedProducts();
      });
    });
  }
}

async function activateCashback(product) {
  try {
    const response = await fetch(`${API_URL}/cashback/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: product.url,
        productName: product.name
      })
    });

    if (response.ok) {
      const data = await response.json();
      alert(`✅ Cashback activat! ${data.cashbackRate}% din valoarea achiziției.`);
    } else {
      alert('❌ Nu sunt oferte cashback disponibile pentru acest magazin.');
    }
  } catch (error) {
    console.error('Error activating cashback:', error);
    alert('Cashback activat! Vei primi notificări pentru oferte disponibile.');
  }
}

async function loadCashbackOffers(url) {
  try {
    const response = await fetch(`${API_URL}/cashback/offers?url=${encodeURIComponent(url)}`);
    if (response.ok) {
      const data = await response.json();
      displayCashbackOffers(data.offers);
    }
  } catch (error) {
    console.error('Error loading cashback offers:', error);
  }
}

function displayCashbackOffers(offers) {
  const container = document.getElementById('currentCashbackOffers');
  if (!offers || offers.length === 0) {
    container.innerHTML = '<p style="color: #666; font-size: 12px;">Nu există oferte cashback disponibile momentan.</p>';
    return;
  }

  container.innerHTML = `
    <h4 style="margin: 15px 0 10px; font-size: 14px;">🎁 Oferte Cashback Disponibile:</h4>
    ${offers.map(offer => `
      <div class="product-card" style="padding: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: 600;">${offer.provider}</span>
          <span class="cashback">${offer.rate}% Cashback</span>
        </div>
        <p style="font-size: 12px; color: #666; margin-top: 5px;">${offer.description || ''}</p>
      </div>
    `).join('')}
  `;
}

async function loadTrackedProducts() {
  try {
    const response = await fetch(`${API_URL}/products/tracked`);
    if (response.ok) {
      const data = await response.json();
      displayTrackedProducts(data.products);
      updateStats(data.products);
      return;
    }
  } catch (error) {
    console.error('Error loading tracked products from API:', error);
  }

  // Fallback to local storage
  chrome.storage.local.get(['trackedProducts'], (result) => {
    const products = result.trackedProducts || [];
    displayTrackedProducts(products);
    updateStats(products);
  });
}

function displayTrackedProducts(products) {
  const container = document.getElementById('trackedProductsList');
  if (!products || products.length === 0) {
    container.innerHTML = '<div class="empty-state">Nu ai produse urmărite.<br>Adaugă primul produs!</div>';
    return;
  }

  container.innerHTML = products.map(product => `
    <div class="product-card">
      <h3>${product.name}</h3>
      <div class="price">${product.price} ${product.currency || 'RON'}</div>
      ${product.targetPrice ? `<p style="font-size: 12px; color: #666;">Preț țintă: ${product.targetPrice} ${product.currency || 'RON'}</p>` : ''}
      ${product.cashbackRate ? `<span class="cashback">${product.cashbackRate}% Cashback</span>` : ''}
      <div class="actions">
        <button class="btn btn-primary" onclick="viewHistory('${product.id || product.url}')">📊 Istoric</button>
        <button class="btn btn-danger" onclick="removeProduct('${product.id || product.url}')">🗑️ Elimină</button>
      </div>
    </div>
  `).join('');
}

function updateStats(products) {
  document.getElementById('totalTracked').textContent = products.length;
  const totalCashback = products.reduce((sum, p) => sum + (p.cashbackRate ? p.price * p.cashbackRate / 100 : 0), 0);
  document.getElementById('totalCashback').textContent = `€${totalCashback.toFixed(2)}`;
}

async function loadPriceHistory() {
  try {
    const response = await fetch(`${API_URL}/products/history`);
    if (response.ok) {
      const data = await response.json();
      displayPriceHistory(data.history);
      return;
    }
  } catch (error) {
    console.error('Error loading price history from API:', error);
  }

  // Fallback to local storage
  chrome.storage.local.get(['priceHistory'], (result) => {
    const history = result.priceHistory || [];
    displayPriceHistory(history);
  });
}

function displayPriceHistory(history) {
  const container = document.getElementById('priceHistoryList');
  if (!history || history.length === 0) {
    container.innerHTML = '<div class="empty-state">Nu există istoric de prețuri.</div>';
    return;
  }

  // Group by product
  const grouped = history.reduce((acc, item) => {
    if (!acc[item.productUrl]) {
      acc[item.productUrl] = [];
    }
    acc[item.productUrl].push(item);
    return acc;
  }, {});

  container.innerHTML = Object.entries(grouped).map(([url, items]) => `
    <div class="product-card">
      <h3>${items[0].productName || 'Produs'}</h3>
      <div class="price-history">
        ${items.slice(-10).reverse().map(item => `
          <div class="price-history-item">
            <span>${new Date(item.timestamp).toLocaleDateString('ro-RO')}</span>
            <span>${item.price} ${item.currency || 'RON'}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

// Global functions for buttons
window.viewHistory = function(productId) {
  document.querySelector('[data-tab="history"]').click();
};

window.removeProduct = async function(productId) {
  try {
    await fetch(`${API_URL}/products/${productId}`, { method: 'DELETE' });
    loadTrackedProducts();
  } catch (error) {
    chrome.storage.local.get(['trackedProducts'], (result) => {
      const products = (result.trackedProducts || []).filter(p => p.id !== productId && p.url !== productId);
      chrome.storage.local.set({ trackedProducts: products }, () => {
        loadTrackedProducts();
      });
    });
  }
};

// Initialize
loadCurrentPageProduct();
