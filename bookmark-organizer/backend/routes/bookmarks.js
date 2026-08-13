// Rute API pentru bookmark-uri
const express = require('express');
const router = express.Router();

module.exports = (bookmarkService) => {
  
  // Sincronizare bookmark-uri
  router.post('/sync', (req, res) => {
    try {
      const { userId, bookmarks, tags } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: 'userId este necesar' });
      }
      
      // Obține sau creează utilizatorul
      bookmarkService.getUser(userId);
      
      // Formatează etichetele pentru sincronizare
      const formattedTags = [];
      for (const [key, value] of Object.entries(tags || {})) {
        if (key.startsWith('tags_') && Array.isArray(value)) {
          const bookmarkId = key.replace('tags_', '');
          value.forEach(tagName => {
            formattedTags.push({ bookmarkId, name: tagName });
          });
        }
      }
      
      const result = bookmarkService.syncBookmarks(userId, bookmarks, formattedTags);
      res.json({ success: true, ...result });
    } catch (error) {
      console.error('Eroare la sincronizare:', error);
      res.status(500).json({ error: 'Eroare la sincronizare', details: error.message });
    }
  });

  // Obține bookmark-urile unui utilizator
  router.get('/:userId', (req, res) => {
    try {
      const { userId } = req.params;
      const bookmarks = bookmarkService.getBookmarks(userId);
      res.json({ success: true, data: bookmarks });
    } catch (error) {
      console.error('Eroare la obținerea bookmark-urilor:', error);
      res.status(500).json({ error: 'Eroare la obținerea bookmark-urilor' });
    }
  });

  // Caută bookmark-uri
  router.get('/:userId/search', (req, res) => {
    try {
      const { userId } = req.params;
      const { q } = req.query;
      
      if (!q || q.length < 2) {
        return res.status(400).json({ error: 'Termenul de căutare trebuie să aibă minim 2 caractere' });
      }
      
      const results = bookmarkService.searchBookmarks(userId, q);
      res.json({ success: true, data: results });
    } catch (error) {
      console.error('Eroare la căutare:', error);
      res.status(500).json({ error: 'Eroare la căutare' });
    }
  });

  // Adaugă o etichetă
  router.post('/tags', (req, res) => {
    try {
      const { userId, bookmarkId, tag } = req.body;
      
      if (!userId || !bookmarkId || !tag) {
        return res.status(400).json({ error: 'Toate câmpurile sunt necesare' });
      }
      
      bookmarkService.addTag(userId, bookmarkId, tag);
      res.json({ success: true, message: 'Etichetă adăugată' });
    } catch (error) {
      console.error('Eroare la adăugarea etichetei:', error);
      res.status(500).json({ error: 'Eroare la adăugarea etichetei' });
    }
  });

  // Elimină o etichetă
  router.delete('/tags', (req, res) => {
    try {
      const { userId, bookmarkId, tag } = req.body;
      
      if (!userId || !bookmarkId || !tag) {
        return res.status(400).json({ error: 'Toate câmpurile sunt necesare' });
      }
      
      bookmarkService.removeTag(userId, bookmarkId, tag);
      res.json({ success: true, message: 'Etichetă eliminată' });
    } catch (error) {
      console.error('Eroare la eliminarea etichetei:', error);
      res.status(500).json({ error: 'Eroare la eliminarea etichetei' });
    }
  });

  // Obține toate etichetele
  router.get('/:userId/tags', (req, res) => {
    try {
      const { userId } = req.params;
      const tags = bookmarkService.getTags(userId);
      res.json({ success: true, data: tags });
    } catch (error) {
      console.error('Eroare la obținerea etichetelor:', error);
      res.status(500).json({ error: 'Eroare la obținerea etichetelor' });
    }
  });

  // Obține statistici
  router.get('/:userId/stats', (req, res) => {
    try {
      const { userId } = req.params;
      const stats = bookmarkService.getStats(userId);
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Eroare la obținerea statisticilor:', error);
      res.status(500).json({ error: 'Eroare la obținerea statisticilor' });
    }
  });

  // Creează folder inteligent
  router.post('/smart-folders', (req, res) => {
    try {
      const { userId, name, category, keywords } = req.body;
      
      if (!userId || !name) {
        return res.status(400).json({ error: 'userId și name sunt necesare' });
      }
      
      const result = bookmarkService.createSmartFolder(userId, name, category, keywords);
      res.json({ success: true, id: result.lastInsertRowid });
    } catch (error) {
      console.error('Eroare la crearea folderului inteligent:', error);
      res.status(500).json({ error: 'Eroare la crearea folderului inteligent' });
    }
  });

  // Obține foldere inteligente
  router.get('/:userId/smart-folders', (req, res) => {
    try {
      const { userId } = req.params;
      const folders = bookmarkService.getSmartFolders(userId);
      res.json({ success: true, data: folders });
    } catch (error) {
      console.error('Eroare la obținerea folderelor inteligente:', error);
      res.status(500).json({ error: 'Eroare la obținerea folderelor inteligente' });
    }
  });

  return router;
};
