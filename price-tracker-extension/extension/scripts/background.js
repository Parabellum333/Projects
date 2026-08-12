// Background service worker pentru extensie
const API_BASE_URL = 'http://localhost:3001/api';

// Instalare extensie
chrome.runtime.onInstalled.addListener(() => {
  console.log('Price Tracker extension installed');
  
  // Set alarmă pentru verificare prețuri la fiecare 30 minute
  chrome.alarms.create('checkPrices', {
    periodInMinutes: 30
  });
  
  // Inițializare storage
  chrome.storage.local.set({
    trackedProducts: [],
    priceAlerts: true,
    cashbackEnabled: true
  });
});

// Alarmă pentru verificare prețuri
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPrices') {
    checkPriceChanges();
  }
});

// Verificare modificări prețuri
async function checkPriceChanges() {
  try {
    const data = await chrome.storage.local.get(['trackedProducts']);
    const products = data.trackedProducts || [];
    
    for (const product of products) {
      const response = await fetch(`${API_BASE_URL}/products/${product.id}/price`);
      if (response.ok) {
        const priceData = await response.json();
        
        if (priceData.currentPrice < product.lastPrice) {
          // Preț scăzut - trimite notificare
          sendPriceDropNotification(product, priceData.currentPrice);
          
          // Actualizează prețul în storage
          product.lastPrice = priceData.currentPrice;
          product.priceHistory.push({
            price: priceData.currentPrice,
            timestamp: new Date().toISOString()
          });
        }
      }
    }
    
    await chrome.storage.local.set({ trackedProducts: products });
  } catch (error) {
    console.error('Error checking prices:', error);
  }
}

// Trimite notificare scădere preț
function sendPriceDropNotification(product, newPrice) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Preț scăzut!',
    message: `${product.name} costă acum ${newPrice} RON (a scăzut cu ${product.lastPrice - newPrice} RON)`
  });
}

// Mesaje de la content script sau popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getProductInfo') {
    getProductInfo(request.url).then(sendResponse);
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'trackProduct') {
    trackProduct(request.product).then(sendResponse);
    return true;
  }
  
  if (request.action === 'getCashbackOffers') {
    getCashbackOffers(request.productUrl).then(sendResponse);
    return true;
  }
  
  if (request.action === 'getTrackedProducts') {
    getTrackedProducts().then(sendResponse);
    return true;
  }
  
  if (request.action === 'removeProduct') {
    removeProduct(request.productId).then(sendResponse);
    return true;
  }
});

// Obține informații produs de pe pagină
async function getProductInfo(url) {
  try {
    const response = await fetch(`${API_BASE_URL}/products/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    
    if (response.ok) {
      return await response.json();
    }
    return { error: 'Nu s-au putut extrage datele produsului' };
  } catch (error) {
    return { error: error.message };
  }
}

// Urmărește un produs
async function trackProduct(product) {
  try {
    const data = await chrome.storage.local.get(['trackedProducts']);
    const products = data.trackedProducts || [];
    
    // Verifică dacă produsul este deja urmărit
    const exists = products.find(p => p.url === product.url);
    if (exists) {
      return { success: false, message: 'Produsul este deja urmărit' };
    }
    
    // Adaugă produsul
    const newProduct = {
      id: Date.now().toString(),
      name: product.name,
      url: product.url,
      currentPrice: product.price,
      lastPrice: product.price,
      priceHistory: [{
        price: product.price,
        timestamp: new Date().toISOString()
      }],
      targetPrice: product.targetPrice || product.price * 0.9,
      addedAt: new Date().toISOString()
    };
    
    products.push(newProduct);
    await chrome.storage.local.set({ trackedProducts: products });
    
    // Salvează și în backend
    await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProduct)
    });
    
    return { success: true, message: 'Produs adăugat la urmărite' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// Obține oferte cashback
async function getCashbackOffers(productUrl) {
  try {
    const response = await fetch(`${API_BASE_URL}/cashback/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: productUrl })
    });
    
    if (response.ok) {
      return await response.json();
    }
    return { offers: [] };
  } catch (error) {
    return { offers: [], error: error.message };
  }
}

// Obține lista de produse urmărite
async function getTrackedProducts() {
  try {
    const data = await chrome.storage.local.get(['trackedProducts']);
    return { products: data.trackedProducts || [] };
  } catch (error) {
    return { products: [], error: error.message };
  }
}

// Elimină un produs din urmărire
async function removeProduct(productId) {
  try {
    const data = await chrome.storage.local.get(['trackedProducts']);
    const products = data.trackedProducts || [];
    
    const filtered = products.filter(p => p.id !== productId);
    await chrome.storage.local.set({ trackedProducts: filtered });
    
    // Șterge și din backend
    await fetch(`${API_BASE_URL}/products/${productId}`, {
      method: 'DELETE'
    });
    
    return { success: true, message: 'Produs eliminat' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}
