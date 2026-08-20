// Main JavaScript for TikTok Shop Research App

// Utility function to format numbers
function formatNumber(num) {
  if (!num && num !== 0) return '-';
  return new Intl.NumberFormat().format(num);
}

// Format currency
function formatCurrency(amount) {
  if (!amount && amount !== 0) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

// Create product card HTML
function createProductCard(product) {
  return `
    <div class="product-card" data-product-id="${product.id}">
      <img src="${product.image || 'https://via.placeholder.com/200?text=No+Image'}" 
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
          <div class="stat-item">Conversion: <strong>${product.conversion_rate}%</strong></div>
          <div class="stat-item">Country: <strong>${product.country}</strong></div>
        </div>
        <div class="product-actions">
          <a href="/product/${product.id}" class="btn btn-primary btn-small">Details</a>
          <a href="/competitors/${product.id}" class="btn btn-secondary btn-small">Analyze</a>
          <button class="btn btn-small" onclick="saveProduct('${product.id}')">Save</button>
        </div>
      </div>
    </div>
  `;
}

// Save product to database
async function saveProduct(productId) {
  try {
    const response = await fetch(`/api/products/product/${productId}`);
    const data = await response.json();
    
    if (data.success) {
      const saveResponse = await fetch('/api/products/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.data)
      });
      
      const saveData = await saveResponse.json();
      if (saveData.success) {
        alert('Product saved successfully!');
      } else {
        alert('Error saving product: ' + saveData.error);
      }
    }
  } catch (error) {
    console.error('Error saving product:', error);
    alert('Error saving product');
  }
}

// Export products to CSV
async function exportProducts(products) {
  try {
    const response = await fetch('/api/products/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products })
    });
    
    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tiktok_products.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } else {
      alert('Error exporting products');
    }
  } catch (error) {
    console.error('Error exporting products:', error);
    alert('Error exporting products');
  }
}

// Show loading state
function showLoading(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.innerHTML = '<p class="loading-hint">Loading...</p>';
  }
}

// Show error message
function showError(elementId, message) {
  const element = document.getElementById(elementId);
  if (element) {
    element.innerHTML = `<p class="loading-hint" style="color: #fe2c55;">Error: ${message}</p>`;
  }
}
