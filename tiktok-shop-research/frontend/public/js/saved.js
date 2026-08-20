// Saved products functionality

document.addEventListener('DOMContentLoaded', function() {
  loadSavedProducts();
});

async function loadSavedProducts() {
  const container = document.getElementById('savedProducts');
  showLoading('savedProducts');
  
  try {
    const response = await fetch('/api/products/saved');
    const data = await response.json();
    
    if (data.success && data.data) {
      displaySavedProducts(data.data);
    } else {
      showError('savedProducts', data.error || 'No saved products');
    }
  } catch (error) {
    console.error('Error loading saved products:', error);
    showError('savedProducts', 'Error loading saved products');
  }
}

function displaySavedProducts(products) {
  const container = document.getElementById('savedProducts');
  if (!container) return;
  
  if (products.length === 0) {
    container.innerHTML = `
      <p class="loading-hint">No saved products yet</p>
      <div style="text-align: center; margin-top: 2rem;">
        <a href="/search" class="btn btn-primary">Start Searching for Products</a>
      </div>
    `;
    return;
  }
  
  // Parse JSON data if needed
  const parsedProducts = products.map(p => {
    try {
      return typeof p.data === 'string' ? JSON.parse(p.data) : p;
    } catch (e) {
      return p;
    }
  });
  
  container.innerHTML = `
    <div style="margin-bottom: 1rem; text-align: right;">
      <button class="btn btn-small" onclick="exportProducts(${JSON.stringify(parsedProducts).replace(/"/g, '&quot;')})">Export All to CSV</button>
    </div>
    <div class="products-grid">
      ${parsedProducts.map(product => `
        <div class="product-card">
          <img src="${product.image || 'https://via.placeholder.com/200?text=Product'}" 
               alt="${product.name}" 
               class="product-image"
               onerror="this.src='https://via.placeholder.com/200?text=No+Image'">
          <div class="product-info">
            <h3 class="product-name">${product.name}</h3>
            <div class="product-stats">
              <div class="stat-item">Price: <strong>${formatCurrency(product.price)}</strong></div>
              <div class="stat-item">Sales: <strong>${formatNumber(product.sales)}</strong></div>
              <div class="stat-item">GMV: <strong>${formatCurrency(product.gmv)}</strong></div>
              <div class="stat-item">Rating: <strong>⭐ ${product.rating}</strong></div>
            </div>
            <div class="product-actions">
              <a href="/product/${product.id}" class="btn btn-primary btn-small">View</a>
              <button class="btn btn-small btn-secondary" onclick="deleteSavedProduct('${product.id}')">Delete</button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

async function deleteSavedProduct(productId) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  
  try {
    const response = await fetch(`/api/products/saved/${productId}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    if (data.success) {
      alert('Product deleted successfully');
      loadSavedProducts();
    } else {
      alert('Error deleting product: ' + data.error);
    }
  } catch (error) {
    console.error('Error deleting product:', error);
    alert('Error deleting product');
  }
}
