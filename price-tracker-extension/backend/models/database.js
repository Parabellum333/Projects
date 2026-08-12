const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
  constructor(dbPath) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initializeTables();
  }

  initializeTables() {
    // Tabel produse
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT UNIQUE NOT NULL,
        current_price REAL,
        target_price REAL,
        image_url TEXT,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabel istoric prețuri
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS price_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id TEXT NOT NULL,
        price REAL NOT NULL,
        currency TEXT DEFAULT 'RON',
        recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    // Tabel cashback offers
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cashback_offers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_url TEXT NOT NULL,
        provider TEXT NOT NULL,
        rate REAL NOT NULL,
        description TEXT,
        affiliate_link TEXT,
        valid_until DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabel utilizatori (opțional pentru viitoare extensii)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Indexuri pentru performanță
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_price_history_product ON price_history(product_id);
      CREATE INDEX IF NOT EXISTS idx_price_history_date ON price_history(recorded_at);
      CREATE INDEX IF NOT EXISTS idx_cashback_url ON cashback_offers(product_url);
    `);

    console.log('Database initialized successfully');
  }

  // Produse
  insertProduct(product) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO products (id, name, url, current_price, target_price, image_url, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(
      product.id,
      product.name,
      product.url,
      product.currentPrice || product.price,
      product.targetPrice,
      product.image
    );
  }

  getProductById(id) {
    const stmt = this.db.prepare('SELECT * FROM products WHERE id = ?');
    return stmt.get(id);
  }

  getProductByUrl(url) {
    const stmt = this.prepare('SELECT * FROM products WHERE url = ?');
    return stmt.get(url);
  }

  getAllProducts() {
    const stmt = this.db.prepare('SELECT * FROM products ORDER BY added_at DESC');
    return stmt.all();
  }

  deleteProduct(id) {
    const stmt = this.db.prepare('DELETE FROM products WHERE id = ?');
    return stmt.run(id);
  }

  // Istoric prețuri
  addPriceHistory(productId, price, currency = 'RON') {
    const stmt = this.db.prepare(`
      INSERT INTO price_history (product_id, price, currency)
      VALUES (?, ?, ?)
    `);
    return stmt.run(productId, price, currency);
  }

  getPriceHistory(productId, days = 30) {
    const stmt = this.db.prepare(`
      SELECT * FROM price_history 
      WHERE product_id = ? 
      AND recorded_at >= datetime('now', '-' || ? || ' days')
      ORDER BY recorded_at DESC
    `);
    return stmt.all(productId, days);
  }

  // Cashback offers
  saveCashbackOffer(productUrl, provider, rate, description = null, affiliateLink = null) {
    const stmt = this.db.prepare(`
      INSERT INTO cashback_offers (product_url, provider, rate, description, affiliate_link)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(productUrl, provider, rate, description, affiliateLink);
  }

  getCashbackOffers(productUrl) {
    const stmt = this.db.prepare(`
      SELECT * FROM cashback_offers 
      WHERE product_url = ? 
      AND (valid_until IS NULL OR valid_until > CURRENT_TIMESTAMP)
      ORDER BY rate DESC
    `);
    return stmt.all(productUrl);
  }

  // Utilitare
  close() {
    this.db.close();
  }
}

module.exports = DatabaseService;
