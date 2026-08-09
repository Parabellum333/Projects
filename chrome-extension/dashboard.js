// Dashboard script for Price Tracker extension

let allProducts = {};
let currentChart = null;
let selectedProductUrl = null;

document.addEventListener('DOMContentLoaded', async () => {
  await loadProducts();
  setupEventListeners();
});

async function loadProducts() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getProducts' });
    allProducts = response.products || {};
    renderProducts(allProducts);
    updateStats(allProducts);
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productsGrid');
  const noProducts = document.getElementById('noProducts');
  
  const productArray = Object.values(products);
  
  if (productArray.length === 0) {
    grid.innerHTML = '';
    noProducts.style.display = 'block';
    return;
  }
  
  noProducts.style.display = 'none';
  
  grid.innerHTML = productArray.map(product => `
    <div class="product-card" data-url="${escapeHtml(product.url)}">
      <img src="${escapeHtml(product.imageUrl || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23f5f5f5%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23999%22>No Image</text></svg>')}" 
           alt="${escapeHtml(product.title)}" 
           class="product-image"
           onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23f5f5f5%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23999%22>No Image</text></svg>'">
      <div class="product-info">
        <div class="product-title">${escapeHtml(product.title)}</div>
        <div class="product-price">${formatPrice(product.currentPrice, product.currency)}</div>
        ${product.lowestPrice && product.currentPrice > product.lowestPrice ? 
          `<div class="product-old-price">Min: ${formatPrice(product.lowestPrice, product.currency)}</div>` : ''}
        <div class="product-domain">${escapeHtml(product.domain)}</div>
      </div>
    </div>
  `).join('');
  
  // Add click listeners to product cards
  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => {
      const url = card.getAttribute('data-url');
      openProductModal(url);
    });
  });
}

function updateStats(products) {
  const productArray = Object.values(products);
  
  // Total products
  document.getElementById('totalProducts').textContent = productArray.length;
  
  // Calculate potential savings (difference between current and lowest price)
  let totalSavings = 0;
  let priceDropsCount = 0;
  const domainCounts = {};
  
  productArray.forEach(product => {
    if (product.currentPrice && product.lowestPrice) {
      const savings = product.currentPrice - product.lowestPrice;
      if (savings > 0) {
        totalSavings += savings;
        priceDropsCount++;
      }
    }
    
    // Count domains
    if (product.domain) {
      domainCounts[product.domain] = (domainCounts[product.domain] || 0) + 1;
    }
  });
  
  // Find top store
  let topStore = '-';
  let maxCount = 0;
  for (const [domain, count] of Object.entries(domainCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topStore = domain;
    }
  }
  
  document.getElementById('totalSavings').textContent = formatPrice(totalSavings, 'RON');
  document.getElementById('priceDrops').textContent = priceDropsCount;
  document.getElementById('topStore').textContent = topStore !== '-' ? topStore.replace('www.', '') : '-';
}

function openProductModal(url) {
  const product = allProducts[url];
  if (!product) return;
  
  selectedProductUrl = url;
  
  // Fill modal data
  document.getElementById('modalTitle').textContent = product.title;
  document.getElementById('modalUrl').href = product.url;
  document.getElementById('modalImage').src = product.imageUrl || '';
  document.getElementById('modalCurrentPrice').textContent = formatPrice(product.currentPrice, product.currency);
  document.getElementById('modalLowestPrice').textContent = formatPrice(product.lowestPrice, product.currency);
  document.getElementById('modalHighestPrice').textContent = formatPrice(product.highestPrice, product.currency);
  
  // Show modal
  document.getElementById('productModal').style.display = 'flex';
  
  // Create price chart
  createPriceChart(product);
}

function createPriceChart(product) {
  const ctx = document.getElementById('priceChart').getContext('2d');
  
  // Destroy existing chart
  if (currentChart) {
    currentChart.destroy();
  }
  
  const history = product.priceHistory || [];
  
  if (history.length === 0) {
    return;
  }
  
  // Prepare data
  const labels = history.map(entry => {
    const date = new Date(entry.timestamp);
    return date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
  });
  
  const prices = history.map(entry => entry.price);
  
  currentChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Preț',
        data: prices,
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#667eea'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.parsed.y.toFixed(2)} ${product.currency}`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            callback: (value) => `${value.toFixed(2)} ${product.currency}`
          }
        },
        x: {
          display: true
        }
      }
    }
  });
}

function setupEventListeners() {
  // Close modal
  document.querySelector('.close-modal').addEventListener('click', () => {
    document.getElementById('productModal').style.display = 'none';
  });
  
  // Close modal when clicking outside
  document.getElementById('productModal').addEventListener('click', (e) => {
    if (e.target.id === 'productModal') {
      document.getElementById('productModal').style.display = 'none';
    }
  });
  
  // Delete from modal
  document.getElementById('deleteFromModal').addEventListener('click', async () => {
    if (selectedProductUrl && confirm('Ești sigur că vrei să elimini acest produs din urmărire?')) {
      try {
        await chrome.runtime.sendMessage({ 
          action: 'deleteProduct', 
          url: selectedProductUrl 
        });
        await loadProducts();
        document.getElementById('productModal').style.display = 'none';
      } catch (error) {
        alert('Eroare la eliminarea produsului: ' + error.message);
      }
    }
  });
  
  // Search functionality
  document.getElementById('searchInput').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = Object.values(allProducts).filter(product => 
      product.title.toLowerCase().includes(searchTerm) ||
      product.domain.toLowerCase().includes(searchTerm)
    );
    renderProducts(filtered.reduce((acc, p) => ({ ...acc, [p.url]: p }), {}));
  });
  
  // Sort functionality
  document.getElementById('sortSelect').addEventListener('change', (e) => {
    const sortType = e.target.value;
    let sorted = Object.values(allProducts);
    
    switch (sortType) {
      case 'recent':
        sorted.sort((a, b) => b.updatedAt - a.updatedAt);
        break;
      case 'price-low':
        sorted.sort((a, b) => (a.currentPrice || 0) - (b.currentPrice || 0));
        break;
      case 'price-high':
        sorted.sort((a, b) => (b.currentPrice || 0) - (a.currentPrice || 0));
        break;
      case 'name':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }
    
    renderProducts(sorted.reduce((acc, p) => ({ ...acc, [p.url]: p }), {}));
  });
  
  // Add first product button
  document.getElementById('addFirstProduct').addEventListener('click', () => {
    window.close();
  });
}

// Utility functions
function formatPrice(price, currency = 'RON') {
  if (!price) return '-';
  return `${price.toFixed(2)} ${currency}`;
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
