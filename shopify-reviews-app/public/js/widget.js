/**
 * Shopify Reviews Widget JavaScript
 * Se încarcă în tema Shopify pentru a afișa recenziile
 */

(function() {
  'use strict';

  // Configurare widget
  const WIDGET_CONFIG = {
    apiBaseUrl: window.SHOPIFY_REVIEWS_API_URL || '',
    shopDomain: window.SHOPIFY_REVIEWS_SHOP_DOMAIN || '',
    productId: window.SHOPIFY_REVIEWS_PRODUCT_ID || null,
    primaryColor: window.SHOPIFY_REVIEWS_PRIMARY_COLOR || '#3b82f6',
    starColor: window.SHOPIFY_REVIEWS_STAR_COLOR || '#fbbf24',
    backgroundColor: window.SHOPIFY_REVIEWS_BG_COLOR || '#ffffff',
    position: window.SHOPIFY_REVIEWS_POSITION || 'below_description'
  };

  // State
  let reviews = [];
  let averageRating = 0;
  let totalReviews = 0;

  /**
   * Inițializează widget-ul
   */
  function initWidget() {
    if (!WIDGET_CONFIG.productId) {
      console.error('Shopify Reviews: Product ID is missing');
      return;
    }

    // Aplică variabile CSS
    applyCustomStyles();

    // Încarcă recenziile
    loadReviews();

    // Renderizează widget-ul
    renderWidget();
  }

  /**
   * Aplică stiluri personalizate din setări
   */
  function applyCustomStyles() {
    const root = document.documentElement;
    root.style.setProperty('--sr-primary-color', WIDGET_CONFIG.primaryColor);
    root.style.setProperty('--sr-star-color', WIDGET_CONFIG.starColor);
    root.style.setProperty('--sr-bg-color', WIDGET_CONFIG.backgroundColor);
  }

  /**
   * Încarcă recenziile de la API
   */
  async function loadReviews() {
    try {
      const url = `${WIDGET_CONFIG.apiBaseUrl}/api/reviews?shop=${WIDGET_CONFIG.shopDomain}&product_id=${WIDGET_CONFIG.productId}`;
      const response = await fetch(url);
      const data = await response.json();

      reviews = data.reviews || [];
      averageRating = parseFloat(data.averageRating) || 0;
      totalReviews = data.totalReviews || 0;

      updateSummary();
    } catch (error) {
      console.error('Shopify Reviews: Error loading reviews:', error);
    }
  }

  /**
   * Actualizează suma rating-urilor
   */
  function updateSummary() {
    const summaryEl = document.querySelector('.sr-average-rating');
    const starsEl = document.querySelector('.sr-stars-display');
    const totalEl = document.querySelector('.sr-total-count');

    if (summaryEl) {
      summaryEl.textContent = averageRating.toFixed(1);
    }

    if (starsEl) {
      starsEl.innerHTML = generateStars(averageRating);
    }

    if (totalEl) {
      totalEl.textContent = `${totalReviews} recenzii`;
    }
  }

  /**
   * Generează HTML pentru stele
   */
  function generateStars(rating, size = 'normal') {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let html = '';

    for (let i = 0; i < fullStars; i++) {
      html += '<span class="sr-star">★</span>';
    }

    if (hasHalfStar) {
      html += '<span class="sr-star">★</span>';
    }

    for (let i = 0; i < emptyStars; i++) {
      html += '<span class="sr-star empty">★</span>';
    }

    return html;
  }

  /**
   * Randare widget principal
   */
  function renderWidget() {
    const container = document.getElementById('shopify-reviews-widget');
    if (!container) return;

    container.innerHTML = `
      <div class="shopify-reviews-widget">
        ${renderRatingSummary()}
        ${renderReviewForm()}
        ${renderReviewsList()}
        ${renderModal()}
      </div>
    `;

    // Adaugă event listeners
    attachEventListeners();
  }

  /**
   * Randare sumă rating-uri
   */
  function renderRatingSummary() {
    return `
      <div class="sr-rating-summary">
        <div>
          <span class="sr-average-rating">${averageRating.toFixed(1)}</span>
          <div class="sr-stars-display">${generateStars(averageRating)}</div>
        </div>
        <div class="sr-total-reviews">
          <span class="sr-total-count">${totalReviews} recenzii</span>
        </div>
      </div>
    `;
  }

  /**
   * Randare formular recenzie
   */
  function renderReviewForm() {
    return `
      <div class="sr-review-form-container">
        <h3 class="sr-form-title">Lasă o recenzie</h3>
        <form id="sr-review-form" enctype="multipart/form-data">
          <input type="hidden" name="shop" value="${WIDGET_CONFIG.shopDomain}">
          <input type="hidden" name="product_id" value="${WIDGET_CONFIG.productId}">
          
          <div class="sr-form-group">
            <label>Rating *</label>
            <div class="sr-rating-input">
              <input type="radio" name="rating" id="sr-rate5" value="5" required>
              <label for="sr-rate5">★</label>
              <input type="radio" name="rating" id="sr-rate4" value="4">
              <label for="sr-rate4">★</label>
              <input type="radio" name="rating" id="sr-rate3" value="3">
              <label for="sr-rate3">★</label>
              <input type="radio" name="rating" id="sr-rate2" value="2">
              <label for="sr-rate2">★</label>
              <input type="radio" name="rating" id="sr-rate1" value="1">
              <label for="sr-rate1">★</label>
            </div>
          </div>

          <div class="sr-form-group">
            <label for="sr-title">Titlu recenzie</label>
            <input type="text" id="sr-title" name="title" placeholder="Sumarizează experiența ta">
          </div>

          <div class="sr-form-group">
            <label for="sr-body">Recenzia ta *</label>
            <textarea id="sr-body" name="body" required placeholder="Descrie detaliat experiența cu produsul..."></textarea>
          </div>

          <div class="sr-form-group">
            <label for="sr-name">Numele tău</label>
            <input type="text" id="sr-name" name="customer_name" placeholder="Cum să te adresăm?">
          </div>

          <div class="sr-form-group">
            <label for="sr-email">Email *</label>
            <input type="email" id="sr-email" name="customer_email" required placeholder="email@exemplu.com">
          </div>

          <div class="sr-form-group">
            <label>Poze sau video (opțional)</label>
            <div class="sr-file-upload" onclick="document.getElementById('sr-media').click()">
              <p>📁 Click pentru a încărca fișiere</p>
              <p style="font-size: 0.85rem; color: #6b7280;">Maxim 10 fișiere, 50MB fiecare</p>
              <input type="file" id="sr-media" name="media" multiple accept="image/*,video/*">
            </div>
            <div class="sr-file-preview" id="sr-file-preview"></div>
          </div>

          <button type="submit" class="sr-btn">Trimite recenzie</button>
        </form>
      </div>
    `;
  }

  /**
   * Randare listă recenzii
   */
  function renderReviewsList() {
    if (reviews.length === 0) {
      return `
        <div class="sr-empty-state">
          <p>Nu există încă recenzii pentru acest produs.</p>
          <p>Fii primul care lasă o recenzie!</p>
        </div>
      `;
    }

    return `
      <div class="sr-reviews-list">
        ${reviews.map(review => renderReviewCard(review)).join('')}
      </div>
    `;
  }

  /**
   * Randare card recenzie individuală
   */
  function renderReviewCard(review) {
    const date = new Date(review.created_at).toLocaleDateString('ro-RO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const mediaHtml = review.media && review.media.length > 0
      ? `
        <div class="sr-review-media">
          ${review.media.map((item, index) => `
            <div class="sr-media-item" data-media-type="${item.media_type}" data-media-url="${item.file_url}">
              ${item.media_type === 'video'
                ? `<video src="${item.file_url}#t=0.1"></video>`
                : `<img src="${item.file_url}" alt="Review photo ${index + 1}">`
              }
            </div>
          `).join('')}
        </div>
      `
      : '';

    return `
      <div class="sr-review-card">
        <div class="sr-review-header">
          <div>
            <span class="sr-reviewer-name">${escapeHtml(review.customer_name || 'Client anonim')}</span>
            <span class="sr-verified-badge">✓ Achizient verificat</span>
          </div>
          <div class="sr-review-date">${date}</div>
        </div>
        <div class="sr-stars-display" style="margin-bottom: 0.5rem;">
          ${generateStars(review.rating)}
        </div>
        ${review.title ? `<div class="sr-review-title">${escapeHtml(review.title)}</div>` : ''}
        <div class="sr-review-body">${escapeHtml(review.body)}</div>
        ${mediaHtml}
      </div>
    `;
  }

  /**
   * Randare modal pentru media
   */
  function renderModal() {
    return `
      <div class="sr-modal" id="sr-modal">
        <button class="sr-modal-close" onclick="closeModal()">&times;</button>
        <div class="sr-modal-content" id="sr-modal-content"></div>
      </div>
    `;
  }

  /**
   * Atașare event listeners
   */
  function attachEventListeners() {
    // Formular submit
    const form = document.getElementById('sr-review-form');
    if (form) {
      form.addEventListener('submit', handleFormSubmit);
    }

    // Preview fișiere
    const fileInput = document.getElementById('sr-media');
    if (fileInput) {
      fileInput.addEventListener('change', handleFilePreview);
    }

    // Click pe media items
    document.querySelectorAll('.sr-media-item').forEach(item => {
      item.addEventListener('click', () => {
        const mediaType = item.getAttribute('data-media-type');
        const mediaUrl = item.getAttribute('data-media-url');
        openModal(mediaType, mediaUrl);
      });
    });
  }

  /**
   * Handle formular submit
   */
  async function handleFormSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');

    // Disable button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Se trimite...';

    try {
      const response = await fetch(`${WIDGET_CONFIG.apiBaseUrl}/api/reviews`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        alert(result.message);
        form.reset();
        document.getElementById('sr-file-preview').innerHTML = '';
        
        // Reîncarcă recenziile
        loadReviews();
      } else {
        alert('Eroare: ' + (result.error || 'Ceva nu a funcționat'));
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Eroare la trimiterea recenziei. Încearcă din nou.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Trimite recenzie';
    }
  }

  /**
   * Handle preview fișiere
   */
  function handleFilePreview(e) {
    const files = e.target.files;
    const previewContainer = document.getElementById('sr-file-preview');
    
    previewContainer.innerHTML = '';

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const previewItem = document.createElement('div');
        previewItem.className = 'sr-preview-item';
        
        if (file.type.startsWith('video/')) {
          previewItem.innerHTML = `<video src="${e.target.result}"></video>`;
        } else {
          previewItem.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        }
        
        previewContainer.appendChild(previewItem);
      };
      
      reader.readAsDataURL(file);
    });
  }

  /**
   * Deschide modal media
   */
  function openModal(mediaType, mediaUrl) {
    const modal = document.getElementById('sr-modal');
    const content = document.getElementById('sr-modal-content');

    if (mediaType === 'video') {
      content.innerHTML = `<video controls autoplay><source src="${mediaUrl}"></video>`;
    } else {
      content.innerHTML = `<img src="${mediaUrl}" alt="Full size">`;
    }

    modal.classList.add('active');
  }

  /**
   * Închide modal
   */
  function closeModal() {
    const modal = document.getElementById('sr-modal');
    modal.classList.remove('active');
    document.getElementById('sr-modal-content').innerHTML = '';
  }

  /**
   * Escape HTML pentru securitate
   */
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Expose functions globally
  window.closeModal = closeModal;

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }
})();
