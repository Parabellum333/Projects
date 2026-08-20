// Price Tracker Module

export function setupPriceTracker() {
  console.log('Price tracker initialized');
}

export async function checkPrices() {
  const settings = await chrome.storage.local.get(['apiBaseUrl', 'authToken']);
  // Implementation for checking prices
}

export async function addProduct(product) {
  return chrome.runtime.sendMessage({
    action: 'addToPriceTracker',
    product
  });
}
