const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const logger = require('../config/logger');
const aiService = require('../services/ai-service');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/pdfs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// Upload PDF
router.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId || !req.file) {
      return res.status(400).json({ error: 'User ID and PDF file are required' });
    }

    const id = uuidv4();
    const dbInstance = db.getDb();
    
    // Extract text from PDF (simplified - in production use pdf-parse or similar)
    const textContent = await extractTextFromPDF(req.file.path);
    
    const stmt = dbInstance.prepare(`
      INSERT INTO pdf_documents 
      (id, user_id, filename, file_path, file_size, text_content)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      userId,
      req.file.originalname,
      req.file.path,
      req.file.size,
      textContent
    );
    
    res.json({ 
      id, 
      filename: req.file.originalname,
      size: req.file.size,
      message: 'PDF uploaded successfully'
    });
  } catch (error) {
    logger.error('Error uploading PDF:', error);
    res.status(500).json({ error: 'Failed to upload PDF' });
  }
});

// Get all PDFs for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      SELECT id, filename, file_size, uploaded_at 
      FROM pdf_documents 
      WHERE user_id = ? 
      ORDER BY uploaded_at DESC
    `);
    
    const documents = stmt.all(userId);
    
    res.json({ documents });
  } catch (error) {
    logger.error('Error fetching PDFs:', error);
    res.status(500).json({ error: 'Failed to fetch PDFs' });
  }
});

// Get PDF content
router.get('/:id/content', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const dbInstance = db.getDb();
    const stmt = dbInstance.prepare('SELECT * FROM pdf_documents WHERE id = ? AND user_id = ?');
    const document = stmt.get(id, userId);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    res.json({ 
      document: {
        id: document.id,
        filename: document.filename,
        file_size: document.file_size,
        uploaded_at: document.uploaded_at,
        content: document.text_content
      }
    });
  } catch (error) {
    logger.error('Error fetching PDF content:', error);
    res.status(500).json({ error: 'Failed to fetch PDF content' });
  }
});

// Chat with PDF
router.post('/:id/chat', async (req, res) => {
  try {
    const { id } = req.params;
    const { question, userId } = req.body;
    
    if (!question || !userId) {
      return res.status(400).json({ error: 'Question and user ID are required' });
    }

    const dbInstance = db.getDb();
    const docStmt = dbInstance.prepare('SELECT * FROM pdf_documents WHERE id = ? AND user_id = ?');
    const document = docStmt.get(id, userId);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Get answer from AI
    const answer = await aiService.chatWithPDF(document.text_content, question);
    
    // Save chat history
    const chatId = uuidv4();
    const chatStmt = dbInstance.prepare(`
      INSERT INTO chat_history (id, user_id, document_id, role, content)
      VALUES (?, ?, ?, 'user', ?)
    `);
    chatStmt.run(chatId, userId, id, question);
    
    const answerId = uuidv4();
    const answerStmt = dbInstance.prepare(`
      INSERT INTO chat_history (id, user_id, document_id, role, content)
      VALUES (?, ?, ?, 'assistant', ?)
    `);
    answerStmt.run(answerId, userId, id, answer);
    
    res.json({ answer });
  } catch (error) {
    logger.error('Error chatting with PDF:', error);
    res.status(500).json({ error: 'Failed to process question' });
  }
});

// Get chat history for a PDF
router.get('/:id/chat-history', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const dbInstance = db.getDb();
    const stmt = dbInstance.prepare(`
      SELECT * FROM chat_history 
      WHERE document_id = ? AND user_id = ?
      ORDER BY created_at ASC
    `);
    
    const messages = stmt.all(id, userId);
    
    res.json({ messages });
  } catch (error) {
    logger.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// Delete PDF
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const dbInstance = db.getDb();
    
    // Get file path first
    const docStmt = dbInstance.prepare('SELECT file_path FROM pdf_documents WHERE id = ? AND user_id = ?');
    const document = docStmt.get(id, userId);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Delete file
    if (fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }
    
    // Delete from database
    const deleteStmt = dbInstance.prepare('DELETE FROM pdf_documents WHERE id = ? AND user_id = ?');
    deleteStmt.run(id, userId);
    
    res.json({ message: 'PDF deleted' });
  } catch (error) {
    logger.error('Error deleting PDF:', error);
    res.status(500).json({ error: 'Failed to delete PDF' });
  }
});

// Helper function to extract text from PDF
async function extractTextFromPDF(filePath) {
  // Simplified implementation - in production use pdf-parse or similar library
  return 'PDF content extracted successfully. This is placeholder text for the PDF content.';
}

module.exports = router;
