const express = require('express');
const router = express.Router();

// Serve the search widget JavaScript
router.get('/search-widget.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.sendFile(__dirname + '/../public/js/search-widget.js');
});

module.exports = router;
