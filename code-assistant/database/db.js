const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'code_assistant.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  const createHistoryTable = `
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prompt TEXT NOT NULL,
      language TEXT NOT NULL,
      action_type TEXT NOT NULL,
      input_code TEXT,
      output_code TEXT NOT NULL,
      explanation TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;

  db.run(createHistoryTable, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
    } else {
      console.log('History table initialized.');
    }
  });
}

module.exports = db;
