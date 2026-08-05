#!/usr/bin/env node
const { initializeDatabase } = require('../config/database');

console.log('Initializing database...');
initializeDatabase();
console.log('Database initialized successfully!');
process.exit(0);
