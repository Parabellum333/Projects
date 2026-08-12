module.exports = (openai) => {
  const express = require('express');
  const router = express.Router();
  const { generateVariants } = require('../services/openaiService')(openai);

  /**
   * POST /api/rewrite
   * Generează 3 variante rescrise pentru textul dat
   * 
   * Body:
   * {
   *   text: string,        // Textul original de rescris
   *   styles: string[]     // Stilurile dorite: ['shorter', 'formal', 'persuasive']
   * }
   */
  router.post('/', async (req, res, next) => {
    try {
      const { text, styles = ['shorter', 'formal', 'persuasive'] } = req.body;

      // Validare input
      if (!text || typeof text !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Textul este obligatoriu'
        });
      }

      if (text.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Textul nu poate fi gol'
        });
      }

      if (text.length > 5000) {
        return res.status(400).json({
          success: false,
          message: 'Textul este prea lung (maxim 5000 caractere)'
        });
      }

      // Verifică dacă există API key
      if (!process.env.OPENAI_API_KEY) {
        return res.status(500).json({
          success: false,
          message: 'OpenAI API key nu este configurat'
        });
      }

      console.log(`📝 Rewriting text (${text.length} chars) with styles: ${styles.join(', ')}`);

      // Generează variantele
      const variants = await generateVariants(text, styles);

      console.log(`✅ Generated ${variants.length} variants`);

      res.json({
        success: true,
        original: text,
        variants: variants,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('❌ Rewrite error:', error.message);
      
      if (error.message.includes('API key')) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or missing OpenAI API key'
        });
      }

      if (error.message.includes('rate limit')) {
        return res.status(429).json({
          success: false,
          message: 'Rate limit exceeded. Please try again later.'
        });
      }

      next(error);
    }
  });

  return router;
};
