const express = require('express');
const router = express.Router();

module.exports = (db) => {
  // Get random recommendations (for anonymous users)
  router.get('/random', (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const recommendations = db.getRandomRecommendations(limit);
      
      db.logEvent('fetch_random', null, { limit });
      
      res.json(recommendations);
    } catch (error) {
      console.error('Get random recommendations error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Get top recommendations
  router.get('/top', (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const recommendations = db.getTopRecommendations(limit);
      
      db.logEvent('fetch_top', null, { limit });
      
      res.json(recommendations);
    } catch (error) {
      console.error('Get top recommendations error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Submit a new recommendation
  router.post('/submit', (req, res) => {
    try {
      const { videoId, title, url, thumbnail, description } = req.body;
      
      if (!videoId || !title || !url) {
        return res.status(400).json({ error: 'Video ID, title, and URL are required' });
      }

      const submitterIp = req.ip || req.connection.remoteAddress;
      const result = db.addRecommendation(videoId, title, url, thumbnail, description, submitterIp);
      
      db.logEvent('submit_recommendation', result.lastInsertRowid, { videoId, title });
      
      res.json({ 
        message: 'Recommendation submitted successfully',
        id: result.lastInsertRowid 
      });
    } catch (error) {
      console.error('Submit recommendation error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Vote on a recommendation
  router.post('/:id/vote', (req, res) => {
    try {
      const { id } = req.params;
      const { voteType } = req.body; // 1 for upvote, -1 for downvote
      
      if (!voteType || (voteType !== 1 && voteType !== -1)) {
        return res.status(400).json({ error: 'Vote type must be 1 or -1' });
      }

      const voterIp = req.ip || req.connection.remoteAddress;
      const result = db.addVote(parseInt(id), voterIp, voteType);
      
      if (!result.success) {
        return res.status(400).json({ error: result.message });
      }
      
      db.logEvent('vote', parseInt(id), { voteType });
      
      res.json({ message: 'Vote recorded successfully' });
    } catch (error) {
      console.error('Vote error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Get all recommendations (paginated)
  router.get('/', (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const perPage = parseInt(req.query.perPage) || 20;
      const recommendations = db.getAllRecommendations(page, perPage);
      const total = db.getTotalRecommendationsCount();
      
      res.json({
        recommendations,
        pagination: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage)
        }
      });
    } catch (error) {
      console.error('Get all recommendations error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Get single recommendation
  router.get('/:id', (req, res) => {
    try {
      const recommendation = db.getRecommendationById(parseInt(req.params.id));
      
      if (!recommendation) {
        return res.status(404).json({ error: 'Recommendation not found' });
      }
      
      res.json(recommendation);
    } catch (error) {
      console.error('Get recommendation error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
};
