const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const session = require('cookie-parser');
const config = require('./config');

// Initialize database
require('./models/database');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session middleware
app.use(session({
  secret: config.app.sessionSecret,
  resave: false,
  saveUninitialized: true,
  cookie: { secure: config.app.nodeEnv === 'production' },
}));

// Routes
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

app.use('/auth', authRoutes);
app.use('/admin', apiRoutes);

// Home route
app.get('/', (req, res) => {
  res.redirect('/admin');
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', {
    title: 'Error',
    message: config.app.nodeEnv === 'development' ? err.message : 'Something went wrong!',
  });
});

// Start server
const PORT = config.app.port || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${config.app.nodeEnv}`);
  console.log(`Dashboard: http://localhost:${PORT}/admin`);
});

module.exports = app;
