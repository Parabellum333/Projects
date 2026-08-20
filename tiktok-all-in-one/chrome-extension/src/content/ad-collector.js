// Content script for collecting TikTok ads

(function() {
  'use strict';
  
  let collectedAds = new Set();
  const OBSERVER_CONFIG = { childList: true, subtree: true };
  
  // Initialize observer
  const observer = new MutationObserver(detectAds);
  observer.observe(document.body, OBSERVER_CONFIG);
  
  // Initial scan
  setTimeout(detectAds, 2000);
  
  function detectAds() {
    // Look for sponsored content indicators
    const adElements = document.querySelectorAll('[data-e2e="ad-banner"], .tiktok-ad-label, [class*="sponsored"]');
    
    adElements.forEach(adElement => {
      const adContainer = adElement.closest('[data-e2e="video-container"], .video-item, [class*="video-card"]');
      
      if (adContainer && !collectedAds.has(adContainer)) {
        collectedAds.add(adContainer);
        extractAdData(adContainer);
      }
    });
  }
  
  function extractAdData(container) {
    try {
      const adData = {
        ad_id: generateAdId(),
        advertiser_name: extractAdvertiserName(container),
        advertiser_id: extractAdvertiserId(container),
        video_url: extractVideoUrl(container),
        thumbnail_url: extractThumbnailUrl(container),
        description: extractDescription(container),
        call_to_action: extractCTA(container),
        landing_page_url: extractLandingPageUrl(container),
        impressions: 0,
        likes_count: extractCount(container, 'like'),
        comments_count: extractCount(container, 'comment'),
        shares_count: extractCount(container, 'share'),
        category: detectCategory(container)
      };
      
      // Send to background script
      chrome.runtime.sendMessage({
        type: 'AD_COLLECTED',
        data: adData
      });
      
      console.log('Ad collected:', adData.advertiser_name);
    } catch (error) {
      console.error('Error extracting ad data:', error);
    }
  }
  
  function extractAdvertiserName(container) {
    const nameEl = container.querySelector('[data-e2e="video-desc"] a, [class*="username"]');
    return nameEl ? nameEl.textContent.trim() : 'Unknown';
  }
  
  function extractAdvertiserId(container) {
    const link = container.querySelector('a[href*="/@"]');
    if (link) {
      const match = link.href.match(/@([\w.]+)/);
      return match ? match[1] : '';
    }
    return '';
  }
  
  function extractVideoUrl(container) {
    const link = container.querySelector('a[href*="/video/"]');
    return link ? link.href : window.location.href;
  }
  
  function extractThumbnailUrl(container) {
    const img = container.querySelector('img, video');
    return img ? (img.src || img.poster) : '';
  }
  
  function extractDescription(container) {
    const descEl = container.querySelector('[data-e2e="video-desc"]');
    return descEl ? descEl.textContent.trim() : '';
  }
  
  function extractCTA(container) {
    const ctaEl = container.querySelector('[data-e2e="cta-button"], [class*="cta"]');
    return ctaEl ? ctaEl.textContent.trim() : '';
  }
  
  function extractLandingPageUrl(container) {
    const link = container.querySelector('a[href]:not([href*="tiktok.com"])');
    return link ? link.href : '';
  }
  
  function extractCount(container, type) {
    const countEl = container.querySelector(`[data-e2e="${type}-count"], [class*="${type}-count"]`);
    if (countEl) {
      const text = countEl.textContent.replace(/[^0-9]/g, '');
      return parseInt(text) || 0;
    }
    return 0;
  }
  
  function detectCategory(container) {
    const desc = extractDescription(container).toLowerCase();
    const categories = {
      'fashion': ['haine', 'moda', 'stil', 'outfit'],
      'beauty': ['machiaj', 'skincare', 'frumusete', 'cosmetice'],
      'tech': ['tehnologie', 'gadget', 'telefon', 'laptop'],
      'food': ['mancare', 'reteta', 'gatit', 'restaurant'],
      'fitness': ['fitness', 'salon', 'antrenament', 'sport']
    };
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(kw => desc.includes(kw))) {
        return category;
      }
    }
    
    return 'general';
  }
  
  function generateAdId() {
    return 'ad_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
})();
