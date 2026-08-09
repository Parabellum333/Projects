// Background service worker for Price Tracker extension

// Initialize storage and alarms when extension loads
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Price Tracker installed:', details.reason);
  
  // Set up periodic price checking alarm
  chrome.alarms.create('checkPrices', {
    periodInMinutes: 30 // Check every 30 minutes
  });
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Keep message channel open for async response
});

async function handleMessage(request, sender, sendResponse) {
  try {
    switch (request.action) {
      case 'saveProduct':
        await saveProduct(request.data);
        sendResponse({ success: true });
        break;
        
      case 'getProducts':
        const products = await getProducts();
        sendResponse({ products });
        break;
        
      case 'deleteProduct':
        await deleteProduct(request.url);
        sendResponse({ success: true });
        break;
        
      case 'updatePrice':
        await updatePrice(request.url, request.price);
        sendResponse({ success: true });
        break;
        
      case 'getPriceHistory':
        const history = await getPriceHistory(request.url);
        sendResponse({ history });
        break;
        
      case 'checkCurrentPrice':
        const currentPrice = await checkCurrentPrice(sender.tab?.id);
        sendResponse({ price: currentPrice });
        break;
        
      default:
        sendResponse({ error: 'Unknown action' });
    }
  } catch (error) {
    console.error('Error handling message:', error);
    sendResponse({ error: error.message });
  }
}

// Save product to storage
async function saveProduct(productData) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['products'], (result) => {
      const products = result.products || {};
      
      const url = productData.url;
      const existingProduct = products[url];
      
      if (!existingProduct) {
        // New product
        products[url] = {
          title: productData.title,
          url: productData.url,
          domain: productData.domain,
          currency: productData.currency,
          imageUrl: productData.imageUrl,
          currentPrice: productData.price,
          lowestPrice: productData.price,
          highestPrice: productData.price,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          priceHistory: [{
            price: productData.price,
            timestamp: Date.now()
          }]
        };
      } else {
        // Update existing product
        if (productData.price !== null) {
          const oldPrice = existingProduct.currentPrice;
          existingProduct.currentPrice = productData.price;
          existingProduct.updatedAt = Date.now();
          
          // Update lowest/highest prices
          if (productData.price < existingProduct.lowestPrice) {
            existingProduct.lowestPrice = productData.price;
          }
          if (productData.price > existingProduct.highestPrice) {
            existingProduct.highestPrice = productData.price;
          }
          
          // Add to price history
          existingProduct.priceHistory.push({
            price: productData.price,
            timestamp: Date.now()
          });
          
          // Keep only last 100 entries
          if (existingProduct.priceHistory.length > 100) {
            existingProduct.priceHistory.shift();
          }
          
          // Check if price dropped and send notification
          if (oldPrice && productData.price < oldPrice) {
            sendPriceDropNotification(existingProduct, oldPrice, productData.price);
          }
        }
      }
      
      chrome.storage.local.set({ products }, () => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(products);
        }
      });
    });
  });
}

// Get all tracked products
async function getProducts() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['products'], (result) => {
      resolve(result.products || {});
    });
  });
}

// Delete a product
async function deleteProduct(url) {
  return new Promise((resolve) => {
    chrome.storage.local.get(['products'], (result) => {
      const products = result.products || {};
      delete products[url];
      chrome.storage.local.set({ products }, resolve);
    });
  });
}

// Update price for a product
async function updatePrice(url, newPrice) {
  return new Promise((resolve) => {
    chrome.storage.local.get(['products'], (result) => {
      const products = result.products || {};
      const product = products[url];
      
      if (product && newPrice !== null) {
        const oldPrice = product.currentPrice;
        product.currentPrice = newPrice;
        product.updatedAt = Date.now();
        
        if (newPrice < product.lowestPrice) {
          product.lowestPrice = newPrice;
        }
        if (newPrice > product.highestPrice) {
          product.highestPrice = newPrice;
        }
        
        product.priceHistory.push({
          price: newPrice,
          timestamp: Date.now()
        });
        
        if (product.priceHistory.length > 100) {
          product.priceHistory.shift();
        }
        
        if (oldPrice && newPrice < oldPrice) {
          sendPriceDropNotification(product, oldPrice, newPrice);
        }
      }
      
      chrome.storage.local.set({ products }, resolve);
    });
  });
}

// Get price history for a product
async function getPriceHistory(url) {
  return new Promise((resolve) => {
    chrome.storage.local.get(['products'], (result) => {
      const products = result.products || {};
      const product = products[url];
      resolve(product ? product.priceHistory : []);
    });
  });
}

// Send notification when price drops
function sendPriceDropNotification(product, oldPrice, newPrice) {
  const dropAmount = oldPrice - newPrice;
  const dropPercentage = ((dropAmount / oldPrice) * 100).toFixed(1);
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Preț scăzut! 🎉',
    message: `${product.title}\nPreț vechi: ${oldPrice.toFixed(2)} ${product.currency}\nPreț nou: ${newPrice.toFixed(2)} ${product.currency}\nEconomisești: ${dropAmount.toFixed(2)} ${product.currency} (${dropPercentage}%)`,
    priority: 2,
    requireInteraction: false
  });
}

// Periodic price checking
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkPrices') {
    checkAllPrices();
  }
});

async function checkAllPrices() {
  const products = await getProducts();
  const urls = Object.keys(products);
  
  console.log(`Checking prices for ${urls.length} products`);
  
  for (const url of urls) {
    try {
      // We can't directly fetch the page in background script
      // This would require a backend service or making the user visit the page
      // For now, we'll just check if we have recent data
      const product = products[url];
      const lastUpdate = product.updatedAt;
      const hoursSinceUpdate = (Date.now() - lastUpdate) / (1000 * 60 * 60);
      
      if (hoursSinceUpdate > 24) {
        // Product hasn't been updated in 24 hours
        // In a real implementation, this would call the backend API
        console.log(`Product ${product.title} needs price update`);
      }
    } catch (error) {
      console.error(`Error checking price for ${url}:`, error);
    }
  }
}

// Handle notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.notifications.clear(notificationId);
  // Could open the product page here
});

console.log('Price Tracker background script loaded');
