const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const db = require('./database');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.get('/', (req, res) => {
  db.all(`
    SELECT v.*, 
           (SELECT COUNT(*) FROM alternative_titles WHERE video_id = v.id AND status = 'approved') as alt_count
    FROM videos v 
    ORDER BY v.views_count DESC 
    LIMIT 20
  `, [], (err, videos) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.render('index', { videos });
  });
});

app.get('/submit', (req, res) => {
  res.render('submit');
});

app.get('/video/:videoId', (req, res) => {
  const { videoId } = req.params;
  
  db.get('SELECT * FROM videos WHERE video_id = ?', [videoId], (err, video) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!video) {
      return res.status(404).render('error', { message: 'Video not found' });
    }
    
    db.all(
      `SELECT * FROM alternative_titles WHERE video_id = ? AND status = 'approved' ORDER BY votes DESC`,
      [video.id],
      (err, titles) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.render('video', { video, titles });
      }
    );
  });
});

// API Routes
app.use('/api', apiRoutes);

// Admin Routes
app.use('/admin', adminRoutes);

// Login page
app.get('/login', (req, res) => {
  res.render('login');
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  db.get('SELECT * FROM admins WHERE email = ?', [email], (err, admin) => {
    if (err || !admin) {
      return res.status(401).render('login', { error: 'Email sau parolă incorectă' });
    }
    
    const bcrypt = require('bcryptjs');
    if (bcrypt.compareSync(password, admin.password_hash)) {
      req.session.adminId = admin.id;
      req.session.adminEmail = admin.email;
      return res.redirect('/admin/dashboard');
    }
    
    res.status(401).render('login', { error: 'Email sau parolă incorectă' });
  });
});

app.post('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;
