require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Routes
const videoRoutes = require('./routes/video');
const dashboardRoutes = require('./routes/dashboard');
const downloadRoutes = require('./routes/download');

app.use('/api/upload', videoRoutes);
app.use('/api/trim', videoRoutes);
app.use('/api/subtitles', videoRoutes);
app.use('/api/filters', videoRoutes);
app.use('/api/music', videoRoutes);
app.use('/api/export', videoRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/projects', dashboardRoutes);
app.use('/api/downloads', downloadRoutes);

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/editor/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'editor.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Ceva nu a mers bine!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Serverul rulează pe http://localhost:${PORT}`);
  console.log('API endpoints disponibile:');
  console.log('  - POST /api/upload - Upload video');
  console.log('  - POST /api/trim/:projectId - Taie video');
  console.log('  - POST /api/subtitles/:projectId - Generează subtitrări');
  console.log('  - POST /api/filters/:projectId - Aplică filtre');
  console.log('  - POST /api/music/:projectId - Adaugă muzică');
  console.log('  - POST /api/export/:projectId - Export video');
  console.log('  - GET /api/dashboard - Dashboard');
  console.log('  - GET /api/projects - Lista proiecte');
  console.log('  - GET /api/music - Bibliotecă muzică');
});

module.exports = app;
