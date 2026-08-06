const express = require('express');
const router = express.Router();
const db = require('../database');

// Middleware pentru verificare admin
const requireAdmin = (req, res, next) => {
  if (!req.session.adminId) {
    return res.redirect('/login');
  }
  next();
};

// GET /admin/dashboard - Dashboard principal
router.get('/dashboard', requireAdmin, (req, res) => {
  const stats = {};
  
  // Obține statistici
  db.get('SELECT COUNT(*) as total_videos FROM videos', [], (err, row) => {
    stats.totalVideos = row.total_videos;
    
    db.get(
      'SELECT COUNT(*) as pending_titles FROM alternative_titles WHERE status = ?',
      ['pending'],
      (err, row) => {
        stats.pendingTitles = row.pending_titles;
        
        db.get(
          'SELECT COUNT(*) as reports FROM reports',
          [],
          (err, row) => {
            stats.reports = row.reports;
            
            res.render('admin/dashboard', { stats, admin: req.session });
          }
        );
      }
    );
  });
});

// GET /admin/pending - Titluri în așteptare
router.get('/pending', requireAdmin, (req, res) => {
  db.all(
    `SELECT at.*, v.video_id, v.original_title 
     FROM alternative_titles at
     JOIN videos v ON at.video_id = v.id
     WHERE at.status = 'pending'
     ORDER BY at.created_at DESC`,
    [],
    (err, titles) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.render('admin/pending', { titles, admin: req.session });
    }
  );
});

// GET /admin/reports - Rapoarte
router.get('/reports', requireAdmin, (req, res) => {
  db.all(
    `SELECT r.*, at.title, at.votes, v.video_id 
     FROM reports r
     JOIN alternative_titles at ON r.alternative_title_id = at.id
     JOIN videos v ON at.video_id = v.id
     ORDER BY r.created_at DESC`,
    [],
    (err, reports) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.render('admin/reports', { reports, admin: req.session });
    }
  );
});

// POST /admin/videos/:id/approve - Aprobă un titlu
router.post('/videos/:id/approve', requireAdmin, (req, res) => {
  const { id } = req.params;
  
  db.run(
    "UPDATE alternative_titles SET status = 'approved', is_approved = 1 WHERE id = ?",
    [id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true, message: 'Titlu aprobat' });
    }
  );
});

// POST /admin/videos/:id/reject - Respinge un titlu
router.post('/videos/:id/reject', requireAdmin, (req, res) => {
  const { id } = req.params;
  
  db.run(
    "UPDATE alternative_titles SET status = 'rejected' WHERE id = ?",
    [id],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true, message: 'Titlu respins' });
    }
  );
});

// POST /admin/reports/:id/resolve - Rezolvă un raport
router.post('/reports/:id/resolve', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'approve' sau 'reject'
  
  if (action === 'reject') {
    db.run(
      "UPDATE alternative_titles SET status = 'rejected' WHERE id = (SELECT alternative_title_id FROM reports WHERE id = ?)",
      [id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        db.run('DELETE FROM reports WHERE id = ?', [id], (err) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          res.json({ success: true, message: 'Raport rezolvat - titlu respins' });
        });
      }
    );
  } else {
    db.run('DELETE FROM reports WHERE id = ?', [id], (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ success: true, message: 'Raport rezolvat - ignorat' });
    });
  }
});

// GET /admin/all-videos - Toate videoclipurile
router.get('/all-videos', requireAdmin, (req, res) => {
  db.all(
    `SELECT v.*, 
            (SELECT COUNT(*) FROM alternative_titles WHERE video_id = v.id) as alt_count
     FROM videos v 
     ORDER BY v.views_count DESC`,
    [],
    (err, videos) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.render('admin/videos', { videos, admin: req.session });
    }
  );
});

module.exports = router;
