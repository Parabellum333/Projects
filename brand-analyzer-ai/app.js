const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

// Încarcă variabilele de mediu
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import rute
const indexRoutes = require('./routes/index');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Setare EJS ca motor de templating
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Rute
app.use('/', indexRoutes);

// Handler pentru erori 404
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Pagina nu a fost găsită',
    message: 'Ne pare rău, pagina pe care o cauți nu există.'
  });
});

// Handler global pentru erori
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Eroare',
    message: 'A apărut o eroare neașteptată.'
  });
});

// Pornire server
app.listen(PORT, () => {
  console.log(`Serverul rulează pe http://localhost:${PORT}`);
  console.log(`Mediu: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
