#!/usr/bin/env node

const db = require('../backend/models/database');

console.log('Initializing database...');

try {
  // Database tables are created automatically in the database module
  const database = db.getDb();
  
  // Verify tables exist
  const tables = database.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' ORDER BY name
  `).all();
  
  console.log('\n✅ Database initialized successfully!');
  console.log('\nTables created:');
  tables.forEach(table => {
    console.log(`  - ${table.name}`);
  });
  
  db.close();
} catch (error) {
  console.error('❌ Error initializing database:', error);
  process.exit(1);
}
