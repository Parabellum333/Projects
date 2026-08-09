const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/init');
const openaiService = require('../services/openaiService');
const exportService = require('../services/exportService');
const pdfService = require('../services/pdfService');

// Configurare multer pentru upload fișiere
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.txt', '.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext) || file.mimetype.startsWith('text/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Tip de fișier nepermis. Doar TXT și PDF sunt acceptate.'));
    }
  }
});

// Middleware pentru verificare autentificare
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
};

// Pagina principală CV Builder
router.get('/', isAuthenticated, async (req, res) => {
  try {
    // Obține ultimele CV-uri ale userului
    db.all('SELECT * FROM cvs WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [req.session.userId], (err, cvs) => {
      if (err) {
        console.error('Eroare la preluarea CV-urilor:', err);
        cvs = [];
      }
      res.render('cv/builder', { cvs, error: null, success: null });
    });
  } catch (error) {
    res.render('cv/builder', { cvs: [], error: 'Eroare la încărcarea paginii', success: null });
  }
});

// Procesare upload CV sau input text
router.post('/process-cv', isAuthenticated, upload.single('cvFile'), async (req, res) => {
  try {
    let cvContent = req.body.cvText || '';
    
    // Dacă s-a uploadat un fișier
    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      
      if (ext === '.pdf') {
        cvContent = await pdfService.extractTextFromPDF(req.file.buffer);
      } else if (req.file.mimetype.startsWith('text/')) {
        cvContent = req.file.buffer.toString('utf-8');
      } else {
        cvContent = req.file.buffer.toString('utf-8');
      }
    }

    if (!cvContent.trim()) {
      return res.status(400).json({ error: 'CV-ul nu poate fi gol' });
    }

    // Salvează CV-ul original în baza de date
    db.run(
      'INSERT INTO cvs (user_id, original_content) VALUES (?, ?)',
      [req.session.userId, cvContent],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Eroare la salvarea CV-ului' });
        }
        res.json({ 
          success: true, 
          cvId: this.lastID,
          content: cvContent 
        });
      }
    );
  } catch (error) {
    console.error('Eroare la procesarea CV-ului:', error);
    res.status(500).json({ error: error.message });
  }
});

// Extrage keyword-uri din job description
router.post('/extract-keywords', isAuthenticated, async (req, res) => {
  try {
    const { jobDescription } = req.body;
    
    if (!jobDescription || !jobDescription.trim()) {
      return res.status(400).json({ error: 'Descrierea jobului este necesară' });
    }

    const keywords = await openaiService.extractKeywords(jobDescription);
    
    res.json({ success: true, keywords });
  } catch (error) {
    console.error('Eroare la extragerea keyword-urilor:', error);
    res.status(500).json({ error: 'Eroare la procesarea cu OpenAI' });
  }
});

// Optimizează CV-ul
router.post('/optimize-cv', isAuthenticated, async (req, res) => {
  try {
    const { cvId, jobDescription, keywords } = req.body;
    
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'Date insuficiente pentru optimizare' });
    }

    // Preia CV-ul original
    db.get('SELECT * FROM cvs WHERE id = ? AND user_id = ?', [cvId, req.session.userId], async (err, cv) => {
      if (err || !cv) {
        return res.status(404).json({ error: 'CV-ul nu a fost găsit' });
      }

      const optimizedContent = await openaiService.optimizeCV(cv.original_content, keywords, jobDescription);

      // Actualizează CV-ul cu versiunea optimizată
      db.run(
        'UPDATE cvs SET optimized_content = ?, job_description = ?, keywords = ? WHERE id = ?',
        [optimizedContent, jobDescription, keywords, cvId],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Eroare la salvarea CV-ului optimizat' });
          }
          
          // Creează un project pentru istoric
          db.run(
            'INSERT INTO projects (user_id, title, cv_id) VALUES (?, ?, ?)',
            [req.session.userId, `CV Optimizat - ${new Date().toLocaleDateString()}`, cvId],
            function(err) {
              if (err) console.error('Eroare la crearea proiectului:', err);
            }
          );

          res.json({ success: true, optimizedContent, cvId });
        }
      );
    });
  } catch (error) {
    console.error('Eroare la optimizarea CV-ului:', error);
    res.status(500).json({ error: 'Eroare la optimizarea cu OpenAI' });
  }
});

// Generează scrisoare de intenție
router.post('/generate-cover-letter', isAuthenticated, async (req, res) => {
  try {
    const { cvId, jobDescription, companyName, position } = req.body;
    
    if (!cvId || !jobDescription) {
      return res.status(400).json({ error: 'Date insuficiente pentru generare' });
    }

    // Preia CV-ul (optimizat dacă există, altfel original)
    db.get('SELECT * FROM cvs WHERE id = ? AND user_id = ?', [cvId, req.session.userId], async (err, cv) => {
      if (err || !cv) {
        return res.status(404).json({ error: 'CV-ul nu a fost găsit' });
      }

      const cvContent = cv.optimized_content || cv.original_content;
      const coverLetterContent = await openaiService.generateCoverLetter(
        cvContent, 
        jobDescription, 
        companyName, 
        position
      );

      // Salvează scrisoarea de intenție
      db.run(
        'INSERT INTO cover_letters (user_id, cv_id, content, job_description, company_name, position) VALUES (?, ?, ?, ?, ?, ?)',
        [req.session.userId, cvId, coverLetterContent, jobDescription, companyName, position],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Eroare la salvarea scrisorii' });
          }

          const coverLetterId = this.lastID;

          // Actualizează sau creează project
          db.run(
            'UPDATE projects SET cover_letter_id = ?, updated_at = CURRENT_TIMESTAMP WHERE cv_id = ?',
            [coverLetterId, cvId],
            (err) => {
              if (err) console.error('Eroare la actualizarea proiectului:', err);
            }
          );

          res.json({ success: true, content: coverLetterContent, coverLetterId });
        }
      );
    });
  } catch (error) {
    console.error('Eroare la generarea scrisorii:', error);
    res.status(500).json({ error: 'Eroare la generarea cu OpenAI' });
  }
});

// Export PDF
router.get('/export-pdf/:type/:id', isAuthenticated, async (req, res) => {
  try {
    const { type, id } = req.params;
    const filename = `${type}_${id}_${Date.now()}.pdf`;
    const outputPath = path.join(__dirname, '../public/exports', filename);
    
    // Asigură-te că directorul exports există
    const exportsDir = path.join(__dirname, '../public/exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    let content;
    if (type === 'cv') {
      db.get('SELECT optimized_content FROM cvs WHERE id = ? AND user_id = ?', [id, req.session.userId], async (err, cv) => {
        if (err || !cv) {
          return res.status(404).send('CV-ul nu a fost găsit');
        }
        await exportService.generatePDF(cv.optimized_content || '', outputPath);
        res.download(outputPath, `CV_Optimizat_${Date.now()}.pdf`, () => {
          exportService.cleanupFile(outputPath);
        });
      });
    } else if (type === 'cover-letter') {
      db.get('SELECT content FROM cover_letters WHERE id = ? AND user_id = ?', [id, req.session.userId], async (err, cl) => {
        if (err || !cl) {
          return res.status(404).send('Scrisoarea nu a fost găsită');
        }
        await exportService.generateCoverLetterPDF(cl.content, outputPath);
        res.download(outputPath, `Scrisoare_Intentie_${Date.now()}.pdf`, () => {
          exportService.cleanupFile(outputPath);
        });
      });
    } else {
      res.status(400).send('Tip invalid');
    }
  } catch (error) {
    console.error('Eroare la export PDF:', error);
    res.status(500).send('Eroare la generarea PDF');
  }
});

// Export DOCX
router.get('/export-docx/:type/:id', isAuthenticated, async (req, res) => {
  try {
    const { type, id } = req.params;
    const filename = `${type}_${id}_${Date.now()}.docx`;
    const outputPath = path.join(__dirname, '../public/exports', filename);
    
    const exportsDir = path.join(__dirname, '../public/exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    let content;
    if (type === 'cv') {
      db.get('SELECT optimized_content FROM cvs WHERE id = ? AND user_id = ?', [id, req.session.userId], async (err, cv) => {
        if (err || !cv) {
          return res.status(404).send('CV-ul nu a fost găsit');
        }
        await exportService.generateDOCX(cv.optimized_content || '', outputPath);
        res.download(outputPath, `CV_Optimizat_${Date.now()}.docx`, () => {
          exportService.cleanupFile(outputPath);
        });
      });
    } else if (type === 'cover-letter') {
      db.get('SELECT content FROM cover_letters WHERE id = ? AND user_id = ?', [id, req.session.userId], async (err, cl) => {
        if (err || !cl) {
          return res.status(404).send('Scrisoarea nu a fost găsită');
        }
        await exportService.generateCoverLetterDOCX(cl.content, outputPath);
        res.download(outputPath, `Scrisoare_Intentie_${Date.now()}.docx`, () => {
          exportService.cleanupFile(outputPath);
        });
      });
    } else {
      res.status(400).send('Tip invalid');
    }
  } catch (error) {
    console.error('Eroare la export DOCX:', error);
    res.status(500).send('Eroare la generarea DOCX');
  }
});

module.exports = router;
