/**
 * Shopify Bundle App Widget
 * Injected via ScriptTag API to display bundle offers on product pages
 */
(function() {
  'use strict';

  // Configuration
  const APP_URL = window.location.origin.includes('myshopify.com') 
    ? 'https://your-app-url.com' 
    : 'http://localhost:3000';
  
  const SHOP_DOMAIN = window.Shopify.shop || window.location.hostname;

  // Styles
  const styles = `
    .bundle-widget {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 100%;
      margin: 20px 0;
      padding: 20px;
      background: #f8f9fa;
      border-radius: 12px;
      border: 2px solid #e9ecef;
    }
    
    .bundle-widget-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 15px;
    }
    
    .bundle-widget-icon {
      font-size: 24px;
    }
    
    .bundle-widget-title {
      font-size: 18px;
      font-weight: 600;
      color: #212529;
      margin: 0;
    }
    
    .bundle-widget-description {
      font-size: 14px;
      color: #6c757d;
      margin-bottom: 15px;
    }
    
    .bundle-offer {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 15px;
      background: white;
      border-radius: 8px;
      margin-bottom: 10px;
      border: 1px solid #dee2e6;
      transition: all 0.2s;
    }
    
    .bundle-offer:hover {
      border-color: #008060;
      box-shadow: 0 2px 8px rgba(0, 128, 96, 0.1);
    }
    
    .bundle-offer-image {
      width: 80px;
      height: 80px;
      object-fit: cover;
      border-radius: 6px;
    }
    
    .bundle-offer-placeholder {
      width: 80px;
      height: 80px;
      background: #e9ecef;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    
    .bundle-offer-details {
      flex: 1;
    }
    
    .bundle-offer-name {
      font-size: 16px;
      font-weight: 600;
      color: #212529;
      margin-bottom: 5px;
    }
    
    .bundle-offer-price {
      font-size: 14px;
      color: #6c757d;
    }
    
    .bundle-offer-original {
      text-decoration: line-through;
      opacity: 0.7;
    }
    
    .bundle-offer-discount {
      font-size: 14px;
      font-weight: 600;
      color: #28a745;
      background: rgba(40, 167, 69, 0.1);
      padding: 4px 8px;
      border-radius: 4px;
      display: inline-block;
      margin-top: 5px;
    }
    
    .bundle-add-btn {
      padding: 10px 20px;
      background: #008060;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    
    .bundle-add-btn:hover {
      background: #006e52;
      transform: translateY(-1px);
    }
    
    .bundle-badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .bundle-badge-bogo {
      background: #fff3cd;
      color: #856404;
    }
    
    .bundle-badge-build {
      background: #d1ecf1;
      color: #0c5460;
    }
    
    .bundle-badge-together {
      background: #d4edda;
      color: #155724;
    }
    
    .bundle-loading {
      text-align: center;
      padding: 20px;
      color: #6c757d;
    }
    
    .bundle-spinner {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 2px solid #e9ecef;
      border-top-color: #008060;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    
    .bundle-hidden {
      display: none;
    }
  `;

  // Inject styles
  function injectStyles() {
    const styleSheet = document.createElement('style');
    styleSheet.textContent = styles;
    document.head.appendChild(styleSheet);
  }

  // Get current product ID from Shopify
  function getProductId() {
    // Try multiple methods to get product ID
    if (window.ShopifyAnalytics && window.ShopifyAnalytics.meta && window.ShopifyAnalytics.meta.product) {
      return window.ShopifyAnalytics.meta.product.id;
    }
    
    // Try from URL
    const urlPath = window.location.pathname;
    const productsMatch = urlPath.match(/\/products\/([^/]+)/);
    if (productsMatch) {
      // We need to fetch the actual product ID from the page
      const productIdElement = document.querySelector('[data-product-id]');
      if (productIdElement) {
        return productIdElement.getAttribute('data-product-id');
      }
    }
    
    // Try from global Shopify object
    if (window.Shopify && Shopify.product) {
      return Shopify.product.id;
    }
    
    return null;
  }

  // Fetch bundles from API
  async function fetchBundles(productId) {
    try {
      const response = await fetch(`${APP_URL}/api/bundles/${productId}?shop=${SHOP_DOMAIN}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch bundles');
      }
      
      const data = await response.json();
      return data.bundles || [];
    } catch (error) {
      console.error('Bundle Widget Error:', error);
      return [];
    }
  }

  // Create widget HTML
  function createWidgetHTML(bundles) {
    if (!bundles || bundles.length === 0) {
      return '';
    }

    let html = `
      <div class="bundle-widget" id="shopify-bundle-widget">
        <div class="bundle-widget-header">
          <span class="bundle-widget-icon">🎁</span>
          <h3 class="bundle-widget-title">Special Bundle Offers</h3>
        </div>
    `;

    bundles.forEach(bundle => {
      const badgeClass = bundle.type === 'bogo' ? 'bundle-badge-bogo' : 
                         bundle.type === 'build-a-box' ? 'bundle-badge-build' : 'bundle-badge-together';
      
      const badgeText = bundle.type === 'bogo' ? 'BOGO' : 
                        bundle.type === 'build-a-box' ? 'Build-a-Box' : 'Sold Together';

      let discountHTML = '';
      if (bundle.discount_type === 'percentage') {
        discountHTML = `<span class="bundle-offer-discount">Save ${bundle.discount_value}%</span>`;
      } else if (bundle.discount_type === 'fixed_amount') {
        discountHTML = `<span class="bundle-offer-discount">Save $${bundle.discount_value}</span>`;
      } else if (bundle.discount_type === 'free_item') {
        discountHTML = `<span class="bundle-offer-discount">Free Item Included</span>`;
      }

      html += `
        <div class="bundle-offer" data-bundle-id="${bundle.id}">
          <div class="bundle-offer-placeholder">📦</div>
          <div class="bundle-offer-details">
            <div class="bundle-offer-name">
              <span class="bundle-badge ${badgeClass}">${badgeText}</span>
              ${bundle.title || bundle.name}
            </div>
            ${bundle.description ? `<p class="bundle-widget-description">${bundle.description}</p>` : ''}
            ${discountHTML}
          </div>
          <button class="bundle-add-btn" onclick="ShopifyBundleWidget.addToCart(${bundle.id})">
            Add Bundle
          </button>
        </div>
      `;
    });

    html += '</div>';
    return html;
  }

  // Find product page container
  function findProductPageContainer() {
    // Try common Shopify theme selectors
    const selectors = [
      '.product',
      '.product-page',
      '[data-product-page]',
      '#product-page',
      '.product-detail',
      '#product-info',
      'main'
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) return element;
    }

    return document.querySelector('body');
  }

  // Insert widget after price or add to cart button
  function insertWidget(widgetHTML) {
    if (!widgetHTML) return;

    const container = findProductPageContainer();
    
    // Try to find good insertion points
    const insertionPoints = [
      '.product-form',
      '.product-form__container',
      '[data-product-form]',
      '.product__info',
      '#product-info'
    ];

    let targetElement = null;
    for (const selector of insertionPoints) {
      targetElement = container.querySelector(selector);
      if (targetElement) break;
    }

    if (targetElement) {
      // Insert after the form
      const wrapper = document.createElement('div');
      wrapper.innerHTML = widgetHTML;
      targetElement.parentNode.insertBefore(wrapper, targetElement.nextSibling);
    } else {
      // Fallback: append to container
      container.insertAdjacentHTML('beforeend', widgetHTML);
    }
  }

  // Add bundle to cart
  window.ShopifyBundleWidget = {
    addToCart: async function(bundleId) {
      const btn = event.target;
      const originalText = btn.textContent;
      btn.textContent = 'Adding...';
      btn.disabled = true;

      try {
        // Fetch bundle details
        const response = await fetch(`${APP_URL}/api/bundles/${bundleId}?shop=${SHOP_DOMAIN}`);
        const data = await response.json();
        
        if (!data.bundles || data.bundles.length === 0) {
          throw new Error('Bundle not found');
        }

        const bundle = data.bundles[0];
        
        // Add items to cart using Shopify Cart API
        const items = bundle.items.map(item => ({
          id: item.variant_id || item.product_id,
          quantity: item.quantity
        }));

        const cartResponse = await fetch('/cart/add.js', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ items })
        });

        if (!cartResponse.ok) {
          throw new Error('Failed to add to cart');
        }

        btn.textContent = 'Added! ✓';
        btn.style.background = '#28a745';
        
        setTimeout(() => {
          btn.textContent = originalText;
          btn.disabled = false;
          btn.style.background = '#008060';
        }, 2000);

        // Optionally redirect to cart
        // window.location.href = '/cart';
        
      } catch (error) {
        console.error('Add to cart error:', error);
        btn.textContent = 'Error - Try Again';
        btn.style.background = '#dc3545';
        
        setTimeout(() => {
          btn.textContent = originalText;
          btn.disabled = false;
          btn.style.background = '#008060';
        }, 2000);
      }
    }
  };

  // Initialize widget
  async function init() {
    injectStyles();

    const productId = getProductId();
    
    if (!productId) {
      console.log('Bundle Widget: Product ID not found, skipping widget');
      return;
    }

    // Show loading state
    const container = findProductPageContainer();
    container.insertAdjacentHTML('beforeend', `
      <div class="bundle-loading" id="bundle-widget-loading">
        <span class="bundle-spinner"></span>
        <p>Loading bundle offers...</p>
      </div>
    `);

    // Fetch and display bundles
    const bundles = await fetchBundles(productId);
    
    // Remove loading indicator
    const loadingEl = document.getElementById('bundle-widget-loading');
    if (loadingEl) loadingEl.remove();

    // Insert widget
    const widgetHTML = createWidgetHTML(bundles);
    if (widgetHTML) {
      insertWidget(widgetHTML);
    }
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
