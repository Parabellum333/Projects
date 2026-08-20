const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const PDFService = require('../services/PDFService');
const AIService = require('../services/AIService');
const Document = require('../models/Document');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Doar fișierele PDF sunt acceptate'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

// GET - Dashboard with document history
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    
    const documents = Document.getAll(limit, offset);
    const count = Document.getCount();
    const totalPages = Math.ceil(count.count / limit);
    
    res.render('pages/dashboard', {
      documents,
      currentPage: page,
      totalPages,
      totalDocuments: count.count
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('pages/dashboard', {
      documents: [],
      currentPage: 1,
      totalPages: 0,
      totalDocuments: 0,
      error: 'Eroare la încărcarea documentelor'
    });
  }
});

// GET - Upload page
router.get('/upload', (req, res) => {
  res.render('pages/upload', { error: null, success: null });
});

// POST - Upload and process document
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.render('pages/upload', { 
        error: 'Vă rugăm să încărcați un fișier PDF', 
        success: null 
      });
    }

    const docId = uuidv4();
    const filePath = req.file.path;

    // Validate PDF
    const isValid = await PDFService.isValidPDF(filePath);
    if (!isValid) {
      fs.unlinkSync(filePath);
      return res.render('pages/upload', { 
        error: 'Fișierul nu este un PDF valid', 
        success: null 
      });
    }

    // Create document record
    Document.create(
      docId,
      req.file.filename,
      req.file.originalname,
      req.file.size
    );

    Document.logAction(docId, 'uploaded', `File: ${req.file.originalname}`);

    // Process document in background
    processDocument(docId, filePath);

    res.render('pages/upload', { 
      error: null, 
      success: 'Documentul a fost încărcat și este în procesare. Veți fi redirecționat către dashboard.',
      documentId: docId
    });

    // Redirect to document view after processing
    setTimeout(() => {
      res.redirect(`/documents/${docId}`);
    }, 3000);

  } catch (error) {
    console.error('Error uploading document:', error);
    res.render('pages/upload', { 
      error: error.message || 'Eroare la încărcarea documentului', 
      success: null 
    });
  }
});

// Background processing function
async function processDocument(docId, filePath) {
  try {
    Document.updateStatus(docId, 'processing');
    Document.logAction(docId, 'processing_started', 'Extracting text from PDF');

    // Extract text from PDF
    const text = await PDFService.extractText(filePath);
    Document.logAction(docId, 'text_extracted', `Extracted ${text.length} characters`);

    // Generate summary using AI
    Document.logAction(docId, 'ai_processing', 'Generating summary with OpenAI');
    const result = await AIService.generateSummary(text);

    // Update document with results
    Document.updateSummary(
      docId,
      JSON.stringify(result.keyClauses),
      result.simpleSummary,
      JSON.stringify(result.keyClauses)
    );

    Document.logAction(docId, 'completed', 'Document processing completed successfully');

    // Optionally delete the uploaded file after processing
    // fs.unlinkSync(filePath);

  } catch (error) {
    console.error('Error processing document:', error);
    Document.updateStatus(docId, 'failed');
    Document.logAction(docId, 'failed', error.message);
  }
}

// GET - View single document
router.get('/:id', async (req, res) => {
  try {
    const document = Document.getById(req.params.id);
    
    if (!document) {
      return res.status(404).render('pages/error', { 
        message: 'Documentul nu a fost găsit' 
      });
    }

    let summary = null;
    let keyClauses = null;

    if (document.simple_language_summary) {
      summary = document.simple_language_summary;
    }

    if (document.key_clauses) {
      try {
        keyClauses = JSON.parse(document.key_clauses);
      } catch (e) {
        keyClauses = document.key_clauses;
      }
    }

    const processingLog = Document.getProcessingLog(req.params.id);

    res.render('pages/document', {
      document,
      summary,
      keyClauses,
      processingLog
    });
  } catch (error) {
    console.error('Error viewing document:', error);
    res.status(500).render('pages/error', { 
      message: 'Eroare la afișarea documentului' 
    });
  }
});

// DELETE - Delete document
router.delete('/:id', async (req, res) => {
  try {
    const document = Document.getById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete file if exists
    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', document.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    Document.delete(req.params.id);

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - API endpoint to check processing status
router.get('/:id/status', async (req, res) => {
  try {
    const document = Document.getById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json({
      id: document.id,
      status: document.status,
      hasSummary: !!document.simple_language_summary
    });
  } catch (error) {
    console.error('Error checking status:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
