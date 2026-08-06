const express = require('express');
const router = express.Router();

// Pagina principală
router.get('/', (req, res) => {
  res.render('index', {
    title: 'TikTok Trend Monitor - Acasă',
    description: 'Monitorizează trend-urile TikTok în timp real. Descoperă sunete, hashtag-uri și efecte virale înainte să devină mainstream.'
  });
});

// Pagina Despre
router.get('/about', (req, res) => {
  res.render('about', {
    title: 'Despre - TikTok Trend Monitor'
  });
});

module.exports = router;
