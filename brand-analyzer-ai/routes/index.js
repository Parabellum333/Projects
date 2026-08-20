const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Brand = require('../models/Brand');
const Analysis = require('../models/Analysis');
const webScraper = require('../services/webScraper');
const openaiService = require('../services/openaiService');

// Configurare multer pentru upload fișiere
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|md/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype.replace('/', ''));
    
    if (extname || mimetype || file.mimetype.includes('text') || file.mimetype.includes('pdf')) {
      return cb(null, true);
    }
    cb(new Error('Tip de fișier nepermis'));
  }
});

// Pagina principală - Dashboard
router.get('/', async (req, res) => {
  try {
    Brand.getAll((err, brands) => {
      if (err) {
        console.error(err);
        brands = [];
      }
      res.render('index', { 
        title: 'Brand Analyzer AI',
        brands,
        error: null,
        success: null
      });
    });
  } catch (error) {
    res.render('index', { 
      title: 'Brand Analyzer AI',
      brands: [],
      error: error.message,
      success: null
    });
  }
});

// Formular creare brand nou
router.get('/new', (req, res) => {
  res.render('brand-form', {
    title: 'Adaugă Brand Nou',
    brand: null,
    error: null
  });
});

// Procesare creare brand
router.post('/brands', upload.array('files', 10), async (req, res) => {
  try {
    const { name, websiteUrl, socialLinks } = req.body;
    
    // Parse social links din textarea
    const socialLinksArray = socialLinks 
      ? socialLinks.split('\n').filter(link => link.trim() !== '')
      : [];

    // Creare brand în baza de date
    Brand.create(name, websiteUrl, socialLinksArray, async (err, brand) => {
      if (err) {
        return res.render('brand-form', {
          title: 'Adaugă Brand Nou',
          brand: { name, websiteUrl, socialLinks },
          error: err.message
        });
      }

      // Salvare fișiere uploadate
      const filesData = [];
      if (req.files && req.files.length > 0) {
        const db = require('../models/database');
        for (const file of req.files) {
          filesData.push({
            filename: file.filename,
            filepath: file.path,
            filetype: file.mimetype
          });

          // Inserare în tabela files
          db.run(
            `INSERT INTO files (brand_id, filename, filepath, filetype) VALUES (?, ?, ?, ?)`,
            [brand.id, file.filename, file.path, file.mimetype]
          );
        }
      }

      // Scraping website și social media
      let websiteContent = '';
      let socialContent = '';

      if (websiteUrl) {
        const websiteData = await webScraper.scrapeWebsite(websiteUrl);
        if (websiteData.success) {
          websiteContent = `${websiteData.title}\n${websiteData.metaDescription}\n${websiteData.content}`;
        }
      }

      // Scraping social media
      for (const socialLink of socialLinksArray) {
        const socialData = await webScraper.scrapeSocialMedia(socialLink);
        if (socialData.success) {
          socialContent += `\n[${socialData.platform}] ${socialData.content}`;
        }
      }

      // Citire conținut fișiere
      let filesTextContent = '';
      for (const file of req.files || []) {
        if (file.mimetype.includes('text') || file.mimetype === 'text/plain' || 
            file.originalname.endsWith('.txt') || file.originalname.endsWith('.md')) {
          const content = fs.readFileSync(file.path, 'utf8');
          filesTextContent += `\n--- Fișier: ${file.originalname} ---\n${content}`;
        }
      }

      // Creare analiză inițială
      Analysis.create(brand.id, websiteContent, socialContent, filesData, (err, analysis) => {
        if (err) {
          console.error('Eroare la crearea analizei:', err);
        }
        
        // Redirecționare către pagina de analiză
        res.redirect(`/analyze/${brand.id}`);
      });
    });
  } catch (error) {
    console.error('Eroare la procesarea brandului:', error);
    res.render('brand-form', {
      title: 'Adaugă Brand Nou',
      brand: req.body,
      error: error.message
    });
  }
});

// Pagina de analiză AI
router.get('/analyze/:id', async (req, res) => {
  try {
    const brandId = req.params.id;
    
    Brand.getById(brandId, async (err, brand) => {
      if (err || !brand) {
        return res.status(404).render('error', {
          title: 'Eroare',
          message: 'Brand-ul nu a fost găsit'
        });
      }

      // Verificăm dacă există deja o analiză
      Analysis.getByBrandId(brandId, async (err, analysis) => {
        let analysisData = null;
        
        if (!analysis) {
          // Creare analiză nouă
          analysisData = await openaiService.fullBrandAnalysis('', '', '');
        } else {
          // Încercăm să parsăm datele existente
          try {
            analysisData = {
              brandAnalysis: analysis.tone ? JSON.parse(analysis.llm_recommendations || '{}') : null,
              llmRecommendations: JSON.parse(analysis.llm_recommendations || '{}'),
              promptRecommendations: JSON.parse(analysis.prompt_recommendations || '{}'),
              productionPlan: JSON.parse(analysis.production_plan || '{}')
            };
          } catch (e) {
            analysisData = null;
          }
        }

        res.render('analysis', {
          title: 'Analiză Brand',
          brand,
          analysis: analysisData
        });
      });
    });
  } catch (error) {
    console.error('Eroare la analiză:', error);
    res.render('analysis', {
      title: 'Analiză Brand',
      brand: { id: req.params.id },
      analysis: null,
      error: error.message
    });
  }
});

// Endpoint API pentru analiză AI
router.post('/api/analyze/:id', async (req, res) => {
  try {
    const brandId = req.params.id;
    
    Brand.getById(brandId, async (err, brand) => {
      if (err || !brand) {
        return res.status(404).json({ error: 'Brand-ul nu a fost găsit' });
      }

      // Obținem conținutul existent din analyses
      Analysis.getByBrandId(brandId, async (err, analysis) => {
        let websiteContent = analysis?.website_content || '';
        let socialContent = analysis?.social_content || '';
        let filesData = analysis?.files_data || '[]';

        // Rulează analiza completă cu OpenAI
        const results = await openaiService.fullBrandAnalysis(
          websiteContent,
          socialContent,
          filesData
        );

        // Actualizăm analiza în baza de date
        if (analysis) {
          Analysis.updateRecommendations(
            analysis.id,
            results.llmRecommendations,
            results.promptRecommendations,
            results.productionPlan,
            (err) => {
              if (err) console.error('Eroare la actualizare:', err);
            }
          );
        }

        res.json({
          success: true,
          data: results
        });
      });
    });
  } catch (error) {
    console.error('Eroare la analiza AI:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Vizualizare detalii brand
router.get('/brands/:id', (req, res) => {
  const brandId = req.params.id;
  
  Brand.getById(brandId, (err, brand) => {
    if (err || !brand) {
      return res.status(404).render('error', {
        title: 'Eroare',
        message: 'Brand-ul nu a fost găsit'
      });
    }

    Analysis.getByBrandId(brandId, (err, analysis) => {
      const db = require('../models/database');
      db.all(`SELECT * FROM files WHERE brand_id = ?`, [brandId], (err, files) => {
        res.render('brand-detail', {
          title: brand.name,
          brand,
          analysis,
          files: files || []
        });
      });
    });
  });
});

// Ștergere brand
router.delete('/brands/:id', (req, res) => {
  const brandId = req.params.id;
  const db = require('../models/database');

  db.run(`DELETE FROM files WHERE brand_id = ?`, [brandId], (err) => {
    if (err) console.error(err);
    
    db.run(`DELETE FROM analyses WHERE brand_id = ?`, [brandId], (err) => {
      if (err) console.error(err);
      
      db.run(`DELETE FROM brands WHERE id = ?`, [brandId], (err) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({ success: true });
      });
    });
  });
});

module.exports = router;
