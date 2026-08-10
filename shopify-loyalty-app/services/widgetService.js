require('dotenv').config();
const db = require('./init');

class WidgetService {
  static getSettings(shopId) {
    const stmt = db.prepare('SELECT * FROM widget_settings WHERE shop_id = ?');
    return stmt.get(shopId);
  }

  static updateSettings(shopId, updates) {
    const allowedFields = ['primary_color', 'secondary_color', 'position', 
                          'show_on_homepage', 'show_on_product_pages', 
                          'show_on_cart_page', 'custom_message', 'active'];
    
    const setClauses = [];
    const values = [];
    
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }
    
    if (setClauses.length === 0) return null;
    
    setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push(shopId);
    
    const stmt = db.prepare(`UPDATE widget_settings SET ${setClauses.join(', ')} WHERE shop_id = ?`);
    return stmt.run(...values);
  }

  static getWidgetConfig(shopDomain) {
    const shop = db.prepare('SELECT id FROM shops WHERE shop_domain = ?').get(shopDomain);
    if (!shop) return null;

    const settings = this.getSettings(shop.id);
    const loyaltySettings = db.prepare('SELECT currency_name FROM loyalty_settings WHERE shop_id = ?').get(shop.id);
    
    if (!settings || !settings.active) return null;

    return {
      ...settings,
      currencyName: loyaltySettings?.currency_name || 'points',
      shopId: shop.id
    };
  }

  static generateWidgetScript(shopDomain) {
    const config = this.getWidgetConfig(shopDomain);
    if (!config) return null;

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    #loyalty-widget-container {
      position: fixed;
      ${config.position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;'}
      bottom: 20px;
      z-index: 9999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    }

    #loyalty-widget-button {
      background: ${config.primary_color};
      color: white;
      border: none;
      border-radius: 50px;
      padding: 12px 24px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    #loyalty-widget-button:hover {
      background: ${config.secondary_color};
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0,0,0,0.2);
    }

    #loyalty-widget-panel {
      display: none;
      position: fixed;
      ${config.position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;'}
      bottom: 80px;
      width: 320px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      overflow: hidden;
      animation: slideUp 0.3s ease;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .loyalty-header {
      background: ${config.primary_color};
      color: white;
      padding: 20px;
      text-align: center;
    }

    .loyalty-points-display {
      font-size: 36px;
      font-weight: bold;
      margin: 10px 0;
    }

    .loyalty-points-label {
      font-size: 14px;
      opacity: 0.9;
    }

    .loyalty-body {
      padding: 20px;
    }

    .loyalty-section {
      margin-bottom: 20px;
    }

    .loyalty-section-title {
      font-size: 14px;
      font-weight: 600;
      color: #333;
      margin-bottom: 10px;
    }

    .loyalty-reward-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: background 0.2s;
    }

    .loyalty-reward-item:hover {
      background: #e9ecef;
    }

    .loyalty-reward-name {
      font-size: 13px;
      font-weight: 500;
    }

    .loyalty-reward-points {
      font-size: 12px;
      color: ${config.primary_color};
      font-weight: 600;
    }

    .loyalty-actions {
      display: flex;
      gap: 10px;
      margin-top: 15px;
    }

    .loyalty-btn {
      flex: 1;
      padding: 10px;
      border: none;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .loyalty-btn-primary {
      background: ${config.primary_color};
      color: white;
    }

    .loyalty-btn-primary:hover {
      background: ${config.secondary_color};
    }

    .loyalty-btn-secondary {
      background: #f0f0f0;
      color: #333;
    }

    .loyalty-btn-secondary:hover {
      background: #e0e0e0;
    }

    .loyalty-close {
      position: absolute;
      top: 10px;
      right: 10px;
      background: transparent;
      border: none;
      color: white;
      font-size: 20px;
      cursor: pointer;
      opacity: 0.8;
    }

    .loyalty-close:hover {
      opacity: 1;
    }

    .loyalty-tier-badge {
      display: inline-block;
      padding: 4px 12px;
      background: rgba(255,255,255,0.2);
      border-radius: 20px;
      font-size: 12px;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div id="loyalty-widget-container">
    <button id="loyalty-widget-button" onclick="toggleLoyaltyWidget()">
      <span>🎁</span>
      <span>${config.custom_message || 'Earn Rewards'}</span>
    </button>
    
    <div id="loyalty-widget-panel">
      <div class="loyalty-header">
        <button class="loyalty-close" onclick="toggleLoyaltyWidget()">&times;</button>
        <div class="loyalty-points-label">Your Balance</div>
        <div class="loyalty-points-display" id="loyalty-points">0</div>
        <div class="loyalty-points-label">${config.currencyName}</div>
        <div class="loyalty-tier-badge" id="loyalty-tier">Bronze Member</div>
      </div>
      
      <div class="loyalty-body">
        <div class="loyalty-section">
          <div class="loyalty-section-title">Available Rewards</div>
          <div id="loyalty-rewards-list">
            <!-- Rewards will be loaded here -->
          </div>
        </div>
        
        <div class="loyalty-actions">
          <button class="loyalty-btn loyalty-btn-secondary" onclick="viewFullPortal()">View Portal</button>
          <button class="loyalty-btn loyalty-btn-primary" onclick="loginToLoyalty()">Sign In</button>
        </div>
      </div>
    </div>
  </div>

  <script>
    (function() {
      let customerData = null;
      
      // Fetch customer data
      fetch('/api/widget/customer?shop=${shopDomain}')
        .then(res => res.json())
        .then(data => {
          if (data.success && data.customer) {
            customerData = data.customer;
            updateWidgetDisplay(data.customer);
          }
        })
        .catch(err => console.log('Loyalty widget loaded'));

      function updateWidgetDisplay(customer) {
        document.getElementById('loyalty-points').textContent = customer.total_points || 0;
        document.getElementById('loyalty-tier').textContent = 
          (customer.tier ? customer.tier.charAt(0).toUpperCase() + customer.tier.slice(1) : 'Bronze') + ' Member';
        
        // Load rewards
        if (customer.rewards) {
          const rewardsHtml = customer.rewards.map(reward => \`
            <div class="loyalty-reward-item" onclick="redeemReward(\${reward.id})">
              <span class="loyalty-reward-name">\${reward.name}</span>
              <span class="loyalty-reward-points">\${reward.points_required} pts</span>
            </div>
          \`).join('');
          document.getElementById('loyalty-rewards-list').innerHTML = rewardsHtml;
        }
      }

      window.toggleLoyaltyWidget = function() {
        const panel = document.getElementById('loyalty-widget-panel');
        panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
      };

      window.viewFullPortal = function() {
        window.open('/apps/loyalty/portal', '_blank');
      };

      window.loginToLoyalty = function() {
        window.location.href = '/apps/loyalty/auth';
      };

      window.redeemReward = function(rewardId) {
        if (!customerData) {
          alert('Please sign in to redeem rewards');
          return;
        }
        fetch('/api/widget/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rewardId, customerId: customerData.id })
        })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            alert('Reward redeemed! Your code: ' + data.code);
          } else {
            alert(data.error || 'Failed to redeem reward');
          }
        });
      };

      // Auto-hide on scroll
      let lastScroll = 0;
      window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        const button = document.getElementById('loyalty-widget-button');
        if (currentScroll > lastScroll && currentScroll > 100) {
          button.style.transform = 'translateY(100px)';
        } else {
          button.style.transform = 'translateY(0)';
        }
        lastScroll = currentScroll;
      });
    })();
  </script>
</body>
</html>`;
  }
}

module.exports = WidgetService;
