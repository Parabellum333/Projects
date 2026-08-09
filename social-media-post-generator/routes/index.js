const express = require('express');
const router = express.Router();

/**
 * GET / - Home page
 */
router.get('/', (req, res) => {
  res.render('index', {
    title: 'Social Media Post Generator',
    description: 'Generează postări pentru social media folosind Inteligența Artificială'
  });
});

module.exports = router;
