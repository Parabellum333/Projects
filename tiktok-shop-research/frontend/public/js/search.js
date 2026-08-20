// Search functionality for TikTok Shop Research App

let currentProducts = [];
let currentPage = 1;
const pageSize = 20;

document.addEventListener('DOMContentLoaded', function() {
  const searchForm = document.getElementById('searchForm');
  const exportBtn = document.getElementById('exportBtn');
  
  if (searchForm) {
    searchForm.addEventListener('submit', handleSearch);
  }
  
  if (exportBtn) {
    exportBtn.addEventListener('click', handleExport);
  }
});

async function handleSearch(e) {
  e.preventDefault();
  
  const formData = {
    keywords: document.getElementById('keywords').value,
    category: document.getElementById('category').value,
    country: document.getElementById('country').value,
    minPrice: document.getElementById('minPrice').value,
    maxPrice: document.getElementById('maxPrice').value,
    minRating: document.getElementById('minRating').value,
    minSales: document.getElementById('minSales').value,
    page: currentPage,
    pageSize: pageSize
  };
  
  showLoading('productsGrid');
  document.getElementById('exportBtn').style.display = 'none';
  
  try {
    const response = await fetch('/api/products/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    const data = await response.json();
    
    if (data.success && data.data.products) {
      currentProducts = data.data.products;
      displayProducts(currentProducts);
      updateResultsCount(data.data.total || currentProducts.length);
      document.getElementById('exportBtn').style.display = 'block';
    } else {
      showError('productsGrid', data.error || 'No products found');
    }
  } catch (error) {
    console.error('Search error:', error);
    showError('productsGrid', 'Error searching products');
  }
}

function displayProducts(products) {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  
  if (products.length === 0) {
    grid.innerHTML = '<p class="loading-hint">No products found</p>';
    return;
  }
  
  grid.innerHTML = products.map(product => createProductCard(product)).join('');
}

function updateResultsCount(count) {
  const countElement = document.getElementById('resultsCount');
  if (countElement) {
    countElement.textContent = `Found ${count} products`;
  }
}

function handleExport() {
  if (currentProducts.length > 0) {
    exportProducts(currentProducts);
  }
}

// Reset form handler
const resetButton = document.querySelector('button[type="reset"]');
if (resetButton) {
  resetButton.addEventListener('click', function() {
    setTimeout(() => {
      currentPage = 1;
      document.getElementById('productsGrid').innerHTML = '';
      document.getElementById('resultsCount').textContent = 'No results yet';
      document.getElementById('exportBtn').style.display = 'none';
      currentProducts = [];
    }, 100);
  });
}
