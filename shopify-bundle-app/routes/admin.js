const express = require('express');
const router = express.Router();
const Shop = require('../models/Shop');
const Bundle = require('../models/Bundle');
const { getOfflineSession, getProducts } = require('../services/shopifyService');

// Middleware to ensure shop is authenticated
function requireAuth(req, res, next) {
  if (!req.session.shop || !req.session.userId) {
    return res.redirect(`/auth?shop=${encodeURIComponent(req.query.shop || '')}`);
  }
  next();
}

router.use(requireAuth);

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const shopDomain = req.session.shop;
    
    const bundles = Bundle.findAllByShopId(shopId);
    
    // Get bundle counts by type
    const bogoCount = bundles.filter(b => b.type === 'bogo').length;
    const buildBoxCount = bundles.filter(b => b.type === 'build-a-box').length;
    const soldTogetherCount = bundles.filter(b => b.type === 'sold-together').length;
    
    res.render('admin/dashboard', {
      shop: shopDomain,
      bundles,
      stats: {
        total: bundles.length,
        bogo: bogoCount,
        buildBox: buildBoxCount,
        soldTogether: soldTogetherCount,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// Bundles list
router.get('/bundles', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const { type } = req.query;
    
    const options = {};
    if (type) {
      options.type = type;
    }
    
    const bundles = Bundle.findAllByShopId(shopId, options);
    
    // Load items for each bundle
    const bundlesWithItems = bundles.map(bundle => {
      const items = Bundle.getItemsByBundleId(bundle.id);
      return { ...bundle, items };
    });
    
    res.render('admin/bundles/index', {
      bundles: bundlesWithItems,
      currentType: type || '',
    });
  } catch (error) {
    console.error('Bundles list error:', error);
    res.status(500).send('Error loading bundles');
  }
});

// New bundle form
router.get('/bundles/new', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const session = await getOfflineSession(req.session.shop);
    const products = await getProducts(session);
    
    res.render('admin/bundles/form', {
      bundle: null,
      products,
      mode: 'new',
    });
  } catch (error) {
    console.error('New bundle error:', error);
    res.status(500).send('Error loading form');
  }
});

// Create bundle
router.post('/bundles', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const { name, type, title, description, discountType, discountValue, minQuantity, maxQuantity, productIds } = req.body;
    
    const bundleData = {
      shopId,
      name,
      type,
      title,
      description,
      discountType,
      discountValue: parseFloat(discountValue) || 0,
      minQuantity: parseInt(minQuantity) || 2,
      maxQuantity: maxQuantity ? parseInt(maxQuantity) : null,
      isActive: true,
    };
    
    const bundle = Bundle.create(bundleData);
    
    // Add items if provided
    if (productIds && Array.isArray(productIds)) {
      productIds.forEach((productId, index) => {
        Bundle.addItem(bundle.id, {
          productId: parseInt(productId),
          quantity: 1,
          isRequired: true,
          position: index,
        });
      });
    }
    
    res.redirect('/admin/bundles');
  } catch (error) {
    console.error('Create bundle error:', error);
    res.status(500).send('Error creating bundle');
  }
});

// Edit bundle form
router.get('/bundles/:id/edit', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const bundleId = parseInt(req.params.id);
    
    const bundle = Bundle.findByIdWithItems(bundleId);
    
    if (!bundle || bundle.shop_id !== shopId) {
      return res.status(404).send('Bundle not found');
    }
    
    const session = await getOfflineSession(req.session.shop);
    const products = await getProducts(session);
    
    res.render('admin/bundles/form', {
      bundle,
      products,
      mode: 'edit',
    });
  } catch (error) {
    console.error('Edit bundle error:', error);
    res.status(500).send('Error loading form');
  }
});

// Update bundle
router.put('/bundles/:id', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const bundleId = parseInt(req.params.id);
    const { name, type, title, description, discountType, discountValue, minQuantity, maxQuantity, isActive } = req.body;
    
    const bundle = Bundle.findById(bundleId);
    
    if (!bundle || bundle.shop_id !== shopId) {
      return res.status(404).send('Bundle not found');
    }
    
    const updateData = {
      name,
      type,
      title,
      description,
      discountType,
      discountValue: parseFloat(discountValue) || 0,
      minQuantity: parseInt(minQuantity) || 2,
      maxQuantity: maxQuantity ? parseInt(maxQuantity) : null,
      isActive: isActive === 'on' || isActive === true || isActive === 'true',
    };
    
    Bundle.update(bundleId, updateData);
    
    res.redirect('/admin/bundles');
  } catch (error) {
    console.error('Update bundle error:', error);
    res.status(500).send('Error updating bundle');
  }
});

// Delete bundle
router.delete('/bundles/:id', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const bundleId = parseInt(req.params.id);
    
    const bundle = Bundle.findById(bundleId);
    
    if (!bundle || bundle.shop_id !== shopId) {
      return res.status(404).send('Bundle not found');
    }
    
    Bundle.delete(bundleId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete bundle error:', error);
    res.status(500).json({ error: 'Error deleting bundle' });
  }
});

// Add item to bundle
router.post('/bundles/:id/items', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const bundleId = parseInt(req.params.id);
    const { productId, variantId, quantity, isRequired } = req.body;
    
    const bundle = Bundle.findById(bundleId);
    
    if (!bundle || bundle.shop_id !== shopId) {
      return res.status(404).send('Bundle not found');
    }
    
    const itemCount = Bundle.getItemsByBundleId(bundleId).length;
    
    const itemId = Bundle.addItem(bundleId, {
      productId: parseInt(productId),
      variantId: variantId ? parseInt(variantId) : null,
      quantity: parseInt(quantity) || 1,
      isRequired: isRequired === 'on' || isRequired === true,
      position: itemCount,
    });
    
    res.json({ success: true, itemId });
  } catch (error) {
    console.error('Add item error:', error);
    res.status(500).json({ error: 'Error adding item' });
  }
});

// Delete item from bundle
router.delete('/bundles/:bundleId/items/:itemId', async (req, res) => {
  try {
    const shopId = req.session.userId;
    const bundleId = parseInt(req.params.bundleId);
    const itemId = parseInt(req.params.itemId);
    
    const bundle = Bundle.findById(bundleId);
    
    if (!bundle || bundle.shop_id !== shopId) {
      return res.status(404).send('Bundle not found');
    }
    
    Bundle.deleteItem(itemId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ error: 'Error deleting item' });
  }
});

module.exports = router;
