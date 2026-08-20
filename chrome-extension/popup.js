// Popup script for Price Tracker extension

document.addEventListener('DOMContentLoaded', async () => {
  const loadingEl = document.getElementById('loading');
  const contentEl = document.getElementById('content');
  const saveBtn = document.getElementById('saveBtn');
  const dashboardBtn = document.getElementById('dashboardBtn');
  const removeBtn = document.getElementById('removeBtn');
  const currentProductEl = document.getElementById('currentProduct');
  const isTrackedEl = document.getElementById('isTracked');
  const productTitleEl = document.getElementById('productTitle');
  const productUrlEl = document.getElementById('productUrl');
  const currentPriceEl = document.getElementById('currentPrice');
  const lowestPriceEl = document.getElementById('lowestPrice');
  const trackedCountEl = document.getElementById('trackedCount');

  let currentProductData = null;
  let isTracked = false;

  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      showError('Nu s-a putut accesa tab-ul curent');
      return;
    }

    // Get product data from content script
    currentProductData = await getProductDataFromTab(tab.id);
    
    // Get tracked products
    const products = await getTrackedProducts();
    const productCount = Object.keys(products).length;
    trackedCountEl.textContent = productCount;

    // Check if current product is already tracked
    if (currentProductData && products[currentProductData.url]) {
      isTracked = true;
      showTrackedProduct(products[currentProductData.url]);
    } else if (currentProductData) {
      showUntrackedProduct(currentProductData);
    } else {
      showNoProduct();
    }

  } catch (error) {
    console.error('Error:', error);
    showError('A apărut o eroare la încărcare');
  } finally {
    loadingEl.style.display = 'none';
    contentEl.style.display = 'block';
  }

  // Event listeners
  saveBtn.addEventListener('click', async () => {
    if (currentProductData) {
      try {
        await saveProduct(currentProductData);
        alert('Produs salvat cu succes!');
        showTrackedProduct(currentProductData);
      } catch (error) {
        alert('Eroare la salvarea produsului: ' + error.message);
      }
    }
  });

  dashboardBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
  });

  removeBtn.addEventListener('click', async () => {
    if (currentProductData && currentProductData.url) {
      try {
        await deleteProduct(currentProductData.url);
        alert('Produs eliminat din urmărire!');
        showUntrackedProduct(currentProductData);
      } catch (error) {
        alert('Eroare la eliminarea produsului: ' + error.message);
      }
    }
  });

  function showTrackedProduct(product) {
    currentProductEl.style.display = 'block';
    isTrackedEl.style.display = 'block';
    saveBtn.style.display = 'none';

    productTitleEl.textContent = product.title;
    productUrlEl.textContent = truncateUrl(product.url, 50);
    
    if (product.currentPrice) {
      currentPriceEl.textContent = `${product.currentPrice.toFixed(2)} ${product.currency}`;
      currentPriceEl.className = 'price-display';
    } else {
      currentPriceEl.textContent = 'Preț indisponibil';
      currentPriceEl.className = 'no-price';
    }

    if (product.lowestPrice) {
      lowestPriceEl.textContent = `${product.lowestPrice.toFixed(2)} ${product.currency}`;
    }
  }

  function showUntrackedProduct(product) {
    currentProductEl.style.display = 'block';
    isTrackedEl.style.display = 'none';
    saveBtn.style.display = 'block';

    productTitleEl.textContent = product.title;
    productUrlEl.textContent = truncateUrl(product.url, 50);
    
    if (product.price) {
      currentPriceEl.textContent = `${product.price.toFixed(2)} ${product.currency || 'RON'}`;
      currentPriceEl.className = 'price-display';
    } else {
      currentPriceEl.textContent = 'Preț indisponibil';
      currentPriceEl.className = 'no-price';
    }
  }

  function showNoProduct() {
    currentProductEl.style.display = 'block';
    isTrackedEl.style.display = 'none';
    saveBtn.disabled = true;
    saveBtn.textContent = 'Nu s-a detectat niciun produs';

    productTitleEl.textContent = 'Navigați către o pagină de produs';
    productUrlEl.textContent = '';
    currentPriceEl.textContent = '-';
  }

  function showError(message) {
    loadingEl.innerHTML = `<p style="color: #ff4757;">${message}</p>`;
  }
});

// Get product data from content script
async function getProductDataFromTab(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { action: 'getProductData' }, (response) => {
      if (chrome.runtime.lastError || !response) {
        resolve(null);
      } else {
        resolve(response);
      }
    });
  });
}

// Get tracked products from storage
async function getTrackedProducts() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['products'], (result) => {
      resolve(result.products || {});
    });
  });
}

// Save product to storage
async function saveProduct(productData) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { action: 'saveProduct', data: productData },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else if (response && response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      }
    );
  });
}

// Delete product from storage
async function deleteProduct(url) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { action: 'deleteProduct', url: url },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else if (response && response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      }
    );
  });
}

// Utility function to truncate URL
function truncateUrl(url, maxLength) {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + '...';
}
