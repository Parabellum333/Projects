const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const Setting = require('../models/Setting');
const NotificationCache = require('../models/NotificationCache');

// Widget JavaScript endpoint - this gets injected into Shopify stores
router.get('/widget.js', (req, res) => {
  const shopDomain = req.query.shop;

  if (!shopDomain) {
    return res.status(400).send('Shop parameter is required');
  }

  const shop = Shop.findByDomain(shopDomain);
  
  if (!shop) {
    return res.status(404).send('Shop not found');
  }

  const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

  res.type('application/javascript');
  res.send(`
(function() {
  'use strict';

  // Configuration from server
  const SHOP_DOMAIN = '${shopDomain}';
  const API_URL = '${appUrl}/dashboard/api/notifications?shop=${shopDomain}';

  // Storage for notifications data
  let notificationsData = [];
  let settings = {};
  let currentIndex = 0;
  let notificationElement = null;
  let isVisible = false;

  // Fetch notifications data from server
  async function fetchNotifications() {
    try {
      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();
      
      if (data.success && data.enabled) {
        notificationsData = data.notifications || [];
        settings = data.settings || {};
        
        // Shuffle notifications for randomness
        shuffleArray(notificationsData);
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return false;
    }
  }

  // Fisher-Yates shuffle algorithm
  function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  // Format time ago
  function timeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) {
      return 'chiar acum';
    }

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return 'acum ' + minutes + ' minute';
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return 'acum ' + hours + ' ore';
    }

    const days = Math.floor(hours / 24);
    return 'acum ' + days + ' zile';
  }

  // Process notification text with placeholders
  function processText(notification) {
    let text = settings.notification_text || '{customer} a cumpărat {product}';
    
    text = text.replace('{customer}', notification.customer_name || 'Cineva');
    text = text.replace('{product}', notification.product_name || 'un produs');
    text = text.replace('{time}', timeAgo(notification.created_at));
    text = text.replace('{quantity}', notification.quantity || 1);
    
    return text;
  }

  // Create notification element
  function createNotificationElement(notification) {
    if (!notification) return null;

    const div = document.createElement('div');
    div.className = 'sales-notification';
    div.style.cssText = \`
      position: fixed;
      z-index: 999999;
      padding: 15px 20px;
      background-color: \${settings.bg_color || '#2c3e50'};
      color: \${settings.text_color || '#ffffff'};
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      font-size: 14px;
      line-height: 1.5;
      max-width: 350px;
      display: flex;
      align-items: center;
      gap: 12px;
      opacity: 0;
      transform: translateY(20px);
      transition: all 0.3s ease;
      cursor: pointer;
    \`;

    // Position the notification
    const position = settings.position || 'bottom-left';
    switch(position) {
      case 'bottom-left':
        div.style.bottom = '20px';
        div.style.left = '20px';
        break;
      case 'bottom-right':
        div.style.bottom = '20px';
        div.style.right = '20px';
        break;
      case 'top-left':
        div.style.top = '20px';
        div.style.left = '20px';
        break;
      case 'top-right':
        div.style.top = '20px';
        div.style.right = '20px';
        break;
    }

    // Add emoji
    const emojiSpan = document.createElement('span');
    emojiSpan.textContent = settings.emoji || '🛒';
    emojiSpan.style.fontSize = '24px';
    div.appendChild(emojiSpan);

    // Add image if enabled and available
    if (settings.show_image && notification.product_image) {
      const img = document.createElement('img');
      img.src = notification.product_image;
      img.alt = notification.product_name;
      img.style.cssText = \`
        width: 50px;
        height: 50px;
        object-fit: cover;
        border-radius: 6px;
      \`;
      div.appendChild(img);
    }

    // Add text content
    const textSpan = document.createElement('span');
    textSpan.innerHTML = processText(notification);
    textSpan.style.flex = '1';
    div.appendChild(textSpan);

    return div;
  }

  // Show notification
  function showNotification() {
    if (notificationsData.length === 0 || !settings.enabled) {
      return;
    }

    // Remove existing notification
    if (notificationElement && notificationElement.parentNode) {
      notificationElement.parentNode.removeChild(notificationElement);
    }

    // Get next notification (circular)
    const notification = notificationsData[currentIndex % notificationsData.length];
    currentIndex++;

    // Create and add new notification
    notificationElement = createNotificationElement(notification);
    
    if (notificationElement) {
      document.body.appendChild(notificationElement);

      // Animate in
      setTimeout(() => {
        notificationElement.style.opacity = '1';
        notificationElement.style.transform = 'translateY(0)';
      }, 10);

      isVisible = true;

      // Hide after display time
      setTimeout(() => {
        hideNotification();
      }, settings.display_time || 5000);
    }
  }

  // Hide notification
  function hideNotification() {
    if (notificationElement && notificationElement.parentNode) {
      notificationElement.style.opacity = '0';
      notificationElement.style.transform = 'translateY(20px)';
      
      setTimeout(() => {
        if (notificationElement && notificationElement.parentNode) {
          notificationElement.parentNode.removeChild(notificationElement);
        }
        isVisible = false;
      }, 300);
    }
  }

  // Start notification cycle
  function startNotificationCycle() {
    // Initial delay before first notification
    setTimeout(() => {
      showNotification();
      
      // Continue showing notifications
      setInterval(() => {
        if (!isVisible) {
          showNotification();
        }
      }, (settings.display_time || 5000) + 3000); // Add gap between notifications
    }, 3000);
  }

  // Initialize widget
  async function init() {
    const enabled = await fetchNotifications();
    
    if (enabled && notificationsData.length > 0) {
      startNotificationCycle();
      console.log('Sales notifications widget initialized');
    }
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
  `);
});

module.exports = router;
