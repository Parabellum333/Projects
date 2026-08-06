const express = require('express');
const path = require('path');

const router = express.Router();

// Pagină principală - Dashboard
router.get('/', (req, res) => {
  res.render('dashboard', { title: 'TikTok Shop Video Generator' });
});

// Pagină de generare video nou
router.get('/generate', (req, res) => {
  res.render('generate', { title: 'Generează Videoclip Nou' });
});

// Pagină de detalii video
router.get('/video/:id', (req, res) => {
  res.render('video-detail', { title: 'Detalii Videoclip', videoId: req.params.id });
});

module.exports = router;
