/**
 * Model pentru baza de date SQLite
 * Gestionează configurările, magazinele și statisticile
 */

const Database = require('better-sqlite3');
const path = require('path');

// Inițializăm baza de date SQLite
const dbPath = path.join(__dirname, '../data/upsell.db');
const db = new Database(dbPath);

// Creăm tabelele la inițializare
db.exec(`
  -- Tabel pentru magazinele instalate
  CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop TEXT UNIQUE NOT NULL,
    accessToken TEXT NOT NULL,
    installedAt TEXT NOT NULL,
    updatedAt TEXT
  );

  -- Tabel pentru configurațiile fiecărui shop
  CREATE TABLE IF NOT EXISTS configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop TEXT UNIQUE NOT NULL,
    title TEXT DEFAULT 'Mulțumim pentru comandă!',
    subtitle TEXT DEFAULT 'Profitați de această ofertă specială',
    timerMinutes INTEGER DEFAULT 5,
    products TEXT DEFAULT '[]',
    updatedAt TEXT,
    FOREIGN KEY (shop) REFERENCES shops(shop)
  );

  -- Tabel pentru înregistrarea upsell-urilor
  CREATE TABLE IF NOT EXISTS upsells (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop TEXT NOT NULL,
    originalOrderId INTEGER NOT NULL,
    newDraftOrderId INTEGER,
    productId INTEGER NOT NULL,
    variantId INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    price REAL NOT NULL,
    totalValue REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    createdAt TEXT NOT NULL,
    FOREIGN KEY (shop) REFERENCES shops(shop)
  );

  -- Indexuri pentru performanță
  CREATE INDEX IF NOT EXISTS idx_shops_shop ON shops(shop);
  CREATE INDEX IF NOT EXISTS idx_configs_shop ON configs(shop);
  CREATE INDEX IF NOT EXISTS idx_upsells_shop ON upsells(shop);
  CREATE INDEX IF NOT EXISTS idx_upsells_created ON upsells(createdAt);
`);

/**
 * Salvează sau actualizează informațiile unui shop
 */
function saveShop(shopData) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO shops (shop, accessToken, installedAt, updatedAt)
    VALUES (?, ?, ?, ?)
  `);
  
  stmt.run(
    shopData.shop,
    shopData.accessToken,
    shopData.installedAt,
    new Date().toISOString()
  );
}

/**
 * Obține informațiile unui shop
 */
function getShop(shop) {
  const stmt = db.prepare('SELECT * FROM shops WHERE shop = ?');
  return stmt.get(shop);
}

/**
 * Obține un shop după order ID (din upsells)
 */
function getShopByOrderId(orderId) {
  const stmt = db.prepare('SELECT shop FROM upsells WHERE originalOrderId = ? LIMIT 1');
  return stmt.get(orderId);
}

/**
 * Salvează sau actualizează configurația unui shop
 */
function saveConfig(configData) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO configs (shop, title, subtitle, timerMinutes, products, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    configData.shop,
    configData.title,
    configData.subtitle,
    configData.timerMinutes,
    JSON.stringify(configData.products),
    configData.updatedAt || new Date().toISOString()
  );
}

/**
 * Obține configurația unui shop
 */
function getConfig(shop) {
  const stmt = db.prepare('SELECT * FROM configs WHERE shop = ?');
  const row = stmt.get(shop);
  
  if (!row) {
    return null;
  }
  
  return {
    title: row.title,
    subtitle: row.subtitle,
    timerMinutes: row.timerMinutes,
    products: JSON.parse(row.products)
  };
}

/**
 * Înregistrează un upsell
 */
function recordUpsell(upsellData) {
  const stmt = db.prepare(`
    INSERT INTO upsells (shop, originalOrderId, newDraftOrderId, productId, variantId, quantity, price, totalValue, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    upsellData.shop,
    upsellData.originalOrderId,
    upsellData.newDraftOrderId,
    upsellData.productId,
    upsellData.variantId,
    upsellData.quantity,
    upsellData.price,
    upsellData.totalValue,
    upsellData.status || 'pending',
    upsellData.createdAt || new Date().toISOString()
  );
}

/**
 * Obține statisticile pentru un shop
 */
function getStats(shop) {
  // Total upsell-uri acceptate
  const totalUpsellsStmt = db.prepare(`
    SELECT COUNT(*) as count, SUM(totalValue) as totalValue
    FROM upsells
    WHERE shop = ?
  `);
  const totalUpsells = totalUpsellsStmt.get(shop);
  
  // Upsell-uri în ultimele 7 zile
  const last7DaysStmt = db.prepare(`
    SELECT COUNT(*) as count, SUM(totalValue) as totalValue
    FROM upsells
    WHERE shop = ? AND createdAt >= datetime('now', '-7 days')
  `);
  const last7Days = last7DaysStmt.get(shop);
  
  // Upsell-uri în ultimele 30 zile
  const last30DaysStmt = db.prepare(`
    SELECT COUNT(*) as count, SUM(totalValue) as totalValue
    FROM upsells
    WHERE shop = ? AND createdAt >= datetime('now', '-30 days')
  `);
  const last30Days = last30DaysStmt.get(shop);
  
  // Cele mai populare produse
  const topProductsStmt = db.prepare(`
    SELECT productId, COUNT(*) as timesSold, SUM(totalValue) as revenue
    FROM upsells
    WHERE shop = ?
    GROUP BY productId
    ORDER BY timesSold DESC
    LIMIT 5
  `);
  const topProducts = topProductsStmt.all(shop);
  
  return {
    total: {
      count: totalUpsells.count || 0,
      value: totalUpsells.totalValue || 0
    },
    last7Days: {
      count: last7Days.count || 0,
      value: last7Days.totalValue || 0
    },
    last30Days: {
      count: last30Days.count || 0,
      value: last30Days.totalValue || 0
    },
    topProducts: topProducts
  };
}

/**
 * Resetează statisticile pentru un shop
 */
function resetStats(shop) {
  const stmt = db.prepare('DELETE FROM upsells WHERE shop = ?');
  stmt.run(shop);
}

module.exports = {
  saveShop,
  getShop,
  getShopByOrderId,
  saveConfig,
  getConfig,
  recordUpsell,
  getStats,
  resetStats
};
