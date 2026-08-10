const express = require('express');
const router = express.Router();
const SubscriptionProductModel = require('../models/SubscriptionProduct');
const ShopModel = require('../models/Shop');

// Product widget endpoint - to be embedded in Shopify store
router.get('/widget.js', async (req, res) => {
  const { shop, productId } = req.query;
  
  if (!shop || !productId) {
    return res.status(400).send('Shop and product ID are required');
  }
  
  try {
    // Find the shop
    const shopRecord = await ShopModel.findByDomain(shop);
    if (!shopRecord) {
      return res.status(404).send('Shop not found');
    }
    
    // Check if product has subscription enabled
    const subProduct = await SubscriptionProductModel.findByProductId(productId);
    
    // Generate widget JavaScript
    const widget = `
(function() {
  const config = {
    shop: '${shop}',
    productId: '${productId}',
    subscriptionEnabled: ${subProduct ? 'true' : 'false'},
    discountPercent: ${subProduct ? subProduct.discount_percent : 10},
    frequencies: '${subProduct ? subProduct.frequencies : 'weekly,bimonthly,monthly'}'.split(','),
    portalUrl: '${process.env.SHOPIFY_APP_URL || 'http://localhost:3000'}/portal'
  };
  
  // Create subscription selector
  function createSubscriptionSelector() {
    const productForm = document.querySelector('form[action*="/cart/add"]');
    if (!productForm || !config.subscriptionEnabled) return;
    
    const selectorHtml = \`
      <div class="subscription-selector" style="margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
        <h3 style="margin-bottom: 10px;">Choose your option:</h3>
        
        <label style="display: block; margin-bottom: 10px; cursor: pointer;">
          <input type="radio" name="purchase_type" value="one_time" checked onchange="toggleSubscriptionOptions()">
          One-time purchase
        </label>
        
        <label style="display: block; margin-bottom: 15px; cursor: pointer;">
          <input type="radio" name="purchase_type" value="subscription" onchange="toggleSubscriptionOptions()">
          Subscribe & save \${config.discountPercent}%
        </label>
        
        <div id="subscription-options" style="display: none;">
          <p style="margin-bottom: 10px;">Delivery frequency:</p>
          \${config.frequencies.map(freq => {
            const label = freq === 'weekly' ? 'Every week' : freq === 'bimonthly' ? 'Every 2 weeks' : 'Every month';
            return \`
              <label style="display: block; margin-bottom: 5px; cursor: pointer;">
                <input type="radio" name="frequency" value="\${freq}" \${freq === 'monthly' ? 'checked' : ''}>
                \${label}
              </label>
            \`;
          }).join('')}
          <p style="color: green; font-weight: bold; margin-top: 10px;">
            You save \${config.discountPercent}% with subscription!
          </p>
        </div>
        
        <input type="hidden" name="subscription_customer_id" id="subscription-customer-id" value="">
      </div>
    \`;
    
    productForm.insertAdjacentHTML('beforebegin', selectorHtml);
  }
  
  // Toggle subscription options visibility
  window.toggleSubscriptionOptions = function() {
    const isSubscription = document.querySelector('input[name="purchase_type"][value="subscription"]').checked;
    const optionsDiv = document.getElementById('subscription-options');
    optionsDiv.style.display = isSubscription ? 'block' : 'none';
  };
  
  // Handle form submission
  function handleFormSubmit(e) {
    const isSubscription = document.querySelector('input[name="purchase_type"][value="subscription"]')?.checked;
    if (isSubscription) {
      const frequency = document.querySelector('input[name="frequency"]:checked')?.value;
      const customerId = document.getElementById('subscription-customer-id')?.value;
      
      // Store subscription info in sessionStorage
      sessionStorage.setItem('pending_subscription', JSON.stringify({
        productId: config.productId,
        frequency: frequency,
        customerId: customerId,
        shop: config.shop
      }));
    }
  }
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createSubscriptionSelector);
  } else {
    createSubscriptionSelector();
  }
  
  // Add event listener to form
  document.addEventListener('DOMContentLoaded', function() {
    const productForm = document.querySelector('form[action*="/cart/add"]');
    if (productForm) {
      productForm.addEventListener('submit', handleFormSubmit);
    }
  });
})();
    `;
    
    res.setHeader('Content-Type', 'application/javascript');
    res.send(widget);
  } catch (error) {
    console.error('Widget error:', error);
    res.status(500).send('Error generating widget');
  }
});

module.exports = router;
