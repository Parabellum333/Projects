require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./database');

const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

try {
  const existingAdmin = db.prepare('SELECT * FROM users WHERE username = ?').get(adminUsername);
  
  if (existingAdmin) {
    console.log('Admin user already exists, deleting and recreating...');
    db.prepare('DELETE FROM users WHERE username = ?').run(adminUsername);
  }
  
  const passwordHash = bcrypt.hashSync(adminPassword, 10);
  db.prepare('INSERT INTO users (username, passwordHash, isAdmin) VALUES (?, ?, ?)').run(adminUsername, String(passwordHash), 1);
  
  console.log(`Admin user '${adminUsername}' created successfully!`);
} catch (error) {
  console.error('Error creating admin user:', error.message);
  process.exit(1);
}
