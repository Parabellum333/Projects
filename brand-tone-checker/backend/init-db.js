const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database', 'brand-tone.db');
const db = new Database(dbPath);

// Creare tabele
db.exec(`
  CREATE TABLE IF NOT EXISTS brand_tone (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    keywords TEXT,
    examples TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS analysis_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text_content TEXT NOT NULL,
    score INTEGER,
    feedback TEXT,
    suggestions TEXT,
    brand_tone_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (brand_tone_id) REFERENCES brand_tone(id)
  )
`);

// Inserare date default dacă nu există
const count = db.prepare('SELECT COUNT(*) as count FROM brand_tone').get();
if (count.count === 0) {
  db.prepare(`
    INSERT INTO brand_tone (name, description, keywords, examples)
    VALUES (?, ?, ?, ?)
  `).run(
    'Brand Default',
    'Un brand prietenos și profesional care comunică clar cu clienții.',
    'prietenos,profesional,clar,ajutor,calitate',
    'Bună! Cum te putem ajuta astăzi?\nNe pasă de experiența ta.\nEchipa noastră este aici pentru tine.'
  );
  console.log('Date default inserate în baza de date.');
}

console.log('Baza de date inițializată cu succes!');
db.close();
