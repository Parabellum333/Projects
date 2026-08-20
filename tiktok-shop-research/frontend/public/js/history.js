// Search history functionality

document.addEventListener('DOMContentLoaded', function() {
  loadSearchHistory();
});

async function loadSearchHistory() {
  const container = document.getElementById('searchHistory');
  showLoading('searchHistory');
  
  try {
    const response = await fetch('/api/products/history?limit=50');
    const data = await response.json();
    
    if (data.success && data.data) {
      displaySearchHistory(data.data);
    } else {
      showError('searchHistory', data.error || 'No search history');
    }
  } catch (error) {
    console.error('Error loading search history:', error);
    showError('searchHistory', 'Error loading search history');
  }
}

function displaySearchHistory(history) {
  const container = document.getElementById('searchHistory');
  if (!container) return;
  
  if (history.length === 0) {
    container.innerHTML = `
      <p class="loading-hint">No search history yet</p>
      <div style="text-align: center; margin-top: 2rem;">
        <a href="/search" class="btn btn-primary">Start Searching</a>
      </div>
    `;
    return;
  }
  
  container.innerHTML = `
    <div style="margin-bottom: 1rem;">
      <button class="btn btn-small" onclick="clearHistory()">Clear History</button>
    </div>
    <div>
      ${history.map(item => {
        let params = {};
        try {
          params = typeof item.search_params === 'string' ? JSON.parse(item.search_params) : {};
        } catch (e) {
          params = {};
        }
        
        const queryParams = new URLSearchParams();
        if (params.keywords) queryParams.append('keywords', params.keywords);
        if (params.category) queryParams.append('category', params.category);
        if (params.country) queryParams.append('country', params.country);
        
        const date = new Date(item.created_at);
        const formattedDate = date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        
        return `
          <div class="history-item">
            <div class="history-details">
              <strong>${item.query_type.replace('_', ' ').toUpperCase()}</strong>
              <p style="color: #666; margin: 0.5rem 0;">
                ${Object.entries(params).map(([key, value]) => 
                  value ? `${key}: ${value}` : ''
                ).filter(Boolean).join(' | ') || 'No filters'}
              </p>
              <span class="history-date">${formattedDate}</span>
            </div>
            <div>
              <span style="color: #999; margin-right: 1rem;">${item.results_count} results</span>
              ${item.query_type === 'product_search' ? `
                <a href="/search" class="btn btn-small btn-primary" onclick="reapplyFilters('${item.search_params}')">Re-search</a>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function reapplyFilters(searchParamsStr) {
  try {
    const params = JSON.parse(searchParamsStr);
    
    // Fill in the search form
    if (params.keywords) document.getElementById('keywords').value = params.keywords;
    if (params.category) document.getElementById('category').value = params.category;
    if (params.country) document.getElementById('country').value = params.country;
    if (params.minPrice) document.getElementById('minPrice').value = params.minPrice;
    if (params.maxPrice) document.getElementById('maxPrice').value = params.maxPrice;
    if (params.minRating) document.getElementById('minRating').value = params.minRating;
    if (params.minSales) document.getElementById('minSales').value = params.minSales;
    
    // Navigate to search page and trigger search
    window.location.href = '/search';
  } catch (error) {
    console.error('Error reapplying filters:', error);
  }
}

async function clearHistory() {
  if (!confirm('Are you sure you want to clear all search history?')) return;
  
  // Note: You might want to add a DELETE endpoint for clearing history
  alert('History cleared (implement DELETE endpoint for full functionality)');
  loadSearchHistory();
}
