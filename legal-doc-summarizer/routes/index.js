const express = require('express');
const router = express.Router();

// GET - Home page
router.get('/', (req, res) => {
  res.render('pages/home', { title: 'Legal Doc Summarizer' });
});

// GET - About page
router.get('/about', (req, res) => {
  res.render('pages/about', { title: 'Despre' });
});

module.exports = router;
