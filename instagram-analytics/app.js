const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Importă rute
const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const reportsRoutes = require('./routes/reports');
const apiRoutes = require('./routes/api');
const { loadAccount } = require('./middleware/auth');

// Configurează EJS ca motor de templating
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Configurează sesiunile
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 zile
  }
}));

// Încarcă contul pentru fiecare request
app.use(loadAccount);

// Rute
app.use('/', indexRoutes);
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/reports', reportsRoutes);
app.use('/api/export', apiRoutes);

// Handler pentru erori 404
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Pagină negăsită',
    message: 'Pagina pe care o cauți nu există.'
  });
});

// Handler pentru erori generale
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Eroare',
    message: 'A apărut o eroare neașteptată.'
  });
});

// Pornește serverul
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║     Instagram Analytics App                    ║
╠════════════════════════════════════════════════╣
║  Server running on:                            ║
║  http://localhost:${PORT}                        ║
║                                                ║
║  Environment: ${process.env.NODE_ENV || 'development'}                        ║
╚════════════════════════════════════════════════╝
  `);
});

module.exports = app;
