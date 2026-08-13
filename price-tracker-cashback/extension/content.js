// Content script - detectează produse și prețuri pe pagină

(function() {
  // Detect product information from the page
  function detectProductInfo() {
    const product = {
      name: null,
      price: null,
      currency: 'RON',
      url: window.location.href,
      timestamp: new Date().toISOString()
    };

    // Try common selectors for product names
    const nameSelectors = [
      'h1.product-title',
      'h1.product-name',
      '.product-title',
      '.product-name',
      '#productTitle',
      '[data-product-title]',
      'meta[name="title"]',
      'meta[property="og:title"]',
      'h1'
    ];

    for (const selector of nameSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        product.name = element.content || element.textContent.trim();
        break;
      }
    }

    // Try common selectors for prices
    const priceSelectors = [
      '.price',
      '.product-price',
      '#price',
      '[data-price]',
      '.sale-price',
      '.current-price',
      'meta[property="product:price:amount"]',
      '[itemprop="price"]'
    ];

    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const priceText = element.content || element.textContent || element.getAttribute('content');
        const priceMatch = priceText.match(/[\d,.]+/);
        if (priceMatch) {
          product.price = priceMatch[0].replace(',', '.');
          break;
        }
      }
    }

    // Detect currency
    const currencySelectors = [
      'meta[property="product:price:currency"]',
      '[data-currency]',
      '.currency'
    ];

    for (const selector of currencySelectors) {
      const element = document.querySelector(selector);
      if (element) {
        product.currency = element.content || element.textContent || element.getAttribute('data-currency');
        break;
      }
    }

    // If no price found in selectors, try to find it in text
    if (!product.price) {
      const pricePattern = /(\d{1,3}(?:[.\s]\d{3})*(?:,\d{2})?|,\d{2})\s*(lei|ron|eur|euro|\$|€)/i;
      const bodyText = document.body.innerText;
      const match = bodyText.match(pricePattern);
      if (match) {
        product.price = match[1].replace(/\s/g, '').replace(',', '.');
        if (match[2]) {
          const curr = match[2].toLowerCase();
          if (curr === 'eur' || curr === 'euro' || curr === '€') {
            product.currency = 'EUR';
          } else if (curr === '$') {
            product.currency = 'USD';
          }
        }
      }
    }

    return product;
  }

  // Send product info to background script
  function sendProductInfo() {
    const product = detectProductInfo();
    
    chrome.runtime.sendMessage({
      action: 'productDetected',
      product: product
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('Background script not available');
      }
    });

    // Also save to local storage
    chrome.storage.local.set({ currentProduct: product });
  }

  // Check for price changes periodically
  function monitorPriceChanges() {
    setInterval(() => {
      const product = detectProductInfo();
      chrome.storage.local.get(['currentProduct'], (result) => {
        if (result.currentProduct && result.currentProduct.price !== product.price) {
          // Price changed!
          chrome.runtime.sendMessage({
            action: 'priceChanged',
            oldPrice: result.currentProduct.price,
            newPrice: product.price,
            product: product
          });

          // Save to history
          chrome.storage.local.get(['priceHistory'], (historyResult) => {
            const history = historyResult.priceHistory || [];
            history.push({
              productName: product.name,
              productUrl: product.url,
              oldPrice: result.currentProduct.price,
              price: product.price,
              currency: product.currency,
              timestamp: new Date().toISOString()
            });
            chrome.storage.local.set({ priceHistory: history });
          });

          // Update current product
          chrome.storage.local.set({ currentProduct: product });
        }
      });
    }, 30000); // Check every 30 seconds
  }

  // Initialize when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(sendProductInfo, 1000); // Wait for dynamic content
      monitorPriceChanges();
    });
  } else {
    setTimeout(sendProductInfo, 1000);
    monitorPriceChanges();
  }

  // Listen for messages from popup or background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getProductInfo') {
      const product = detectProductInfo();
      sendResponse(product);
    } else if (request.action === 'refreshProductInfo') {
      sendProductInfo();
      sendResponse({ success: true });
    }
    return true;
  });

  console.log('Price Tracker & Cashback: Content script loaded');
})();
