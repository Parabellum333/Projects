require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const cors = require('cors');

const brandToneRoutes = require('./routes/brandTone');
const analysisRoutes = require('./routes/analysis');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Setare EJS ca motor de template
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Servire fișiere statice
app.use('/public', express.static(path.join(__dirname, '../public')));

// Rute API
app.use('/api/brand-tone', brandToneRoutes);
app.use('/api/analysis', analysisRoutes);

// Rute frontend
app.get('/', (req, res) => {
  res.render('index');
});

app.get('/dashboard', (req, res) => {
  res.render('dashboard');
});

app.get('/brand-tone', (req, res) => {
  res.render('brand-tone');
});

app.get('/analyze', (req, res) => {
  res.render('analyze');
});

// Handler pentru rute necunoscute
app.use((req, res) => {
  res.status(404).render('error', { message: 'Pagina nu a fost găsită' });
});

// Handler global de erori
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Ceva nu a mers bine!' });
});

// Pornire server
app.listen(PORT, () => {
  console.log(`Serverul rulează pe http://localhost:${PORT}`);
});

module.exports = app;
