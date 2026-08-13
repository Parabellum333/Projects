// Background service worker - gestionează alarmele, notificările și comunicarea cu backend-ul

const API_URL = 'http://localhost:3001/api';

// Install event - setup alarms
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  // Create alarm for price checking every hour
  chrome.alarms.create('checkPrices', {
    periodInMinutes: 60
  });

  // Create alarm for cashback updates every 6 hours
  chrome.alarms.create('updateCashback', {
    periodInMinutes: 360
  });
});

// Handle alarms
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPrices') {
    checkPriceUpdates();
  } else if (alarm.name === 'updateCashback') {
    updateCashbackOffers();
  }
});

// Check for price updates on tracked products
async function checkPriceUpdates() {
  try {
    const response = await fetch(`${API_URL}/products/check-prices`);
    if (response.ok) {
      const data = await response.json();
      if (data.alerts && data.alerts.length > 0) {
        sendPriceAlertNotifications(data.alerts);
      }
    }
  } catch (error) {
    console.error('Error checking prices:', error);
    // Fallback to local storage
    checkLocalPriceUpdates();
  }
}

async function checkLocalPriceUpdates() {
  chrome.storage.local.get(['trackedProducts'], (result) => {
    const products = result.trackedProducts || [];
    products.forEach(product => {
      if (product.targetPrice && product.price <= product.targetPrice) {
        showNotification(
          'Preț scăzut!',
          `${product.name} este acum la ${product.price} ${product.currency || 'RON'}`
        );
      }
    });
  });
}

// Update cashback offers
async function updateCashbackOffers() {
  try {
    await fetch(`${API_URL}/cashback/update`);
  } catch (error) {
    console.error('Error updating cashback offers:', error);
  }
}

// Send notifications for price alerts
function sendPriceAlertNotifications(alerts) {
  alerts.forEach(alert => {
    showNotification(
      '🔔 Alertă Preț',
      `${alert.productName}: Prețul a scăzut la ${alert.newPrice} ${alert.currency || 'RON'} (era ${alert.oldPrice})`
    );
  });
}

// Show browser notification
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: title,
    message: message,
    priority: 2
  }, (notificationId) => {
    console.log('Notification created:', notificationId);
  });
}

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'productDetected') {
    console.log('Product detected:', request.product);
    // Save to storage
    chrome.storage.local.set({ currentProduct: request.product });
    sendResponse({ success: true });
  } else if (request.action === 'priceChanged') {
    console.log('Price changed:', request);
    // Check if this product is being tracked
    chrome.storage.local.get(['trackedProducts'], (result) => {
      const products = result.trackedProducts || [];
      const trackedProduct = products.find(p => p.url === request.product.url);
      
      if (trackedProduct && request.newPrice <= trackedProduct.targetPrice) {
        showNotification(
          'Preț scăzut!',
          `${request.product.name} este acum la ${request.newPrice} ${request.product.currency || 'RON'}`
        );
      }
    });
    sendResponse({ success: true });
  } else if (request.action === 'getTrackedProducts') {
    chrome.storage.local.get(['trackedProducts'], (result) => {
      sendResponse(result.trackedProducts || []);
    });
    return true;
  } else if (request.action === 'addTrackedProduct') {
    chrome.storage.local.get(['trackedProducts'], (result) => {
      const products = result.trackedProducts || [];
      products.push(request.product);
      chrome.storage.local.set({ trackedProducts: products }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  } else if (request.action === 'removeTrackedProduct') {
    chrome.storage.local.get(['trackedProducts'], (result) => {
      const products = (result.trackedProducts || []).filter(p => p.id !== request.productId);
      chrome.storage.local.set({ trackedProducts: products }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }
  return true;
});

// Handle tab updates - detect when user navigates to a product page
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if it's likely a product page
    const productPagePatterns = [
      /\/product\//i,
      /\/p\//i,
      /\/item\//i,
      /\?product=/i,
      /shop/i,
      /store/i
    ];

    const isProductPage = productPagePatterns.some(pattern => pattern.test(tab.url));
    
    if (isProductPage) {
      // Inject content script if needed
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      }).catch(err => {
        console.log('Script already injected or error:', err);
      });
    }
  }
});

// Notification click handler
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.notifications.clear(notificationId);
  // Could open the product page here
});

console.log('Price Tracker & Cashback: Background service worker loaded');
