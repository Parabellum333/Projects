const express = require('express');
const router = express.Router();

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.session.shop || !req.session.accessToken) {
    return res.redirect('/auth?shop=' + (req.query.shop || ''));
  }
  next();
};

// GET /admin/dashboard - Main dashboard
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const SearchHistory = require('../models/SearchHistory');
    const ImportedProduct = require('../models/ImportedProduct');
    const FavoriteSupplier = require('../models/FavoriteSupplier');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.render('admin/dashboard', {
          title: 'Dashboard',
          shop: req.session.shop,
          stats: { searches: 0, imports: 0, favorites: 0 },
          recentSearches: [],
          recentImports: []
        });
      }
      
      SearchHistory.findByUser(user.id, 5, (err, searches) => {
        ImportedProduct.findByUser(user.id, (err, imports) => {
          FavoriteSupplier.findByUser(user.id, (err, favorites) => {
            res.render('admin/dashboard', {
              title: 'Dashboard',
              shop: req.session.shop,
              stats: {
                searches: searches ? searches.length : 0,
                imports: imports ? imports.length : 0,
                favorites: favorites ? favorites.length : 0
              },
              recentSearches: searches || [],
              recentImports: imports || []
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('admin/dashboard', {
      title: 'Dashboard',
      shop: req.session.shop,
      error: 'Failed to load dashboard'
    });
  }
});

// GET /admin/searches - Search history
router.get('/searches', requireAuth, async (req, res) => {
  try {
    const SearchHistory = require('../models/SearchHistory');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.render('admin/searches', {
          title: 'Search History',
          shop: req.session.shop,
          searches: []
        });
      }
      
      SearchHistory.findByUser(user.id, 50, (err, searches) => {
        res.render('admin/searches', {
          title: 'Search History',
          shop: req.session.shop,
          searches: searches || []
        });
      });
    });
  } catch (error) {
    console.error('Searches error:', error);
    res.render('admin/searches', {
      title: 'Search History',
      shop: req.session.shop,
      searches: []
    });
  }
});

// DELETE /admin/searches/:id - Delete search record
router.delete('/searches/:id', requireAuth, async (req, res) => {
  try {
    const SearchHistory = require('../models/SearchHistory');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      SearchHistory.delete(req.params.id, user.id, (err) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to delete' });
        }
        res.json({ success: true });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// GET /admin/favorites - Favorite suppliers
router.get('/favorites', requireAuth, async (req, res) => {
  try {
    const FavoriteSupplier = require('../models/FavoriteSupplier');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.render('admin/favorites', {
          title: 'Favorite Suppliers',
          shop: req.session.shop,
          favorites: []
        });
      }
      
      FavoriteSupplier.findByUser(user.id, (err, favorites) => {
        res.render('admin/favorites', {
          title: 'Favorite Suppliers',
          shop: req.session.shop,
          favorites: favorites || []
        });
      });
    });
  } catch (error) {
    console.error('Favorites error:', error);
    res.render('admin/favorites', {
      title: 'Favorite Suppliers',
      shop: req.session.shop,
      favorites: []
    });
  }
});

// POST /admin/favorites - Add favorite supplier
router.post('/favorites', requireAuth, async (req, res) => {
  try {
    const FavoriteSupplier = require('../models/FavoriteSupplier');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      FavoriteSupplier.create(user.id, req.body, (err, favorite) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to add favorite' });
        }
        res.json({ success: true, favorite });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add favorite' });
  }
});

// DELETE /admin/favorites/:id - Remove favorite
router.delete('/favorites/:id', requireAuth, async (req, res) => {
  try {
    const FavoriteSupplier = require('../models/FavoriteSupplier');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      FavoriteSupplier.delete(req.params.id, user.id, (err) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to delete' });
        }
        res.json({ success: true });
      });
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// GET /admin/imports - Imported products
router.get('/imports', requireAuth, async (req, res) => {
  try {
    const ImportedProduct = require('../models/ImportedProduct');
    const User = require('../models/User');
    
    User.findByShop(req.session.shop, (err, user) => {
      if (err || !user) {
        return res.render('admin/imports', {
          title: 'Imported Products',
          shop: req.session.shop,
          imports: []
        });
      }
      
      ImportedProduct.findByUser(user.id, (err, imports) => {
        res.render('admin/imports', {
          title: 'Imported Products',
          shop: req.session.shop,
          imports: imports || []
        });
      });
    });
  } catch (error) {
    console.error('Imports error:', error);
    res.render('admin/imports', {
      title: 'Imported Products',
      shop: req.session.shop,
      imports: []
    });
  }
});

module.exports = router;
