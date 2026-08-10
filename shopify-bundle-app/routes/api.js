const express = require('express');
const router = express.Router();
const Bundle = require('../models/Bundle');
const Shop = require('../models/Shop');

// API endpoint to get bundles for a specific product
router.get('/bundles/:productId', async (req, res) => {
  try {
    const shopDomain = req.query.shop;
    const productId = parseInt(req.params.productId);
    
    if (!shopDomain) {
      return res.status(400).json({ error: 'Shop domain required' });
    }
    
    const shop = Shop.findByDomain(shopDomain);
    
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    const bundles = Bundle.findActiveBundlesForProduct(shop.id, productId);
    
    // Get items for each bundle
    const bundlesWithItems = await Promise.all(
      bundles.map(async (bundle) => {
        const items = Bundle.getItemsByBundleId(bundle.id);
        
        // Fetch product details from Shopify API would go here
        // For now, we return basic info
        return {
          ...bundle,
          items,
        };
      })
    );
    
    res.json({ bundles: bundlesWithItems });
  } catch (error) {
    console.error('API bundles error:', error);
    res.status(500).json({ error: 'Error fetching bundles' });
  }
});

// API endpoint to calculate bundle discount
router.post('/cart/calculate', async (req, res) => {
  try {
    const shopDomain = req.query.shop;
    const { items } = req.body; // Array of { productId, variantId, quantity }
    
    if (!shopDomain || !items) {
      return res.status(400).json({ error: 'Invalid request' });
    }
    
    const shop = Shop.findByDomain(shopDomain);
    
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    
    // Find all active bundles for this shop
    const allBundles = Bundle.findAllByShopId(shop.id, { isActive: true });
    
    let totalDiscount = 0;
    let appliedBundles = [];
    
    // Simple bundle matching logic
    for (const bundle of allBundles) {
      const bundleItems = Bundle.getItemsByBundleId(bundle.id);
      
      // Check if cart contains all required bundle items
      const hasAllItems = bundleItems.every(bi => {
        return items.some(cartItem => 
          parseInt(cartItem.productId) === bi.product_id
        );
      });
      
      if (hasAllItems) {
        // Calculate discount based on bundle type
        if (bundle.type === 'bogo') {
          // Buy X get Y free logic
          const minQty = bundle.min_quantity || 2;
          const totalQty = items.reduce((sum, item) => sum + (parseInt(item.quantity) || 1), 0);
          
          if (totalQty >= minQty) {
            const freeItems = Math.floor(totalQty / minQty);
            // Assume average item price for demo
            totalDiscount += freeItems * 1000; // 1000 = $10.00 in cents
            appliedBundles.push({ bundleId: bundle.id, discount: freeItems * 1000 });
          }
        } else if (bundle.type === 'sold-together' && bundle.discount_type === 'percentage') {
          totalDiscount += bundle.discount_value || 10; // 10% default
          appliedBundles.push({ bundleId: bundle.id, discountType: 'percentage', value: bundle.discount_value });
        } else if (bundle.discount_type === 'fixed_amount') {
          totalDiscount += (bundle.discount_value || 0) * 100; // Convert to cents
          appliedBundles.push({ bundleId: bundle.id, discountType: 'fixed', value: bundle.discount_value });
        }
      }
    }
    
    res.json({
      totalDiscount,
      appliedBundles,
      currency: 'USD',
    });
  } catch (error) {
    console.error('Cart calculate error:', error);
    res.status(500).json({ error: 'Error calculating discount' });
  }
});

module.exports = router;
