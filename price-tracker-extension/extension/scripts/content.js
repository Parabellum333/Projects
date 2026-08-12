// Content script - rulează pe paginile de magazin
(function() {
  // Detectează automat informații despre produs de pe pagină
  function extractProductInfo() {
    const productInfo = {
      name: null,
      price: null,
      url: window.location.href,
      image: null
    };

    // Extrage numele produsului
    const nameSelectors = [
      'h1',
      '.product-title',
      '.product-name',
      '[itemprop="name"]',
      '.pdp-product-title',
      '.prod-ProductTitle'
    ];

    for (const selector of nameSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        productInfo.name = element.textContent.trim();
        break;
      }
    }

    // Extrage prețul
    const priceSelectors = [
      '[itemprop="price"]',
      '.price',
      '.product-price',
      '.current-price',
      '.sale-price',
      '[data-testid="product-price"]'
    ];

    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const priceText = element.textContent || element.getAttribute('content');
        if (priceText) {
          const priceMatch = priceText.match(/[\d,]+\.?\d*/);
          if (priceMatch) {
            productInfo.price = parseFloat(priceMatch[0].replace(',', '.'));
            break;
          }
        }
      }
    }

    // Extrage imaginea produsului
    const imageSelectors = [
      '[itemprop="image"]',
      '.product-image img',
      '.main-image img',
      '#product-image',
      '.gallery-img'
    ];

    for (const selector of imageSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        productInfo.image = element.src || element.content;
        break;
      }
    }

    return productInfo;
  }

  // Afișează UI pentru adăugare la urmărite
  function showTrackerUI(productInfo) {
    // Elimină UI existent dacă există
    const existingUI = document.getElementById('price-tracker-ui');
    if (existingUI) {
      existingUI.remove();
    }

    const ui = document.createElement('div');
    ui.id = 'price-tracker-ui';
    ui.innerHTML = `
      <div class="price-tracker-widget">
        <div class="tracker-header">
          <img src="${chrome.runtime.getURL('icons/icon48.png')}" alt="icon" class="tracker-icon">
          <span>Price Tracker</span>
        </div>
        <div class="tracker-content">
          <div class="product-info">
            <h4>${productInfo.name || 'Produs necunoscut'}</h4>
            <p class="current-price">${productInfo.price ? productInfo.price.toFixed(2) + ' RON' : 'Preț indisponibil'}</p>
          </div>
          <div class="tracker-actions">
            <button id="track-btn" class="track-button">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
              </svg>
              Urmărește prețul
            </button>
            <button id="cashback-btn" class="cashback-button">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v12M8 10l4-4 4 4"/>
              </svg>
              Vezi cashback
            </button>
          </div>
          <div id="cashback-offers" class="cashback-offers" style="display: none;"></div>
        </div>
      </div>
    `;

    // Adaugă stiluri
    const styles = document.createElement('style');
    styles.textContent = `
      .price-tracker-widget {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        padding: 16px;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        max-width: 320px;
        min-width: 280px;
      }
      .tracker-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
        font-weight: 600;
        color: #1a1a1a;
      }
      .tracker-icon {
        width: 24px;
        height: 24px;
      }
      .product-info h4 {
        margin: 0 0 8px 0;
        font-size: 14px;
        color: #333;
        line-height: 1.4;
      }
      .current-price {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        color: #e74c3c;
      }
      .tracker-actions {
        display: flex;
        gap: 8px;
        margin-top: 12px;
      }
      .track-button, .cashback-button {
        flex: 1;
        padding: 8px 12px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: all 0.2s;
      }
      .track-button {
        background: #3498db;
        color: white;
      }
      .track-button:hover {
        background: #2980b9;
      }
      .cashback-button {
        background: #2ecc71;
        color: white;
      }
      .cashback-button:hover {
        background: #27ae60;
      }
      .cashback-offers {
        margin-top: 12px;
        padding: 12px;
        background: #f8f9fa;
        border-radius: 8px;
        font-size: 13px;
      }
      .offer-item {
        padding: 8px;
        background: white;
        border-radius: 6px;
        margin-bottom: 8px;
        border-left: 3px solid #2ecc71;
      }
      .offer-item:last-child {
        margin-bottom: 0;
      }
      .offer-rate {
        font-weight: 700;
        color: #2ecc71;
      }
    `;
    document.head.appendChild(styles);
    document.body.appendChild(ui);

    // Event listeners
    document.getElementById('track-btn').addEventListener('click', () => {
      trackProduct(productInfo);
    });

    document.getElementById('cashback-btn').addEventListener('click', () => {
      showCashbackOffers(productInfo.url);
    });
  }

  // Trimite produsul pentru urmărire
  function trackProduct(productInfo) {
    chrome.runtime.sendMessage(
      { action: 'trackProduct', product: productInfo },
      (response) => {
        if (response && response.success) {
          alert(response.message);
        } else {
          alert(response?.message || 'Eroare la adăugarea produsului');
        }
      }
    );
  }

  // Afișează oferte cashback
  function showCashbackOffers(url) {
    const offersDiv = document.getElementById('cashback-offers');
    offersDiv.style.display = 'block';
    offersDiv.innerHTML = '<p>Se încarcă ofertele...</p>';

    chrome.runtime.sendMessage(
      { action: 'getCashbackOffers', productUrl: url },
      (response) => {
        if (response && response.offers && response.offers.length > 0) {
          offersDiv.innerHTML = response.offers.map(offer => `
            <div class="offer-item">
              <div class="offer-name">${offer.provider}</div>
              <div class="offer-rate">${offer.rate}% cashback</div>
              ${offer.description ? `<div class="offer-desc">${offer.description}</div>` : ''}
            </div>
          `).join('');
        } else {
          offersDiv.innerHTML = '<p>Nu există oferte cashback disponibile pentru acest produs.</p>';
        }
      }
    );
  }

  // Verifică dacă suntem pe o pagină de produs
  function isProductPage() {
    const productKeywords = ['product', 'produs', 'item', 'detail', 'p/', '/p/'];
    const url = window.location.href.toLowerCase();
    
    return productKeywords.some(keyword => url.includes(keyword)) ||
           document.querySelector('[itemprop="price"], .product-price, .price');
  }

  // Inițializare
  if (isProductPage()) {
    setTimeout(() => {
      const productInfo = extractProductInfo();
      if (productInfo.name || productInfo.price) {
        showTrackerUI(productInfo);
      }
    }, 1000);
  }
})();
