/**
 * AI Search Widget for Shopify
 * Replaces default search with advanced AI-powered search
 */
(function() {
  'use strict';

  // Configuration - will be replaced with actual host during deployment
  const API_BASE = window.location.origin + '/api';
  
  // Widget state
  let searchTimeout = null;
  let isWidgetInitialized = false;
  let originalSearchInputs = [];

  /**
   * Initialize the search widget
   */
  function initWidget() {
    if (isWidgetInitialized) return;
    
    // Find all search inputs on the page
    const searchInputs = document.querySelectorAll('input[type="search"], input[name*="q"], input[placeholder*="search" i]');
    
    searchInputs.forEach(input => {
      if (!input.dataset.aiSearchEnhanced) {
        enhanceSearchInput(input);
        originalSearchInputs.push(input);
      }
    });

    // Also look for search forms
    const searchForms = document.querySelectorAll('form[action*="/search"], form[role="search"]');
    searchForms.forEach(form => {
      if (!form.dataset.aiSearchEnhanced) {
        enhanceSearchForm(form);
      }
    });

    isWidgetInitialized = true;
    console.log('AI Search Widget initialized');
  }

  /**
   * Enhance a search input with autocomplete
   */
  function enhanceSearchInput(input) {
    input.dataset.aiSearchEnhanced = 'true';
    
    // Create suggestions container
    const suggestionsContainer = document.createElement('div');
    suggestionsContainer.className = 'ai-search-suggestions';
    suggestionsContainer.style.cssText = `
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 0.5rem;
      box-shadow: 0 10px 25px rgba(0,0,0,0.1);
      z-index: 9999;
      max-height: 400px;
      overflow-y: auto;
      display: none;
    `;
    
    // Wrap input in relative container if needed
    const inputParent = input.parentElement;
    if (getComputedStyle(inputParent).position !== 'relative') {
      const wrapper = document.createElement('div');
      wrapper.style.position = 'relative';
      inputParent.insertBefore(wrapper, input);
      wrapper.appendChild(input);
    }
    
    input.parentNode.appendChild(suggestionsContainer);

    // Add input event listener
    input.addEventListener('input', function(e) {
      const query = e.target.value.trim();
      
      clearTimeout(searchTimeout);
      
      if (query.length < 2) {
        suggestionsContainer.style.display = 'none';
        return;
      }

      searchTimeout = setTimeout(() => {
        fetchSuggestions(query, suggestionsContainer);
      }, 300);
    });

    // Hide suggestions on blur
    input.addEventListener('blur', function() {
      setTimeout(() => {
        suggestionsContainer.style.display = 'none';
      }, 200);
    });

    // Handle keyboard navigation
    input.addEventListener('keydown', function(e) {
      handleKeyboardNavigation(e, suggestionsContainer);
    });
  }

  /**
   * Enhance search form with results page redirect
   */
  function enhanceSearchForm(form) {
    form.dataset.aiSearchEnhanced = 'true';
    
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      
      const searchInput = form.querySelector('input[type="search"], input[name*="q"]');
      if (searchInput) {
        const query = searchInput.value.trim();
        if (query) {
          showSearchResults(query);
        }
      }
    });
  }

  /**
   * Fetch autocomplete suggestions
   */
  async function fetchSuggestions(query, container) {
    try {
      const response = await fetch(`${API_BASE}/suggest?q=${encodeURIComponent(query)}&limit=8`);
      const data = await response.json();
      
      if (data.success && data.suggestions.length > 0) {
        renderSuggestions(data.suggestions, container, query);
        container.style.display = 'block';
      } else {
        container.style.display = 'none';
      }
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
      container.style.display = 'none';
    }
  }

  /**
   * Render suggestions in container
   */
  function renderSuggestions(suggestions, container, query) {
    const highlightedQuery = highlightMatch(query);
    
    let html = '<div class="ai-suggestions-list">';
    
    suggestions.forEach(item => {
      html += `
        <div class="ai-suggestion-item" data-url="${getProductUrl(item)}">
          <div class="ai-suggestion-title">${highlightText(item.title, query)}</div>
          ${item.product_type ? `<div class="ai-suggestion-type">${escapeHtml(item.product_type)}</div>` : ''}
        </div>
      `;
    });
    
    html += '</div>';
    html += `
      <div class="ai-view-all">
        <a href="/search?q=${encodeURIComponent(query)}">View all results →</a>
      </div>
    `;
    
    container.innerHTML = html;
    
    // Add click handlers
    container.querySelectorAll('.ai-suggestion-item').forEach(item => {
      item.addEventListener('click', function() {
        window.location.href = this.dataset.url;
      });
    });
  }

  /**
   * Show full search results overlay
   */
  async function showSearchResults(query) {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'ai-search-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 99999;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding-top: 60px;
    `;

    // Create results container
    const resultsContainer = document.createElement('div');
    resultsContainer.className = 'ai-search-results-container';
    resultsContainer.style.cssText = `
      background: white;
      width: 90%;
      max-width: 1200px;
      max-height: 80vh;
      border-radius: 1rem;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 1.5rem;
      border-bottom: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;
    header.innerHTML = `
      <h2 style="margin: 0; font-size: 1.25rem;">Search Results for "${escapeHtml(query)}"</h2>
      <button class="ai-close-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
    `;

    // Content area
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1;
    `;
    content.innerHTML = '<div class="ai-loading">Loading...</div>';

    // Filters sidebar
    const filtersPanel = document.createElement('div');
    filtersPanel.style.cssText = `
      padding: 1.5rem;
      border-top: 1px solid #e5e7eb;
      background: #f9fafb;
    `;
    filtersPanel.innerHTML = `
      <div style="display: flex; gap: 1rem; flex-wrap: wrap; align-items: center;">
        <label>Price: 
          <input type="number" id="ai-min-price" placeholder="Min" style="width: 80px; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 0.25rem;">
        </label>
        <label>to</label>
        <label>
          <input type="number" id="ai-max-price" placeholder="Max" style="width: 80px; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 0.25rem;">
        </label>
        <label>
          <input type="checkbox" id="ai-available"> In Stock Only
        </label>
        <button id="ai-apply-filters" style="padding: 0.5rem 1rem; background: #008060; color: white; border: none; border-radius: 0.25rem; cursor: pointer;">Apply Filters</button>
      </div>
    `;

    resultsContainer.appendChild(header);
    resultsContainer.appendChild(content);
    resultsContainer.appendChild(filtersPanel);
    overlay.appendChild(resultsContainer);
    document.body.appendChild(overlay);

    // Close handler
    header.querySelector('.ai-close-btn').addEventListener('click', () => {
      overlay.remove();
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.remove();
      }
    });

    // Fetch and display results
    await displaySearchResults(query, content);

    // Filter handler
    document.getElementById('ai-apply-filters').addEventListener('click', () => {
      const minPrice = document.getElementById('ai-min-price').value;
      const maxPrice = document.getElementById('ai-max-price').value;
      const available = document.getElementById('ai-available').checked;
      
      let filterQuery = query;
      if (minPrice) filterQuery += ` min_price:${minPrice}`;
      if (maxPrice) filterQuery += ` max_price:${maxPrice}`;
      if (available) filterQuery += ` in_stock:true`;
      
      displaySearchResults(filterQuery, content, { minPrice, maxPrice, available });
    });
  }

  /**
   * Display search results in container
   */
  async function displaySearchResults(query, container, filters = {}) {
    try {
      let url = `${API_BASE}/search?q=${encodeURIComponent(query)}&limit=20`;
      if (filters.minPrice) url += `&minPrice=${filters.minPrice}`;
      if (filters.maxPrice) url += `&maxPrice=${filters.maxPrice}`;
      if (filters.available !== undefined) url += `&available=${filters.available}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        let html = '';
        
        if (data.correctedQuery) {
          html += `<p style="color: #6b7280; margin-bottom: 1rem;">Did you mean: <strong>${escapeHtml(data.correctedQuery)}</strong>?</p>`;
        }
        
        if (data.results.length === 0) {
          html = '<p>No products found. Try a different search term.</p>';
        } else {
          html = `<p style="color: #6b7280; margin-bottom: 1rem;">${data.count} results found</p>`;
          html += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem;">';
          
          data.results.forEach(product => {
            html += `
              <div class="ai-product-card" style="border: 1px solid #e5e7eb; border-radius: 0.5rem; padding: 1rem; text-align: center; cursor: pointer;" data-url="${getProductUrl(product)}">
                <div style="font-weight: 600; margin-bottom: 0.5rem; height: 40px; overflow: hidden;">${highlightText(product.title, query)}</div>
                <div style="color: #6b7280; font-size: 0.875rem; margin-bottom: 0.5rem;">${escapeHtml(product.vendor || '')}</div>
                <div style="color: #008060; font-weight: 600;">$${product.price_min.toFixed(2)}${product.price_max > product.price_min ? ' - $' + product.price_max.toFixed(2) : ''}</div>
                ${product.available ? '<span style="display: inline-block; margin-top: 0.5rem; padding: 0.25rem 0.5rem; background: #d1fae5; color: #065f46; font-size: 0.75rem; border-radius: 9999px;">In Stock</span>' : ''}
              </div>
            `;
          });
          
          html += '</div>';
        }
        
        container.innerHTML = html;
        
        // Add click handlers to product cards
        container.querySelectorAll('.ai-product-card').forEach(card => {
          card.addEventListener('click', function() {
            window.location.href = this.dataset.url;
          });
        });
      } else {
        container.innerHTML = '<p>Error loading results. Please try again.</p>';
      }
    } catch (error) {
      console.error('Failed to fetch search results:', error);
      container.innerHTML = '<p>Error loading results. Please try again.</p>';
    }
  }

  /**
   * Handle keyboard navigation in suggestions
   */
  function handleKeyboardNavigation(e, container) {
    const items = container.querySelectorAll('.ai-suggestion-item');
    if (items.length === 0) return;
    
    const activeItem = container.querySelector('.ai-suggestion-item.active');
    let index = Array.from(items).indexOf(activeItem);
    
    switch(e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (activeItem) activeItem.classList.remove('active');
        index = (index + 1) % items.length;
        items[index].classList.add('active');
        items[index].scrollIntoView({ block: 'nearest' });
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        if (activeItem) activeItem.classList.remove('active');
        index = index <= 0 ? items.length - 1 : index - 1;
        items[index].classList.add('active');
        items[index].scrollIntoView({ block: 'nearest' });
        break;
        
      case 'Enter':
        if (activeItem) {
          e.preventDefault();
          window.location.href = activeItem.dataset.url;
        }
        break;
        
      case 'Escape':
        container.style.display = 'none';
        break;
    }
  }

  /**
   * Helper functions
   */
  function highlightMatch(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightText(text, query) {
    if (!query) return escapeHtml(text);
    const regex = new RegExp(`(${escapeHtml(query)})`, 'gi');
    return escapeHtml(text).replace(regex, '<mark style="background: #fef3c7; padding: 0 2px;">$1</mark>');
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function getProductUrl(product) {
    // Try to get product URL from various sources
    if (product.url) return product.url;
    if (product.handle) return `/products/${product.handle}`;
    if (product.shopify_id) return `/products/${product.shopify_id}`;
    return '/search';
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }

  // Re-initialize on SPA navigation (if needed)
  document.addEventListener('page:load', initWidget);
  document.addEventListener('turbo:render', initWidget);

})();
