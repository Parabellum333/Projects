const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/videos/:videoId - Obține detalii video cu titluri alternative
router.get('/videos/:videoId', (req, res) => {
  const { videoId } = req.params;
  
  // Increment views count
  db.run(
    `INSERT INTO videos (video_id, views_count) 
     VALUES (?, 1)
     ON CONFLICT(video_id) DO UPDATE SET views_count = views_count + 1`,
    [videoId],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      db.get('SELECT * FROM videos WHERE video_id = ?', [videoId], (err, video) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        db.all(
          `SELECT * FROM alternative_titles 
           WHERE video_id = ? AND status = 'approved' 
           ORDER BY votes DESC`,
          [video.id],
          (err, titles) => {
            if (err) {
              return res.status(500).json({ error: err.message });
            }
            
            res.json({
              video,
              alternativeTitles: titles,
              bestTitle: titles.length > 0 ? titles[0] : null
            });
          }
        );
      });
    }
  );
});

// POST /api/videos/:videoId/submit - Submit un titlu alternativ
router.post('/videos/:videoId/submit', (req, res) => {
  const { videoId } = req.params;
  const { title, thumbnail, submittedBy } = req.body;
  
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Titlul este obligatoriu' });
  }
  
  db.get('SELECT id FROM videos WHERE video_id = ?', [videoId], (err, video) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    db.run(
      `INSERT INTO alternative_titles (video_id, title, thumbnail, submitted_by, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [video.id, title.trim(), thumbnail || null, submittedBy || 'Anonymous'],
      function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        res.json({ 
          success: true, 
          message: 'Titlu submit-uit cu succes. Așteaptă aprobarea.',
          id: this.lastID 
        });
      }
    );
  });
});

// POST /api/videos/:videoId/vote - Votează un titlu alternativ
router.post('/videos/:videoId/vote', (req, res) => {
  const { videoId } = req.params;
  const { titleId, userIdentifier } = req.body;
  
  if (!titleId) {
    return res.status(400).json({ error: 'titleId este obligatoriu' });
  }
  
  const userId = userIdentifier || req.ip || 'anonymous';
  
  // Verifică dacă userul a mai votat
  db.get(
    'SELECT * FROM votes WHERE alternative_title_id = ? AND user_identifier = ?',
    [titleId, userId],
    (err, vote) => {
      if (vote) {
        return res.status(400).json({ error: 'Ai votat deja acest titlu' });
      }
      
      db.run(
        'INSERT INTO votes (alternative_title_id, user_identifier) VALUES (?, ?)',
        [titleId, userId],
        (err) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          db.run(
            'UPDATE alternative_titles SET votes = votes + 1 WHERE id = ?',
            [titleId],
            (err) => {
              if (err) {
                return res.status(500).json({ error: err.message });
              }
              
              res.json({ success: true, message: 'Vot înregistrat' });
            }
          );
        }
      );
    }
  );
});

// POST /api/videos/:videoId/report - Raportează un titlu
router.post('/videos/:videoId/report', (req, res) => {
  const { videoId } = req.params;
  const { titleId, reason, reportedBy } = req.body;
  
  if (!titleId || !reason) {
    return res.status(400).json({ error: 'titleId și reason sunt obligatorii' });
  }
  
  db.run(
    'INSERT INTO reports (alternative_title_id, reason, reported_by) VALUES (?, ?, ?)',
    [titleId, reason, reportedBy || 'Anonymous'],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      db.run(
        'UPDATE alternative_titles SET reports = reports + 1 WHERE id = ?',
        [titleId],
        (err) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          res.json({ success: true, message: 'Raport trimis' });
        }
      );
    }
  );
});

module.exports = router;
