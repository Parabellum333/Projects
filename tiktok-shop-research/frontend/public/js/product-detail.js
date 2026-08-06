// Product detail page functionality

document.addEventListener('DOMContentLoaded', function() {
  if (typeof productId !== 'undefined' && productId) {
    loadProductDetails(productId);
  }
});

async function loadProductDetails(id) {
  const container = document.getElementById('productDetail');
  showLoading('productDetail');
  
  try {
    const response = await fetch(`/api/products/product/${id}`);
    const data = await response.json();
    
    if (data.success && data.data) {
      displayProductDetail(data.data);
    } else {
      showError('productDetail', data.error || 'Product not found');
    }
  } catch (error) {
    console.error('Error loading product details:', error);
    showError('productDetail', 'Error loading product details');
  }
}

function displayProductDetail(product) {
  const container = document.getElementById('productDetail');
  if (!container) return;
  
  container.innerHTML = `
    <div class="detail-header">
      <div class="detail-image">
        <img src="${product.images?.[0] || product.image || 'https://via.placeholder.com/400?text=Product'}" 
             alt="${product.name}"
             onerror="this.src='https://via.placeholder.com/400?text=No+Image'">
      </div>
      <div class="detail-info">
        <h2>${product.name}</h2>
        <p style="color: #666; margin-bottom: 1rem;">${product.description || ''}</p>
        <div class="detail-price">${formatCurrency(product.price)}</div>
        
        <div class="detail-stats">
          <div class="stat-card" style="background: #fe2c55;">
            <span class="stat-number">${formatNumber(product.sales)}</span>
            <span class="stat-label">Total Sales</span>
          </div>
          <div class="stat-card" style="background: #25f4ee;">
            <span class="stat-number">${formatCurrency(product.gmv)}</span>
            <span class="stat-label">GMV</span>
          </div>
          <div class="stat-card" style="background: #fe2c55;">
            <span class="stat-number">⭐ ${product.rating}</span>
            <span class="stat-label">Rating</span>
          </div>
          <div class="stat-card" style="background: #25f4ee;">
            <span class="stat-number">${product.conversion_rate}%</span>
            <span class="stat-label">Conversion Rate</span>
          </div>
        </div>
        
        <div style="margin-top: 1.5rem;">
          <p><strong>Category:</strong> ${product.category}</p>
          <p><strong>Country:</strong> ${product.country}</p>
          <p><strong>Reviews:</strong> ${formatNumber(product.reviews_count || 0)}</p>
          ${product.shop ? `
            <p><strong>Shop:</strong> ${product.shop.name} (⭐ ${product.shop.rating})</p>
            <p><strong>Shop Followers:</strong> ${formatNumber(product.shop.followers)}</p>
          ` : ''}
        </div>
        
        <div class="product-actions" style="margin-top: 2rem;">
          <a href="/competitors/${product.id}" class="btn btn-primary">Analyze Competitors</a>
          <button class="btn btn-secondary" onclick="saveProduct('${product.id}')">Save Product</button>
          <button class="btn btn-small" onclick="exportProducts([${JSON.stringify(product)}])">Export CSV</button>
        </div>
      </div>
    </div>
    
    ${product.variations ? `
      <div style="margin-top: 2rem;">
        <h3>Product Variations</h3>
        <table style="width: 100%; border-collapse: collapse; margin-top: 1rem;">
          <thead>
            <tr style="background: #f5f5f5;">
              <th style="padding: 1rem; text-align: left;">Color</th>
              <th style="padding: 1rem; text-align: left;">Stock</th>
            </tr>
          </thead>
          <tbody>
            ${product.variations.map(v => `
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem;">${v.color}</td>
                <td style="padding: 1rem;">${v.stock} units</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : ''}
  `;
}
