const db = require('../models/database');

class ProductService {
  // Index a single product
  indexProduct(productData) {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO products 
      (shopify_id, title, description, vendor, product_type, tags, price_min, price_max, available, priority, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const variants = productData.variants || [];
    const prices = variants.map(v => parseFloat(v.price) || 0);
    const priceMin = prices.length > 0 ? Math.min(...prices) : 0;
    const priceMax = prices.length > 0 ? Math.max(...prices) : 0;
    const available = variants.some(v => v.available === true);

    stmt.run(
      String(productData.id),
      productData.title || '',
      productData.body_html ? productData.body_html.replace(/<[^>]*>/g, ' ') : '',
      productData.vendor || '',
      productData.product_type || '',
      productData.tags ? productData.tags.join(', ') : '',
      priceMin,
      priceMax,
      available ? 1 : 0,
      0 // Default priority
    );
  }

  // Index multiple products
  indexProducts(products) {
    const transaction = db.transaction((products) => {
      for (const product of products) {
        this.indexProduct(product);
      }
    });
    transaction(products);
  }

  // Search products with full-text search
  search(query, filters = {}, limit = 20) {
    let sql = `
      SELECT p.*, 
        products_fts.rank as relevance_score
      FROM products p
      JOIN products_fts ON p.id = products_fts.rowid
      WHERE products_fts MATCH ?
    `;
    const params = [this.buildSearchQuery(query)];

    // Apply filters
    if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
      sql += ` AND p.price_min >= ? AND p.price_max <= ?`;
      params.push(parseFloat(filters.minPrice), parseFloat(filters.maxPrice));
    } else if (filters.minPrice !== undefined) {
      sql += ` AND p.price_min >= ?`;
      params.push(parseFloat(filters.minPrice));
    } else if (filters.maxPrice !== undefined) {
      sql += ` AND p.price_max <= ?`;
      params.push(parseFloat(filters.maxPrice));
    }

    if (filters.available !== undefined) {
      sql += ` AND p.available = ?`;
      params.push(filters.available ? 1 : 0);
    }

    if (filters.productType) {
      sql += ` AND p.product_type = ?`;
      params.push(filters.productType);
    }

    if (filters.vendor) {
      sql += ` AND p.vendor = ?`;
      params.push(filters.vendor);
    }

    // Boost by priority
    sql += ` ORDER BY p.priority DESC, products_fts.rank DESC LIMIT ?`;
    params.push(limit);

    return db.prepare(sql).all(...params);
  }

  // Get autocomplete suggestions
  getSuggestions(query, limit = 10) {
    const searchTerm = query.toLowerCase().trim();
    
    const sql = `
      SELECT DISTINCT title, product_type, vendor
      FROM products
      WHERE (LOWER(title) LIKE ? OR LOWER(product_type) LIKE ? OR LOWER(vendor) LIKE ?)
      AND available = 1
      ORDER BY priority DESC, title ASC
      LIMIT ?
    `;
    
    const pattern = `${searchTerm}%`;
    return db.prepare(sql).all(pattern, pattern, pattern, limit);
  }

  // Correct spelling
  correctSpelling(query) {
    const words = query.toLowerCase().split(/\s+/);
    const corrected = words.map(word => {
      const result = db.prepare(
        'SELECT correct_word FROM spell_corrections WHERE wrong_word = ?'
      ).get(word);
      return result ? result.correct_word : word;
    });
    
    const correctedQuery = corrected.join(' ');
    return correctedQuery !== query.toLowerCase() ? correctedQuery : null;
  }

  // Get all unique product types for filters
  getProductTypes() {
    return db.prepare(
      'SELECT DISTINCT product_type FROM products WHERE product_type != "" ORDER BY product_type'
    ).all().map(r => r.product_type);
  }

  // Get all unique vendors for filters
  getVendors() {
    return db.prepare(
      'SELECT DISTINCT vendor FROM products WHERE vendor != "" ORDER BY vendor'
    ).all().map(r => r.vendor);
  }

  // Update product priority
  updatePriority(shopifyId, priority) {
    const stmt = db.prepare(
      'UPDATE products SET priority = ?, updated_at = CURRENT_TIMESTAMP WHERE shopify_id = ?'
    );
    return stmt.run(priority, shopifyId);
  }

  // Get indexed products count
  getCount() {
    return db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  }

  // Get all products for admin dashboard
  getAllProducts(limit = 50, offset = 0) {
    return db.prepare(
      'SELECT * FROM products ORDER BY priority DESC, title ASC LIMIT ? OFFSET ?'
    ).all(limit, offset);
  }

  // Delete product by Shopify ID
  deleteByShopifyId(shopifyId) {
    return db.prepare('DELETE FROM products WHERE shopify_id = ?').run(shopifyId);
  }

  // Clear all products
  clearAll() {
    db.exec('DELETE FROM products');
  }

  // Build enhanced search query with wildcards
  buildSearchQuery(query) {
    const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 0);
    return terms.map(term => `${term}*`).join(' OR ');
  }

  // Log search analytics
  logAnalytics(query, resultsCount, shopDomain, clickedProductId = null) {
    db.prepare(`
      INSERT INTO search_analytics (query, results_count, clicked_product_id, shop_domain)
      VALUES (?, ?, ?, ?)
    `).run(query, resultsCount, clickedProductId, shopDomain);
  }

  // Get popular searches
  getPopularSearches(limit = 10) {
    return db.prepare(`
      SELECT query, COUNT(*) as search_count
      FROM search_analytics
      GROUP BY query
      ORDER BY search_count DESC
      LIMIT ?
    `).all(limit);
  }
}

module.exports = new ProductService();
