// Frontend JavaScript for Winning Products AI

/**
 * Add product to watchlist
 * @param {number} productId - The ID of the product to add
 */
async function addToWatchlist(productId) {
  const urlParams = new URLSearchParams(window.location.search);
  const shop = urlParams.get('shop');
  
  if (!shop) {
    showNotification('Te rugăm să te conectezi la magazinul tău Shopify mai întâi.', 'error');
    return;
  }
  
  try {
    const response = await fetch('/api/watchlist/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        shop: shop,
        product_id: productId
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showNotification('Produs adăugat în watchlist!', 'success');
      updateWatchlistBadge();
    } else {
      showNotification(data.message || 'Eroare la adăugarea în watchlist', 'error');
    }
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    showNotification('Eroare de conexiune. Încearcă din nou.', 'error');
  }
}

/**
 * Remove product from watchlist
 * @param {number} productId - The ID of the product to remove
 */
async function removeFromWatchlist(productId) {
  const urlParams = new URLSearchParams(window.location.search);
  const shop = urlParams.get('shop');
  
  if (!shop) {
    showNotification('Shop parameter missing', 'error');
    return;
  }
  
  try {
    const response = await fetch(`/api/watchlist/remove/${productId}?shop=${shop}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (data.success) {
      showNotification('Produs eliminat din watchlist', 'success');
      updateWatchlistBadge();
      
      // Remove product card from DOM
      const productCard = document.querySelector(`[data-product-id="${productId}"]`);
      if (productCard) {
        productCard.remove();
      }
    }
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    showNotification('Eroare de conexiune. Încearcă din nou.', 'error');
  }
}

/**
 * Check if product is in watchlist
 * @param {number} productId - The ID of the product to check
 * @returns {Promise<boolean>}
 */
async function checkWatchlistStatus(productId) {
  const urlParams = new URLSearchParams(window.location.search);
  const shop = urlParams.get('shop');
  
  if (!shop) return false;
  
  try {
    const response = await fetch(`/api/watchlist/check/${productId}?shop=${shop}`);
    const data = await response.json();
    return data.in_watchlist;
  } catch (error) {
    console.error('Error checking watchlist status:', error);
    return false;
  }
}

/**
 * Trigger product analysis
 */
async function triggerAnalysis() {
  const btn = event.target.closest('button');
  const originalContent = btn.innerHTML;
  
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Se analizează...';
  
  try {
    const response = await fetch('/api/products/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        sources: ['all']
      })
    });
    
    const data = await response.json();
    
    if (data.success) {
      showNotification(
        `Analiză completă! ${data.products.length} produse analizate. ${data.trending.length} produse trending identificate.`,
        'success'
      );
      
      // Reload page after short delay
      setTimeout(() => {
        location.reload();
      }, 2000);
    } else {
      showNotification('Eroare la analiză: ' + (data.error || 'Necunoscută'), 'error');
    }
  } catch (error) {
    console.error('Error triggering analysis:', error);
    showNotification('Eroare de conexiune. Încearcă din nou.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalContent;
  }
}

/**
 * Load dashboard statistics
 */
async function loadDashboardStats() {
  try {
    const response = await fetch('/api/dashboard/stats');
    const data = await response.json();
    
    if (data.success) {
      updateStatElement('totalProducts', data.stats.total_products);
      updateStatElement('trendingProducts', data.stats.trending_products);
      updateStatElement('avgDemand', Math.round(data.stats.avg_demand_score));
      updateStatElement('avgProfit', Math.round(data.stats.avg_profit_potential) + '%');
    }
  } catch (error) {
    console.error('Error loading dashboard stats:', error);
  }
}

/**
 * Update stat element with animation
 * @param {string} elementId - The ID of the element to update
 * @param {string|number} value - The value to display
 */
function updateStatElement(elementId, value) {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = value;
    element.style.transform = 'scale(1.2)';
    setTimeout(() => {
      element.style.transform = 'scale(1)';
    }, 300);
  }
}

/**
 * Load daily top products
 */
async function loadDailyTop() {
  const container = document.getElementById('dailyTopProducts');
  
  if (!container) return;
  
  container.innerHTML = `
    <div class="loading-spinner">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Se încarcă produsele...</p>
    </div>
  `;
  
  try {
    const response = await fetch('/api/dashboard/daily-top');
    const data = await response.json();
    
    if (data.success && data.products.length > 0) {
      renderDailyTopProducts(data.products, container);
    } else {
      container.innerHTML = '<p class="no-data">Nu există produse în topul zilnic astăzi.</p>';
    }
  } catch (error) {
    console.error('Error loading daily top:', error);
    container.innerHTML = '<p class="no-data">Eroare la încărcarea datelor.</p>';
  }
}

/**
 * Render daily top products
 * @param {Array} products - Array of product objects
 * @param {HTMLElement} container - Container element
 */
function renderDailyTopProducts(products, container) {
  container.innerHTML = products.slice(0, 12).map((product, index) => `
    <div class="product-card ${index < 3 ? 'top-product' : ''}" data-product-id="${product.id}">
      ${index < 3 ? `<div class="rank-badge rank-${index + 1}">#${index + 1}</div>` : ''}
      <div class="product-image">
        <img src="${product.image_url || '/images/placeholder.png'}" 
             alt="${product.name}" 
             onerror="this.src='/images/placeholder.png'">
      </div>
      <div class="product-info">
        <h3>${escapeHtml(product.name)}</h3>
        <p class="category">${escapeHtml(product.category || 'General')}</p>
        
        <div class="scores">
          <div class="score-item">
            <span class="score-label">Cerere</span>
            <span class="score-value ${getScoreClass(product.demand_score)}">${product.demand_score}</span>
          </div>
          <div class="score-item">
            <span class="score-label">Competiție</span>
            <span class="score-value ${getScoreClass(product.competition_score, true)}">${product.competition_score}</span>
          </div>
          <div class="score-item">
            <span class="score-label">Profit</span>
            <span class="score-value ${getScoreClass(product.profit_potential)}">${product.profit_potential}</span>
          </div>
        </div>
        
        <div class="product-links">
          ${product.aliexpress_link ? `<a href="${product.aliexpress_link}" target="_blank" rel="noopener" class="supplier-link"><i class="fas fa-shopping-cart"></i> AliExpress</a>` : ''}
          ${product.alibaba_link ? `<a href="${product.alibaba_link}" target="_blank" rel="noopener" class="supplier-link"><i class="fas fa-industry"></i> Alibaba</a>` : ''}
          ${product.temu_link ? `<a href="${product.temu_link}" target="_blank" rel="noopener" class="supplier-link"><i class="fas fa-store"></i> Temu</a>` : ''}
        </div>
        
        <button class="btn btn-sm btn-primary" onclick="addToWatchlist(${product.id})">
          <i class="far fa-heart"></i> Adaugă în Watchlist
        </button>
      </div>
    </div>
  `).join('');
}

/**
 * Get score CSS class based on value
 * @param {number} score - The score value
 * @param {boolean} lowerIsBetter - Whether lower scores are better
 * @returns {string} CSS class name
 */
function getScoreClass(score, lowerIsBetter = false) {
  if (lowerIsBetter) {
    return score < 50 ? 'low' : (score < 70 ? 'medium' : 'high');
  }
  return score > 70 ? 'high' : (score > 40 ? 'medium' : 'low');
}

/**
 * Update watchlist badge count
 */
async function updateWatchlistBadge() {
  const urlParams = new URLSearchParams(window.location.search);
  const shop = urlParams.get('shop');
  
  if (!shop) return;
  
  try {
    const response = await fetch(`/api/watchlist?shop=${shop}`);
    const data = await response.json();
    
    if (data.success) {
      const badge = document.querySelector('.nav-link .badge');
      if (data.count > 0) {
        if (badge) {
          badge.textContent = data.count;
        } else {
          const watchlistLink = document.querySelector('a[href="/watchlist"]');
          if (watchlistLink) {
            const newBadge = document.createElement('span');
            newBadge.className = 'badge';
            newBadge.textContent = data.count;
            watchlistLink.appendChild(newBadge);
          }
        }
      } else if (badge) {
        badge.remove();
      }
    }
  } catch (error) {
    console.error('Error updating watchlist badge:', error);
  }
}

/**
 * Show notification toast
 * @param {string} message - Notification message
 * @param {string} type - Notification type (success, error, info)
 */
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <i class="fas fa-${type === 'success' ? 'check-circle' : (type === 'error' ? 'exclamation-circle' : 'info-circle')}"></i>
    <span>${escapeHtml(message)}</span>
  `;
  
  // Add styles if not already present
  if (!document.getElementById('notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideIn 0.3s ease;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
      }
      .notification-success { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }
      .notification-error { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
      .notification-info { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Filter products by category
 */
function filterByCategory() {
  const category = document.getElementById('categoryFilter')?.value;
  console.log('Filtering by category:', category);
  // Implement filtering logic based on your needs
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  // Load initial data
  loadDashboardStats();
  loadDailyTop();
  updateWatchlistBadge();
});
