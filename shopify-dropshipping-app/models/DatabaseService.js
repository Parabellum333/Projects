const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initializeTables();
  }

  initializeTables() {
    // Shops table - stores connected Shopify stores
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shop_domain TEXT UNIQUE NOT NULL,
        access_token TEXT NOT NULL,
        scope TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_active INTEGER DEFAULT 1
      )
    `);

    // Suppliers table - stores supplier information
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        base_url TEXT NOT NULL,
        api_endpoint TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Products table - stores imported products
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shop_id INTEGER NOT NULL,
        supplier_id INTEGER,
        source_product_id TEXT NOT NULL,
        source_url TEXT,
        title TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        compare_price REAL,
        cost_per_item REAL,
        sku TEXT,
        barcode TEXT,
        inventory_quantity INTEGER DEFAULT 0,
        images TEXT,
        variants TEXT,
        tags TEXT,
        vendor TEXT,
        product_type TEXT,
        status TEXT DEFAULT 'draft',
        shopify_product_id TEXT,
        last_synced_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
      )
    `);

    // Import history table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS import_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shop_id INTEGER NOT NULL,
        product_id INTEGER,
        action TEXT NOT NULL,
        status TEXT NOT NULL,
        message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    // Settings table - stores app settings per shop
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        shop_id INTEGER NOT NULL,
        setting_key TEXT NOT NULL,
        setting_value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        UNIQUE(shop_id, setting_key)
      )
    `);

    // Insert default suppliers
    const defaultSuppliers = [
      { name: 'AliExpress', base_url: 'https://www.aliexpress.com', api_endpoint: null },
      { name: 'Alibaba', base_url: 'https://www.alibaba.com', api_endpoint: null },
      { name: 'DHgate', base_url: 'https://www.dhgate.com', api_endpoint: null }
    ];

    const insertSupplier = this.db.prepare(`
      INSERT OR IGNORE INTO suppliers (name, base_url, api_endpoint) VALUES (?, ?, ?)
    `);

    defaultSuppliers.forEach(supplier => {
      insertSupplier.run(supplier.name, supplier.base_url, supplier.api_endpoint);
    });

    console.log('Database initialized successfully');
  }

  // Shop operations
  getShopByDomain(domain) {
    return this.db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(domain);
  }

  saveShop(domain, accessToken, scope) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO shops (shop_domain, access_token, scope, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(domain, accessToken, scope);
  }

  getAllShops() {
    return this.db.prepare('SELECT * FROM shops WHERE is_active = 1').all();
  }

  // Product operations
  saveProduct(productData) {
    const stmt = this.db.prepare(`
      INSERT INTO products (
        shop_id, supplier_id, source_product_id, source_url, title, description,
        price, compare_price, cost_per_item, sku, barcode, inventory_quantity,
        images, variants, tags, vendor, product_type, status
      ) VALUES (
        @shop_id, @supplier_id, @source_product_id, @source_url, @title, @description,
        @price, @compare_price, @cost_per_item, @sku, @barcode, @inventory_quantity,
        @images, @variants, @tags, @vendor, @product_type, @status
      )
    `);
    return stmt.run(productData);
  }

  updateProduct(id, productData) {
    const fields = Object.keys(productData).map(key => `${key} = ?`).join(', ');
    const values = Object.values(productData);
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE products SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    return stmt.run(...values);
  }

  getProductsByShopId(shopId, filters = {}) {
    let query = 'SELECT * FROM products WHERE shop_id = ?';
    const params = [shopId];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.search) {
      query += ' AND title LIKE ?';
      params.push(`%${filters.search}%`);
    }

    query += ' ORDER BY created_at DESC';

    return this.db.prepare(query).all(...params);
  }

  getProductById(id) {
    return this.db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  }

  deleteProduct(id) {
    return this.db.prepare('DELETE FROM products WHERE id = ?').run(id);
  }

  // Import history operations
  logImportHistory(shopId, productId, action, status, message = null) {
    const stmt = this.db.prepare(`
      INSERT INTO import_history (shop_id, product_id, action, status, message)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(shopId, productId, action, status, message);
  }

  getImportHistory(shopId, limit = 50) {
    return this.db.prepare(`
      SELECT h.*, p.title as product_title
      FROM import_history h
      LEFT JOIN products p ON h.product_id = p.id
      WHERE h.shop_id = ?
      ORDER BY h.created_at DESC
      LIMIT ?
    `).all(shopId, limit);
  }

  // Settings operations
  getSetting(shopId, key) {
    const result = this.db.prepare('SELECT * FROM settings WHERE shop_id = ? AND setting_key = ?').get(shopId, key);
    return result ? result.setting_value : null;
  }

  setSetting(shopId, key, value) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO settings (shop_id, setting_key, setting_value, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(shopId, key, value);
  }

  getAllSettings(shopId) {
    return this.db.prepare('SELECT * FROM settings WHERE shop_id = ?').all(shopId);
  }

  // Supplier operations
  getAllSuppliers() {
    return this.db.prepare('SELECT * FROM suppliers WHERE is_active = 1').all();
  }

  getSupplierById(id) {
    return this.db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  }
}

module.exports = DatabaseService;
