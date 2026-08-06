// Competitor analysis functionality

document.addEventListener('DOMContentLoaded', function() {
  if (typeof productId !== 'undefined' && productId) {
    loadCompetitorAnalysis(productId);
  }
});

async function loadCompetitorAnalysis(id) {
  const container = document.getElementById('competitorAnalysis');
  showLoading('competitorAnalysis');
  
  try {
    const response = await fetch(`/api/products/product/${id}/competitors`);
    const data = await response.json();
    
    if (data.success && data.data) {
      displayCompetitorAnalysis(data.data);
    } else {
      showError('competitorAnalysis', data.error || 'Error loading analysis');
    }
  } catch (error) {
    console.error('Error loading competitor analysis:', error);
    showError('competitorAnalysis', 'Error loading competitor analysis');
  }
}

function displayCompetitorAnalysis(analysisData) {
  const container = document.getElementById('competitorAnalysis');
  if (!container) return;
  
  const { product, competitors, analysis } = analysisData;
  
  container.innerHTML = `
    <div class="analysis-summary">
      <h2>Market Analysis Summary</h2>
      ${analysis ? `
        <div class="analysis-grid">
          <div>
            <strong>Price Position:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">
              ${analysis.pricePosition === 'below_average' ? '✅ Below Market Average' : '⚠️ Above Market Average'}
            </span>
          </div>
          <div>
            <strong>Sales Position:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">
              ${analysis.salesPosition === 'above_average' ? '✅ Above Market Average' : '⚠️ Below Market Average'}
            </span>
          </div>
          <div>
            <strong>Rating Position:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">
              ${analysis.ratingPosition === 'competitive' ? '✅ Competitive' : '⚠️ Needs Improvement'}
            </span>
          </div>
          <div>
            <strong>Total Competitors:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">
              ${analysis.totalCompetitors}
            </span>
          </div>
        </div>
        <div class="analysis-grid" style="margin-top: 1.5rem;">
          <div>
            <strong>Avg Market Price:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">$${analysis.averageMarketPrice}</span>
          </div>
          <div>
            <strong>Avg Market Sales:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">${formatNumber(analysis.averageMarketSales)}</span>
          </div>
          <div>
            <strong>Avg Market Rating:</strong>
            <span style="display: block; font-size: 1.2rem; margin-top: 0.5rem;">⭐ ${analysis.averageMarketRating}</span>
          </div>
        </div>
      ` : '<p>No analysis available</p>'}
    </div>
    
    <div class="competitors-list">
      <h3>Top Competitors (${competitors?.length || 0})</h3>
      ${competitors && competitors.length > 0 ? `
        <div class="products-grid">
          ${competitors.map(comp => `
            <div class="product-card">
              <img src="${comp.image || 'https://via.placeholder.com/200?text=Product'}" 
                   alt="${comp.name}" 
                   class="product-image"
                   onerror="this.src='https://via.placeholder.com/200?text=No+Image'">
              <div class="product-info">
                <h3 class="product-name">${comp.name}</h3>
                <div class="product-stats">
                  <div class="stat-item">Price: <strong>${formatCurrency(comp.price)}</strong></div>
                  <div class="stat-item">Sales: <strong>${formatNumber(comp.sales)}</strong></div>
                  <div class="stat-item">Rating: <strong>⭐ ${comp.rating}</strong></div>
                  <div class="stat-item">Shop: <strong>${comp.shop_name || 'Unknown'}</strong></div>
                </div>
                <div class="product-actions">
                  <a href="/product/${comp.id}" class="btn btn-primary btn-small">View</a>
                  <button class="btn btn-small" onclick="saveProduct('${comp.id}')">Save</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="loading-hint">No competitors found</p>'}
    </div>
    
    <div style="margin-top: 2rem; text-align: center;">
      <a href="/product/${product.id}" class="btn btn-secondary">Back to Product Details</a>
    </div>
  `;
}
