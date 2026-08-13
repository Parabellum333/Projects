const db = require('../config/database');

class ProductService {
  // Track a new product
  trackProduct(productData) {
    const { name, url, price, currency = 'RON', targetPrice } = productData;
    
    try {
      // Insert or update product
      const stmt = db.prepare(`
        INSERT INTO products (name, url, price, currency, target_price)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(url) DO UPDATE SET
          price = excluded.price,
          target_price = excluded.target_price,
          updated_at = CURRENT_TIMESTAMP
      `);
      
      const result = stmt.run(name, url, price, currency, targetPrice);
      
      // Save to price history
      this.savePriceHistory({
        product_url: url,
        product_name: name,
        price: price,
        currency: currency
      });
      
      return { success: true, id: result.lastInsertRowid };
    } catch (error) {
      console.error('Error tracking product:', error);
      throw error;
    }
  }

  // Get all tracked products
  getTrackedProducts() {
    try {
      const stmt = db.prepare('SELECT * FROM products ORDER BY created_at DESC');
      return stmt.all();
    } catch (error) {
      console.error('Error getting tracked products:', error);
      throw error;
    }
  }

  // Get single product by URL
  getProductByUrl(url) {
    try {
      const stmt = db.prepare('SELECT * FROM products WHERE url = ?');
      return stmt.get(url);
    } catch (error) {
      console.error('Error getting product:', error);
      throw error;
    }
  }

  // Update product price
  updateProductPrice(url, newPrice) {
    try {
      const product = this.getProductByUrl(url);
      if (!product) {
        return null;
      }

      const stmt = db.prepare(`
        UPDATE products 
        SET price = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE url = ?
      `);
      
      stmt.run(newPrice, url);
      
      // Save to price history
      this.savePriceHistory({
        product_url: url,
        product_name: product.name,
        price: newPrice,
        old_price: product.price,
        currency: product.currency
      });
      
      return { success: true };
    } catch (error) {
      console.error('Error updating product price:', error);
      throw error;
    }
  }

  // Save price history
  savePriceHistory(historyData) {
    try {
      const { product_url, product_name, price, old_price, currency = 'RON' } = historyData;
      
      const stmt = db.prepare(`
        INSERT INTO price_history (product_url, product_name, price, old_price, currency)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      return stmt.run(product_url, product_name, price, old_price || price, currency);
    } catch (error) {
      console.error('Error saving price history:', error);
      throw error;
    }
  }

  // Get price history for a product
  getPriceHistory(url, limit = 50) {
    try {
      const stmt = db.prepare(`
        SELECT * FROM price_history 
        WHERE product_url = ? 
        ORDER BY timestamp DESC 
        LIMIT ?
      `);
      return stmt.all(url, limit);
    } catch (error) {
      console.error('Error getting price history:', error);
      throw error;
    }
  }

  // Get all price history
  getAllPriceHistory(limit = 100) {
    try {
      const stmt = db.prepare(`
        SELECT * FROM price_history 
        ORDER BY timestamp DESC 
        LIMIT ?
      `);
      return stmt.all(limit);
    } catch (error) {
      console.error('Error getting all price history:', error);
      throw error;
    }
  }

  // Delete product
  deleteProduct(url) {
    try {
      const stmt = db.prepare('DELETE FROM products WHERE url = ?');
      const result = stmt.run(url);
      return { success: result.changes > 0 };
    } catch (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  }

  // Check for price drops and generate alerts
  checkPriceDrops() {
    try {
      const stmt = db.prepare(`
        SELECT p.*, ph.old_price, ph.timestamp as price_change_time
        FROM products p
        JOIN price_history ph ON p.url = ph.product_url
        WHERE p.target_price IS NOT NULL 
          AND p.price <= p.target_price
          AND ph.timestamp >= datetime('now', '-1 hour')
        ORDER BY ph.timestamp DESC
      `);
      
      const alerts = stmt.all().map(row => ({
        productId: row.id,
        productName: row.name,
        productUrl: row.url,
        oldPrice: row.old_price,
        newPrice: row.price,
        targetPrice: row.target_price,
        currency: row.currency,
        priceChangeTime: row.price_change_time
      }));
      
      return { alerts };
    } catch (error) {
      console.error('Error checking price drops:', error);
      throw error;
    }
  }

  // Extract product info from URL (basic implementation)
  extractProductInfo(url) {
    // This is a basic implementation
    // In production, you would use web scraping or API integration
    return {
      url: url,
      name: 'Produs detectat',
      price: 0,
      currency: 'RON'
    };
  }
}

module.exports = new ProductService();
