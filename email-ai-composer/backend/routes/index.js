const express = require('express');

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Email AI Composer API'
  });
});

// API info
router.get('/', (req, res) => {
  res.json({
    name: 'Email AI Composer API',
    version: '1.0.0',
    description: 'API pentru generarea de emailuri cu ajutorul AI',
    endpoints: {
      health: 'GET /api/health - Verifică statusul serviciului',
      generate: 'POST /api/generate - Generează variante de email',
      history: {
        get: 'GET /api/history - Obține istoricul',
        getById: 'GET /api/history/:id - Obține un email specific',
        search: 'GET /api/search?q=query - Caută în istoric',
        delete: 'DELETE /api/history/:id - Șterge un email',
        deleteAll: 'DELETE /api/history - Șterge tot istoricul'
      }
    }
  });
});

module.exports = router;
