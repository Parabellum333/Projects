require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const DatabaseService = require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'recommendations.db');
const db = new DatabaseService(dbPath);

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for web interface
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
const authRoutes = require('./routes/auth')(db);
const recommendationRoutes = require('./routes/recommendations')(db);
const adminRoutes = require('./routes/admin')(db);

app.use('/api/auth', authRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/admin', adminRoutes);

// Web routes for dashboard
app.get('/admin/dashboard', (req, res) => {
  res.render('dashboard', { title: 'Admin Dashboard' });
});

app.get('/admin/login', (req, res) => {
  res.render('login', { title: 'Admin Login' });
});

// Home page
app.get('/', (req, res) => {
  res.render('index', { title: 'Anonymous Video Recommendations' });
});

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Dashboard: http://localhost:${PORT}/admin/dashboard`);
  console.log(`API: http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});

module.exports = app;
