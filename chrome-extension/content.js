// Content script - extracts price from various e-commerce sites

(function() {
  'use strict';

  // Price extraction rules for different websites
  const priceSelectors = {
    'emag.ro': [
      '.product-new-price',
      '.price-current',
      '[data-product-price]',
      '.price-value'
    ],
    'amazon.com': [
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      '.a-price-whole',
      '[data-asin-price]'
    ],
    'amazon.de': [
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      '.a-price-whole'
    ],
    'amazon.co.uk': [
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      '.a-price-whole'
    ],
    'olx.ro': [
      '._38129768',
      '[data-testid="ad-price"]',
      '.css-1h3z8le'
    ]
  };

  // Product name selectors
  const titleSelectors = {
    'emag.ro': [
      'h1.product-name',
      '.product-title',
      '[itemprop="name"]'
    ],
    'amazon.com': [
      '#productTitle',
      '#title'
    ],
    'amazon.de': [
      '#productTitle',
      '#title'
    ],
    'amazon.co.uk': [
      '#productTitle',
      '#title'
    ],
    'olx.ro': [
      'h1.css-1bvhmqa',
      '[data-testid="ad-title"]'
    ]
  };

  function getDomain() {
    return window.location.hostname.replace('www.', '');
  }

  function extractPrice() {
    const domain = getDomain();
    let price = null;

    // Try site-specific selectors first
    if (priceSelectors[domain]) {
      for (const selector of priceSelectors[domain]) {
        const element = document.querySelector(selector);
        if (element) {
          price = parsePriceText(element.textContent);
          if (price) break;
        }
      }
    }

    // Fallback: try common price patterns
    if (!price) {
      price = extractPriceByPattern();
    }

    return price;
  }

  function extractTitle() {
    const domain = getDomain();
    let title = null;

    if (titleSelectors[domain]) {
      for (const selector of titleSelectors[domain]) {
        const element = document.querySelector(selector);
        if (element) {
          title = element.textContent.trim();
          if (title) break;
        }
      }
    }

    // Fallback to title tag
    if (!title) {
      title = document.title.split('-')[0].trim();
    }

    return title;
  }

  function parsePriceText(text) {
    if (!text) return null;
    
    // Remove currency symbols and extract numbers
    const cleaned = text.replace(/[^0-9,.]/g, '');
    
    // Handle different decimal separators
    let priceStr = cleaned.replace(',', '.');
    
    // Take the first valid number
    const match = priceStr.match(/\d+\.?\d*/);
    if (match) {
      return parseFloat(match[0]);
    }
    
    return null;
  }

  function extractPriceByPattern() {
    const bodyText = document.body.innerText;
    const pricePatterns = [
      /\$([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g,
      /€([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2})?)/g,
      /([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2}))\s*(?:RON|lei)/gi,
      /([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2}))\s*(?:EUR|€)/gi
    ];

    for (const pattern of pricePatterns) {
      const matches = bodyText.match(pattern);
      if (matches && matches.length > 0) {
        const firstMatch = matches[0];
        const number = firstMatch.match(/[0-9.,]+/);
        if (number) {
          return parseFloat(number[0].replace(',', '.'));
        }
      }
    }

    return null;
  }

  function extractProductData() {
    const price = extractPrice();
    const title = extractTitle();
    const url = window.location.href;
    const domain = getDomain();
    
    // Extract image URL
    let imageUrl = null;
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage) {
      imageUrl = ogImage.getAttribute('content');
    }

    if (!imageUrl) {
      const mainImage = document.querySelector('img[src*="product"], img[src*="item"], img.product-image');
      if (mainImage) {
        imageUrl = mainImage.src;
      }
    }

    return {
      title: title || 'Unknown Product',
      price: price,
      currency: getCurrency(domain),
      url: url,
      domain: domain,
      imageUrl: imageUrl,
      timestamp: Date.now()
    };
  }

  function getCurrency(domain) {
    const currencyMap = {
      'emag.ro': 'RON',
      'olx.ro': 'RON',
      'amazon.com': 'USD',
      'amazon.de': 'EUR',
      'amazon.co.uk': 'GBP'
    };
    return currencyMap[domain] || 'USD';
  }

  // Listen for messages from popup or background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getProductData') {
      const data = extractProductData();
      sendResponse(data);
    }
    
    if (request.action === 'checkPriceAvailable') {
      const data = extractProductData();
      sendResponse({ hasPrice: data.price !== null });
    }
    
    return true;
  });

  // Auto-detect when price changes on single-page apps
  let lastPrice = null;
  const observer = new MutationObserver(() => {
    const currentPrice = extractPrice();
    if (currentPrice !== lastPrice && currentPrice !== null) {
      chrome.runtime.sendMessage({
        action: 'priceChanged',
        data: extractProductData()
      });
      lastPrice = currentPrice;
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  console.log('Price Tracker content script loaded');
})();
