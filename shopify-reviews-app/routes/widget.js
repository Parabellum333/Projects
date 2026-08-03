const express = require('express');
const router = express.Router();
const { verifyShop, loadAppSettings } = require('../middleware/auth');
const Review = require('../models/Review');
const AppSettings = require('../models/AppSettings');

/**
 * GET /widget/:productId - Get reviews for a specific product (API endpoint)
 */
router.get('/api/:productId', verifyShop, loadAppSettings, async (req, res) => {
  try {
    const { productId } = req.params;
    const reviews = Review.findByShopAndProduct(req.shop.id, productId, 'approved');
    
    // Parse photos and videos from JSON
    const parsedReviews = reviews.map(review => ({
      ...review,
      photos: review.photos ? JSON.parse(review.photos) : [],
      videos: review.videos ? JSON.parse(review.videos) : [],
    }));
    
    res.json({
      success: true,
      reviews: parsedReviews,
      settings: req.appSettings,
    });
  } catch (error) {
    console.error('Widget API error:', error);
    res.status(500).json({ error: 'Error loading reviews' });
  }
});

/**
 * GET /widget/styles.css - Widget CSS
 */
router.get('/styles.css', loadAppSettings, (req, res) => {
  const settings = req.appSettings;
  
  const css = `
/* Shopify Reviews Widget Styles */
#reviews-widget-container {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  max-width: 1200px;
  margin: 40px auto;
  padding: 20px;
}

.reviews-header {
  text-align: center;
  margin-bottom: 30px;
}

.reviews-title {
  font-size: 28px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 10px;
}

.reviews-summary {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-top: 15px;
}

.average-rating {
  font-size: 48px;
  font-weight: 700;
  color: ${settings.widget_color_primary};
}

.stars-display {
  display: flex;
  gap: 2px;
}

.star-icon {
  width: 24px;
  height: 24px;
  fill: #fbbf24;
}

.star-empty {
  fill: #e5e7eb;
}

.total-reviews {
  color: #6b7280;
  font-size: 14px;
}

.write-review-btn {
  display: inline-block;
  background-color: ${settings.widget_color_primary};
  color: white;
  padding: 12px 24px;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  margin: 20px 0;
  transition: background-color 0.2s;
}

.write-review-btn:hover {
  background-color: ${settings.widget_color_secondary};
}

.reviews-list {
  display: grid;
  gap: 20px;
}

.review-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 20px;
  transition: box-shadow 0.2s;
}

.review-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.reviewer-name {
  font-weight: 600;
  color: #1a1a1a;
}

.review-date {
  color: #9ca3af;
  font-size: 12px;
}

.review-stars {
  display: flex;
  gap: 2px;
  margin-bottom: 10px;
}

.review-stars .star-icon {
  width: 18px;
  height: 18px;
}

.review-title {
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 8px;
}

.review-body {
  color: #4b5563;
  line-height: 1.6;
  margin-bottom: 15px;
}

.verified-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background-color: #dcfce7;
  color: #166534;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.verified-badge svg {
  width: 14px;
  height: 14px;
}

.media-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 10px;
  margin-top: 15px;
}

.media-item {
  border-radius: 6px;
  overflow: hidden;
  aspect-ratio: 1;
  cursor: pointer;
}

.media-item img,
.media-item video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s;
}

.media-item:hover img,
.media-item:hover video {
  transform: scale(1.05);
}

.video-indicator {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.media-item {
  position: relative;
}

/* Modal for media preview */
.media-modal {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.9);
  z-index: 1000;
  justify-content: center;
  align-items: center;
}

.media-modal.active {
  display: flex;
}

.modal-content {
  max-width: 90%;
  max-height: 90%;
}

.modal-content img,
.modal-content video {
  max-width: 100%;
  max-height: 90vh;
}

.modal-close {
  position: absolute;
  top: 20px;
  right: 20px;
  color: white;
  font-size: 32px;
  cursor: pointer;
  background: none;
  border: none;
}

/* Responsive */
@media (max-width: 768px) {
  #reviews-widget-container {
    padding: 15px;
  }
  
  .reviews-title {
    font-size: 24px;
  }
  
  .average-rating {
    font-size: 36px;
  }
  
  .media-gallery {
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  }
}
`.trim();

  res.setHeader('Content-Type', 'text/css');
  res.send(css);
});

/**
 * GET /widget/script.js - Widget JavaScript
 */
router.get('/script.js', loadAppSettings, (req, res) => {
  const shopDomain = req.query.shop || '';
  const appUrl = process.env.APP_URL;
  
  const js = `
// Shopify Reviews Widget Script
(function() {
  const SHOP_DOMAIN = '${shopDomain}';
  const APP_URL = '${appUrl}';
  
  // Get product ID from page
  function getProductId() {
    // Try multiple methods to get product ID
    const metaTag = document.querySelector('meta[name="shopify-product-id"]');
    if (metaTag) return metaTag.getAttribute('content');
    
    // Try from URL
    const urlMatch = window.location.href.match(/\\/products\\/([^\\/]+)/);
    if (urlMatch) return urlMatch[1];
    
    // Try Shopify global
    if (window.ShopifyAnalytics && window.ShopifyAnalytics.meta && window.ShopifyAnalytics.meta.product) {
      return window.ShopifyAnalytics.meta.product.id;
    }
    
    return null;
  }
  
  // Render stars
  function renderStars(rating, size = 'small') {
    const starWidth = size === 'large' ? 24 : 18;
    let html = '<div class="review-stars">';
    for (let i = 1; i <= 5; i++) {
      html += \`<svg class="star-icon \${i <= rating ? '' : 'star-empty'}" viewBox="0 0 24 24" width="\${starWidth}" height="\${starWidth}">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>\`;
    }
    html += '</div>';
    return html;
  }
  
  // Format date
  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  
  // Load reviews
  async function loadReviews(productId) {
    try {
      const response = await fetch(\`\${APP_URL}/widget/api/\${productId}?shop=\${SHOP_DOMAIN}\`);
      const data = await response.json();
      
      if (!data.success) throw new Error('Failed to load reviews');
      
      return data;
    } catch (error) {
      console.error('Error loading reviews:', error);
      return null;
    }
  }
  
  // Render widget
  async function renderWidget() {
    const container = document.getElementById('reviews-widget-container');
    if (!container) return;
    
    const productId = getProductId();
    if (!productId) {
      console.log('Product ID not found');
      return;
    }
    
    const data = await loadReviews(productId);
    if (!data) return;
    
    const { reviews, settings } = data;
    
    // Calculate average rating
    const avgRating = reviews.length > 0 
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '0.0';
    
    let html = \`
      <div class="reviews-header">
        <h2 class="reviews-title">Customer Reviews</h2>
        <div class="reviews-summary">
          <span class="average-rating">\${avgRating}</span>
          <div class="stars-display">\${renderStars(Math.round(parseFloat(avgRating)), 'large')}</div>
          <span class="total-reviews">Based on \${reviews.length} review\${reviews.length !== 1 ? 's' : ''}</span>
        </div>
        <a href="#write-review" class="write-review-btn">Write a Review</a>
      </div>
      <div class="reviews-list">
    \`;
    
    if (reviews.length === 0) {
      html += '<p style="text-align: center; color: #6b7280;">No reviews yet. Be the first to write one!</p>';
    } else {
      reviews.forEach(review => {
        html += \`
          <div class="review-card">
            <div class="review-header">
              <div>
                <span class="reviewer-name">\${review.customer_name || 'Anonymous'}</span>
                \${review.verified_purchase ? \`
                  <span class="verified-badge">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                    Verified Purchase
                  </span>
                \` : ''}
              </div>
              <span class="review-date">\${formatDate(review.created_at)}</span>
            </div>
            \${renderStars(review.rating)}
            \${review.title ? \`<h3 class="review-title">\${escapeHtml(review.title)}</h3>\` : ''}
            <p class="review-body">\${escapeHtml(review.body || '')}</p>
            \${(settings.show_photos && review.photos?.length) || (settings.show_videos && review.videos?.length) ? \`
              <div class="media-gallery">
                \${review.photos?.slice(0, 4).map(photo => \`
                  <div class="media-item" onclick="openModal('\${photo}', 'image')">
                    <img src="\${APP_URL}\${photo}" alt="Review photo" loading="lazy">
                  </div>
                \`).join('')}
                \${review.videos?.slice(0, 2).map(video => \`
                  <div class="media-item" onclick="openModal('\${video}', 'video')">
                    <video src="\${APP_URL}\${video}"></video>
                    <span class="video-indicator">▶</span>
                  </div>
                \`).join('')}
              </div>
            \` : ''}
          </div>
        \`;
      });
    }
    
    html += '</div>';
    
    // Add write review form section
    html += \`
      <div id="write-review" style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
        <h3 style="text-align: center; margin-bottom: 20px;">Share Your Experience</h3>
        <form id="review-form" enctype="multipart/form-data" style="max-width: 600px; margin: 0 auto;">
          <input type="hidden" name="product_id" value="\${productId}">
          <input type="hidden" name="shop" value="\${SHOP_DOMAIN}">
          
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">Your Rating</label>
            <div id="rating-input" style="display: flex; gap: 4px; cursor: pointer;">
              \${[1,2,3,4,5].map(i => \`
                <svg class="star-icon rating-star" data-value="\${i}" style="fill: #e5e7eb; width: 32px; height: 32px;" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              \`).join('')}
            </div>
            <input type="hidden" name="rating" id="rating-value" required>
          </div>
          
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">Title (optional)</label>
            <input type="text" name="title" style="width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px;" placeholder="Summarize your experience">
          </div>
          
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">Your Review</label>
            <textarea name="body" rows="5" style="width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px;" placeholder="Tell us what you liked or didn't like..." required></textarea>
          </div>
          
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">Your Name</label>
            <input type="text" name="customer_name" style="width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px;" required>
          </div>
          
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 500;">Email</label>
            <input type="email" name="customer_email" style="width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px;" required>
          </div>
          
          \${settings.show_photos ? \`
            <div style="margin-bottom: 20px;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500;">Add Photos (optional)</label>
              <input type="file" name="photos" accept="image/*" multiple style="padding: 10px; border: 1px dashed #d1d5db; border-radius: 6px; width: 100%;">
            </div>
          \` : ''}
          
          \${settings.show_videos ? \`
            <div style="margin-bottom: 20px;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500;">Add Video (optional)</label>
              <input type="file" name="videos" accept="video/*" multiple style="padding: 10px; border: 1px dashed #d1d5db; border-radius: 6px; width: 100%;">
            </div>
          \` : ''}
          
          <button type="submit" style="background-color: \${settings.widget_color_primary}; color: white; padding: 12px 30px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; width: 100%;">
            Submit Review
          </button>
        </form>
      </div>
    \`;
    
    container.innerHTML = html;
    
    // Setup rating input
    setupRatingInput();
    
    // Setup form submission
    setupFormSubmission();
  }
  
  // Escape HTML
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
  
  // Setup rating stars interaction
  function setupRatingInput() {
    const stars = document.querySelectorAll('.rating-star');
    const ratingInput = document.getElementById('rating-value');
    
    stars.forEach(star => {
      star.addEventListener('click', () => {
        const value = parseInt(star.dataset.value);
        ratingInput.value = value;
        
        stars.forEach(s => {
          s.style.fill = parseInt(s.dataset.value) <= value ? '#fbbf24' : '#e5e7eb';
        });
      });
      
      star.addEventListener('mouseenter', () => {
        const value = parseInt(star.dataset.value);
        stars.forEach(s => {
          s.style.fill = parseInt(s.dataset.value) <= value ? '#fbbf24' : '#e5e7eb';
        });
      });
    });
    
    document.getElementById('rating-input').addEventListener('mouseleave', () => {
      const currentValue = parseInt(ratingInput.value) || 0;
      stars.forEach(s => {
        s.style.fill = parseInt(s.dataset.value) <= currentValue ? '#fbbf24' : '#e5e7eb';
      });
    });
  }
  
  // Setup form submission
  function setupFormSubmission() {
    const form = document.getElementById('review-form');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(form);
      const rating = formData.get('rating');
      
      if (!rating || parseInt(rating) === 0) {
        alert('Please select a rating');
        return;
      }
      
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';
      
      try {
        const response = await fetch(\`\${APP_URL}/api/reviews\`, {
          method: 'POST',
          body: formData,
        });
        
        const result = await response.json();
        
        if (result.success) {
          alert('Thank you for your review! It will be displayed once approved.');
          form.reset();
          document.querySelectorAll('.rating-star').forEach(s => s.style.fill = '#e5e7eb');
          document.getElementById('rating-value').value = '';
        } else {
          alert(result.error || 'Error submitting review. Please try again.');
        }
      } catch (error) {
        console.error('Submit error:', error);
        alert('Error submitting review. Please try again.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Review';
      }
    });
  }
  
  // Modal functions
  window.openModal = function(src, type) {
    let modal = document.getElementById('media-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'media-modal';
      modal.className = 'media-modal';
      modal.innerHTML = \`
        <button class="modal-close" onclick="closeModal()">&times;</button>
        <div class="modal-content"></div>
      \`;
      document.body.appendChild(modal);
    }
    
    const content = modal.querySelector('.modal-content');
    if (type === 'image') {
      content.innerHTML = \`<img src="\${src}" alt="Preview">\`;
    } else {
      content.innerHTML = \`<video src="\${src}" controls autoplay></video>\`;
    }
    
    modal.classList.add('active');
  };
  
  window.closeModal = function() {
    const modal = document.getElementById('media-modal');
    if (modal) {
      modal.classList.remove('active');
      modal.querySelector('.modal-content').innerHTML = '';
    }
  };
  
  // Close modal on outside click
  document.addEventListener('click', (e) => {
    const modal = document.getElementById('media-modal');
    if (modal && e.target === modal) {
      closeModal();
    }
  });
  
  // Initialize widget when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderWidget);
  } else {
    renderWidget();
  }
})();
`.trim();

  res.setHeader('Content-Type', 'application/javascript');
  res.send(js);
});

module.exports = router;
