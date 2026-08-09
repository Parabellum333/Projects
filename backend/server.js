const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const cron = require('node-cron');
require('dotenv').config();

const initDatabase = require('./init-db');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const db = initDatabase();

// Middleware
app.use(cors({
  origin: ['chrome-extension://*'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json());

// Price extraction functions for different websites
const priceExtractors = {
  'emag.ro': async (html) => {
    const $ = cheerio.load(html);
    const priceEl = $('.product-new-price, .price-current, [data-product-price], .price-value').first();
    const text = priceEl.text();
    const match = text.replace(/[^0-9,.]/g, '').replace(',', '.').match(/\d+\.?\d*/);
    return match ? parseFloat(match[0]) : null;
  },
  
  'amazon.com': async (html) => {
    const $ = cheerio.load(html);
    const priceEl = $('#priceblock_ourprice, #priceblock_dealprice, .a-price-whole').first();
    const text = priceEl.text();
    const match = text.replace(/[^0-9.]/g, '').match(/\d+\.?\d*/);
    return match ? parseFloat(match[0]) : null;
  },
  
  'amazon.de': async (html) => {
    const $ = cheerio.load(html);
    const priceEl = $('#priceblock_ourprice, #priceblock_dealprice, .a-price-whole').first();
    const text = priceEl.text().replace('.', '').replace(',', '.');
    const match = text.match(/\d+\.?\d*/);
    return match ? parseFloat(match[0]) : null;
  },
  
  'amazon.co.uk': async (html) => {
    const $ = cheerio.load(html);
    const priceEl = $('#priceblock_ourprice, #priceblock_dealprice, .a-price-whole').first();
    const text = priceEl.text().replace(/[^0-9.]/g, '');
    const match = text.match(/\d+\.?\d*/);
    return match ? parseFloat(match[0]) : null;
  },
  
  'olx.ro': async (html) => {
    const $ = cheerio.load(html);
    const priceEl = $('._38129768, [data-testid="ad-price"], .css-1h3z8le').first();
    const text = priceEl.text();
    const match = text.replace(/[^0-9,.]/g, '').replace(',', '.').match(/\d+\.?\d*/);
    return match ? parseFloat(match[0]) : null;
  },
  
  // Generic fallback
  'default': async (html, url) => {
    const $ = cheerio.load(html);
    
    // Try common price patterns
    const bodyText = $('body').text();
    const patterns = [
      /\$([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g,
      /€([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2})?)/g,
      /([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2}))\s*(?:RON|lei)/gi
    ];
    
    for (const pattern of patterns) {
      const matches = bodyText.match(pattern);
      if (matches && matches.length > 0) {
        const number = matches[0].match(/[0-9.,]+/);
        if (number) {
          return parseFloat(number[0].replace(',', '.'));
        }
      }
    }
    
    return null;
  }
};

// Helper function to extract domain from URL
function getDomain(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return null;
  }
}

// API Routes

// Get all products for a user
app.get('/api/products', (req, res) => {
  try {
    const extensionId = req.query.extension_id;
    
    let query;
    let params = [];
    
    if (extensionId) {
      const user = db.prepare('SELECT id FROM users WHERE extension_id = ?').get(extensionId);
      if (user) {
        query = 'SELECT * FROM products WHERE user_id = ? ORDER BY updated_at DESC';
        params = [user.id];
      } else {
        query = 'SELECT * FROM products WHERE user_id IS NULL ORDER BY updated_at DESC';
        params = [];
      }
    } else {
      query = 'SELECT * FROM products ORDER BY updated_at DESC';
    }
    
    const products = db.prepare(query).all(...params);
    res.json({ success: true, products });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Save or update a product
app.post('/api/products', (req, res) => {
  try {
    const { url, title, domain, currency, image_url, price } = req.body;
    const extensionId = req.body.extension_id;
    
    if (!url || !title) {
      return res.status(400).json({ success: false, error: 'URL and title are required' });
    }
    
    // Get or create user
    let userId = null;
    if (extensionId) {
      let user = db.prepare('SELECT id FROM users WHERE extension_id = ?').get(extensionId);
      if (!user) {
        db.prepare('INSERT INTO users (extension_id) VALUES (?)').run(extensionId);
        user = db.prepare('SELECT id FROM users WHERE extension_id = ?').get(extensionId);
      }
      userId = user.id;
    }
    
    // Check if product exists
    const existing = db.prepare('SELECT * FROM products WHERE url = ?').get(url);
    
    if (existing) {
      // Update existing product
      const updateStmt = db.prepare(`
        UPDATE products 
        SET current_price = ?, 
            updated_at = CURRENT_TIMESTAMP
        WHERE url = ?
      `);
      
      if (price !== null && price !== undefined) {
        updateStmt.run(price, url);
        
        // Add to price history
        db.prepare(`
          INSERT INTO price_history (product_id, price) 
          VALUES (?, ?)
        `).run(existing.id, price);
        
        // Update lowest/highest prices
        db.prepare(`
          UPDATE products 
          SET lowest_price = MIN(lowest_price, ?),
              highest_price = MAX(highest_price, ?)
          WHERE url = ?
        `).run(price, price, url);
      }
      
      res.json({ success: true, message: 'Product updated', id: existing.id });
    } else {
      // Insert new product
      const result = db.prepare(`
        INSERT INTO products (user_id, url, title, domain, currency, image_url, current_price, lowest_price, highest_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, url, title, domain || getDomain(url), currency || 'RON', image_url, price, price, price);
      
      // Add initial price history
      if (price !== null && price !== undefined) {
        db.prepare(`
          INSERT INTO price_history (product_id, price) 
          VALUES (?, ?)
        `).run(result.lastInsertRowid, price);
      }
      
      res.json({ success: true, message: 'Product saved', id: result.lastInsertRowid });
    }
  } catch (error) {
    console.error('Error saving product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete a product
app.delete('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get price history for a product
app.get('/api/products/:id/history', (req, res) => {
  try {
    const { id } = req.params;
    const history = db.prepare(`
      SELECT price, recorded_at FROM price_history 
      WHERE product_id = ? 
      ORDER BY recorded_at ASC
    `).all(id);
    
    res.json({ success: true, history });
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check price for a specific URL
app.post('/api/check-price', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ success: false, error: 'URL is required' });
    }
    
    const domain = getDomain(url);
    const extractor = priceExtractors[domain] || priceExtractors.default;
    
    // Fetch the page
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000
    });
    
    const price = await extractor(response.data, url);
    
    res.json({ 
      success: true, 
      price, 
      currency: priceExtractors[domain] ? '_detected' : 'unknown' 
    });
  } catch (error) {
    console.error('Error checking price:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Sync endpoint for extension
app.post('/api/sync', (req, res) => {
  try {
    const { products, extension_id } = req.body;
    
    if (!products || !Array.isArray(products)) {
      return res.status(400).json({ success: false, error: 'Products array is required' });
    }
    
    let userId = null;
    if (extension_id) {
      let user = db.prepare('SELECT id FROM users WHERE extension_id = ?').get(extension_id);
      if (!user) {
        db.prepare('INSERT INTO users (extension_id) VALUES (?)').run(extension_id);
        user = db.prepare('SELECT id FROM users WHERE extension_id = ?').get(extension_id);
      }
      userId = user.id;
    }
    
    const insert = db.prepare(`
      INSERT OR REPLACE INTO products (user_id, url, title, domain, currency, image_url, current_price, lowest_price, highest_price, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    const historyInsert = db.prepare(`
      INSERT INTO price_history (product_id, price) VALUES (?, ?)
    `);
    
    const getProduct = db.prepare('SELECT id FROM products WHERE url = ?');
    
    let synced = 0;
    
    for (const product of products) {
      const existing = getProduct.get(product.url);
      
      insert.run(
        userId,
        product.url,
        product.title,
        product.domain,
        product.currency,
        product.imageUrl,
        product.currentPrice || product.price,
        product.lowestPrice || product.price,
        product.highestPrice || product.price
      );
      
      if (!existing && product.currentPrice) {
        const newProduct = getProduct.get(product.url);
        if (newProduct) {
          historyInsert.run(newProduct.id, product.currentPrice);
        }
      }
      
      synced++;
    }
    
    res.json({ success: true, synced });
  } catch (error) {
    console.error('Error syncing:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Scheduled price checks
const checkInterval = parseInt(process.env.PRICE_CHECK_INTERVAL) || 60;
cron.schedule(`*/${checkInterval} * * * *`, async () => {
  console.log('Running scheduled price check...');
  
  try {
    const products = db.prepare('SELECT * FROM products WHERE current_price IS NOT NULL').all();
    
    for (const product of products) {
      try {
        const domain = getDomain(product.url);
        const extractor = priceExtractors[domain] || priceExtractors.default;
        
        const response = await axios.get(product.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          },
          timeout: 10000
        });
        
        const newPrice = await extractor(response.data, product.url);
        
        if (newPrice !== null && newPrice !== product.current_price) {
          // Update price
          db.prepare(`
            UPDATE products 
            SET current_price = ?, 
                lowest_price = MIN(lowest_price, ?),
                highest_price = MAX(highest_price, ?),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(newPrice, newPrice, newPrice, product.id);
          
          // Add to history
          db.prepare(`
            INSERT INTO price_history (product_id, price) VALUES (?, ?)
          `).run(product.id, newPrice);
          
          console.log(`Price updated for ${product.title}: ${product.current_price} -> ${newPrice}`);
          
          // TODO: Send notification if price dropped
        }
      } catch (error) {
        console.error(`Error checking price for ${product.url}:`, error.message);
      }
    }
    
    console.log('Scheduled price check completed');
  } catch (error) {
    console.error('Error in scheduled price check:', error);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Price Tracker Backend running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
