// Trending products functionality

let trendingProducts = [];

document.addEventListener('DOMContentLoaded', function() {
  const loadBtn = document.getElementById('loadTrendingBtn');
  const exportBtn = document.getElementById('exportTrendingBtn');
  const countryFilter = document.getElementById('countryFilter');
  
  if (loadBtn) {
    loadBtn.addEventListener('click', loadTrendingProducts);
  }
  
  if (exportBtn) {
    exportBtn.addEventListener('click', handleTrendingExport);
  }
});

async function loadTrendingProducts() {
  const country = document.getElementById('countryFilter').value;
  showLoading('trendingGrid');
  
  try {
    const response = await fetch(`/api/products/trending?country=${country}&limit=100`);
    const data = await response.json();
    
    if (data.success && data.data.products) {
      trendingProducts = data.data.products;
      displayTrendingProducts(trendingProducts.slice(0, 100));
      
      // Hide loading hint
      const hint = document.querySelector('.loading-hint');
      if (hint) hint.style.display = 'none';
    } else {
      showError('trendingGrid', data.error || 'Error loading trending products');
    }
  } catch (error) {
    console.error('Error loading trending products:', error);
    showError('trendingGrid', 'Error loading trending products');
  }
}

function displayTrendingProducts(products) {
  const grid = document.getElementById('trendingGrid');
  if (!grid) return;
  
  if (products.length === 0) {
    grid.innerHTML = '<p class="loading-hint">No trending products found</p>';
    return;
  }
  
  // Add rank to each product
  products.forEach((product, index) => {
    product.rank = index + 1;
  });
  
  grid.innerHTML = products.map(product => `
    <div class="product-card" data-product-id="${product.id}">
      <div style="position: relative;">
        <img src="${product.image || 'https://via.placeholder.com/200?text=No+Image'}" 
             alt="${product.name}" 
             class="product-image"
             onerror="this.src='https://via.placeholder.com/200?text=No+Image'">
        <div style="position: absolute; top: 10px; left: 10px; background: #fe2c55; color: white; 
                    padding: 5px 10px; border-radius: 20px; font-weight: bold;">
          #${product.rank}
        </div>
      </div>
      <div class="product-info">
        <h3 class="product-name">${product.name}</h3>
        <div class="product-stats">
          <div class="stat-item">Price: <strong>${formatCurrency(product.price)}</strong></div>
          <div class="stat-item">Sales: <strong>${formatNumber(product.sales)}</strong></div>
          <div class="stat-item">GMV: <strong>${formatCurrency(product.gmv)}</strong></div>
          <div class="stat-item">Rating: <strong>⭐ ${product.rating}</strong></div>
          <div class="stat-item">Conversion: <strong>${product.conversion_rate}%</strong></div>
          <div class="stat-item">Trend Score: <strong>${product.trend_score}</strong></div>
        </div>
        <div class="product-actions">
          <a href="/product/${product.id}" class="btn btn-primary btn-small">Details</a>
          <a href="/competitors/${product.id}" class="btn btn-secondary btn-small">Analyze</a>
          <button class="btn btn-small" onclick="saveProduct('${product.id}')">Save</button>
        </div>
      </div>
    </div>
  `).join('');
}

function handleTrendingExport() {
  if (trendingProducts.length > 0) {
    exportProducts(trendingProducts);
  } else {
    alert('Please load trending products first');
  }
}
