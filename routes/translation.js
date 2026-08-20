const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

const SUPPORTED_LANGUAGES = ['ro', 'ru', 'en', 'fr', 'de', 'es'];

router.get('/', (req, res) => {
  res.render('pages/translation', { 
    title: 'Translation & Localization',
    languages: SUPPORTED_LANGUAGES 
  });
});

router.post('/translate', async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.body;
    
    if (!text || !sourceLang || !targetLang) {
      return res.status(400).json({ success: false, error: 'Text, source language, and target language are required' });
    }

    if (!SUPPORTED_LANGUAGES.includes(sourceLang) || !SUPPORTED_LANGUAGES.includes(targetLang)) {
      return res.status(400).json({ success: false, error: 'Unsupported language' });
    }

    const translatedText = await openAIService.translate(text, sourceLang, targetLang);

    db.run(
      'INSERT INTO translations (user_id, source_text, source_lang, target_lang, translated_text) VALUES (?, ?, ?, ?, ?)',
      [1, text, sourceLang, targetLang, translatedText],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, translatedText, sourceLang, targetLang });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/history', (req, res) => {
  db.all('SELECT * FROM translations ORDER BY created_at DESC LIMIT 50', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, translations: rows });
  });
});

module.exports = router;
