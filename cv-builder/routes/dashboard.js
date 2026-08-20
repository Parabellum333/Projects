const express = require('express');
const router = express.Router();
const db = require('../database/init');

// Middleware pentru verificare autentificare
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
};

// Dashboard principal
router.get('/', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  
  // Obține statistici și istoric
  const queries = [
    // Număr total de CV-uri
    new Promise((resolve) => {
      db.get('SELECT COUNT(*) as count FROM cvs WHERE user_id = ?', [userId], (err, row) => {
        resolve(err ? 0 : row.count);
      });
    }),
    // Număr total de scrisori
    new Promise((resolve) => {
      db.get('SELECT COUNT(*) as count FROM cover_letters WHERE user_id = ?', [userId], (err, row) => {
        resolve(err ? 0 : row.count);
      });
    }),
    // Ultimele proiecte
    new Promise((resolve) => {
      db.all(`
        SELECT p.*, 
               c.optimized_content as cv_content,
               cl.content as cover_letter_content
        FROM projects p
        LEFT JOIN cvs c ON p.cv_id = c.id
        LEFT JOIN cover_letters cl ON p.cover_letter_id = cl.id
        WHERE p.user_id = ?
        ORDER BY p.updated_at DESC
        LIMIT 10
      `, [userId], (err, rows) => {
        resolve(err ? [] : rows);
      });
    }),
    // Ultimele CV-uri
    new Promise((resolve) => {
      db.all(`
        SELECT id, original_content, optimized_content, job_description, keywords, created_at
        FROM cvs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 5
      `, [userId], (err, rows) => {
        resolve(err ? [] : rows);
      });
    }),
    // Ultimele scrisori
    new Promise((resolve) => {
      db.all(`
        SELECT id, content, company_name, position, created_at
        FROM cover_letters
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 5
      `, [userId], (err, rows) => {
        resolve(err ? [] : rows);
      });
    })
  ];

  Promise.all(queries).then(([totalCVs, totalCoverLetters, recentProjects, recentCVs, recentCoverLetters]) => {
    res.render('dashboard/index', {
      totalCVs,
      totalCoverLetters,
      recentProjects,
      recentCVs,
      recentCoverLetters,
      userEmail: req.session.userEmail
    });
  }).catch(err => {
    console.error('Eroare la încărcarea dashboard:', err);
    res.render('dashboard/index', {
      totalCVs: 0,
      totalCoverLetters: 0,
      recentProjects: [],
      recentCVs: [],
      recentCoverLetters: [],
      userEmail: req.session.userEmail,
      error: 'Eroare la încărcarea datelor'
    });
  });
});

// Istoric complet
router.get('/history', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  
  db.all(`
    SELECT p.*, 
           c.optimized_content as cv_content,
           cl.content as cover_letter_content,
           cl.company_name,
           cl.position
    FROM projects p
    LEFT JOIN cvs c ON p.cv_id = c.id
    LEFT JOIN cover_letters cl ON p.cover_letter_id = cl.id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
  `, [userId], (err, projects) => {
    if (err) {
      console.error('Eroare la preluarea istoricului:', err);
      projects = [];
    }
    res.render('dashboard/history', { projects });
  });
});

// Detalii proiect
router.get('/project/:id', isAuthenticated, (req, res) => {
  const projectId = req.params.id;
  const userId = req.session.userId;
  
  db.get(`
    SELECT p.*, 
           c.original_content,
           c.optimized_content,
           c.job_description,
           c.keywords,
           cl.content as cover_letter_content,
           cl.company_name,
           cl.position
    FROM projects p
    LEFT JOIN cvs c ON p.cv_id = c.id
    LEFT JOIN cover_letters cl ON p.cover_letter_id = cl.id
    WHERE p.id = ? AND p.user_id = ?
  `, [projectId, userId], (err, project) => {
    if (err || !project) {
      return res.status(404).render('error', { message: 'Proiectul nu a fost găsit' });
    }
    res.render('dashboard/project-detail', { project });
  });
});

// Ștergere proiect
router.delete('/project/:id', isAuthenticated, (req, res) => {
  const projectId = req.params.id;
  const userId = req.session.userId;
  
  db.run('DELETE FROM projects WHERE id = ? AND user_id = ?', [projectId, userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Eroare la ștergere' });
    }
    res.json({ success: true });
  });
});

module.exports = router;
