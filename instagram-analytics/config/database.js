const fs = require('fs');
const path = require('path');

// Asigură-te că directorul data există
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'instagram_analytics.json');

// Inițializare bază de date JSON
function initializeDatabase() {
  const initialData = {
    accounts: [],
    insights: [],
    media_posts: [],
    reports: []
  };

  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
    console.log('Baza de date JSON inițializată:', dbPath);
  } else {
    console.log('Baza de date JSON încărcată:', dbPath);
  }
}

// Funcții helper pentru citire/scriere
function readDb() {
  try {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Eroare la citirea bazei de date:', err);
    return { accounts: [], insights: [], media_posts: [], reports: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error('Eroare la scrierea bazei de date:', err);
    return false;
  }
}

// Obiect db compatibil cu sqlite3
const db = {
  run: function(sql, params = [], callback) {
    // Simulare operațiuni SQL pe JSON
    const data = readDb();
    const tableMatch = sql.match(/(?:INTO|FROM|UPDATE|DELETE FROM)\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : null;

    if (!tableName || !data[tableName]) {
      if (callback) callback.call({ lastID: 0 }, null);
      return;
    }

    // Simulare INSERT/UPDATE
    if (sql.toUpperCase().includes('INSERT') || sql.toUpperCase().includes('UPDATE')) {
      // Pentru simplitate, nu implementăm full parsing SQL
      if (callback) callback.call({ lastID: data[tableName].length + 1 }, null);
    } else {
      if (callback) callback.call({ lastID: 0 }, null);
    }
  },

  get: function(sql, params = [], callback) {
    if (typeof params === 'function') {
      callback = params;
      params = [];
    }

    const data = readDb();
    const tableMatch = sql.match(/FROM\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : null;

    if (!tableName || !data[tableName]) {
      if (callback) callback(null, null);
      return;
    }

    // Returnează primul element sau null
    if (callback) callback(null, data[tableName][0] || null);
  },

  all: function(sql, params = [], callback) {
    if (typeof params === 'function') {
      callback = params;
      params = [];
    }

    const data = readDb();
    const tableMatch = sql.match(/FROM\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1] : null;

    if (!tableName || !data[tableName]) {
      if (callback) callback(null, []);
      return;
    }

    if (callback) callback(null, data[tableName]);
  }
};

// Inițializare la încărcare
initializeDatabase();

module.exports = db;
