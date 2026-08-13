const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Meeting = require('../models/Meeting');
const ActionItem = require('../models/ActionItem');
const openaiService = require('../services/openaiService');
const pdfService = require('../services/pdfService');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp3|mp4|mpeg|mpga|m4a|wav|webm|mov|avi|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    }
    cb(new Error('Format fișier nepermis. Formate acceptate: audio/video'));
  }
});

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
};

// GET / - Dashboard with all meetings
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const meetings = Meeting.findByUserId(req.session.userId);
    
    // Process each meeting to get action items
    const meetingsWithDetails = meetings.map(meeting => {
      let summary = null;
      let actionItems = [];
      
      if (meeting.action_items) {
        try {
          const parsed = JSON.parse(meeting.action_items);
          summary = meeting.summary ? JSON.parse(meeting.summary) : null;
          actionItems = parsed;
        } catch (e) {
          actionItems = [];
        }
      }
      
      return {
        ...meeting,
        summary_points: summary?.summary || [],
        action_items_list: actionItems
      };
    });

    res.render('dashboard', {
      user: req.session.user,
      meetings: meetingsWithDetails,
      success: req.query.success,
      error: req.query.error
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard', {
      user: req.session.user,
      meetings: [],
      error: 'A apărut o eroare la încărcarea dashboard-ului'
    });
  }
});

// POST /upload - Upload audio/video file
router.post('/upload', isAuthenticated, upload.single('meetingFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Niciun fișier încărcat' });
    }

    const { title } = req.body;
    
    // Create meeting record
    const result = Meeting.create(
      req.session.userId,
      title || req.file.originalname,
      req.file.originalname,
      req.file.path
    );

    // Start processing in background
    processMeeting(result.lastInsertRowid, req.file.path);

    res.json({
      success: true,
      meetingId: result.lastInsertRowid,
      message: 'Fișier încărcat cu succes. Procesarea a început.'
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Background processing function
async function processMeeting(meetingId, filePath) {
  try {
    console.log(`Processing meeting ${meetingId}...`);
    
    // Update status to processing
    Meeting.updateStatus(meetingId, 'processing');

    // Step 1: Transcribe audio
    console.log(`Transcribing meeting ${meetingId}...`);
    const transcription = await openaiService.transcribeAudio(filePath);
    Meeting.updateTranscription(meetingId, transcription);

    // Step 2: Generate summary
    console.log(`Generating summary for meeting ${meetingId}...`);
    const summaryData = await openaiService.generateSummary(transcription);
    
    // Save summary and action items as JSON
    Meeting.updateSummary(
      meetingId,
      JSON.stringify(summaryData),
      JSON.stringify(summaryData.actionItems || [])
    );

    // Step 3: Save individual action items
    if (summaryData.actionItems && Array.isArray(summaryData.actionItems)) {
      summaryData.actionItems.forEach(item => {
        ActionItem.create(meetingId, item);
      });
    }

    console.log(`Meeting ${meetingId} processed successfully`);

  } catch (error) {
    console.error(`Error processing meeting ${meetingId}:`, error);
    Meeting.updateStatus(meetingId, 'failed');
  }
}

// GET /meeting/:id - View single meeting details
router.get('/meeting/:id', isAuthenticated, async (req, res) => {
  try {
    const meeting = Meeting.findById(req.params.id);
    
    if (!meeting) {
      return res.status(404).render('error', { message: 'Întâlnirea nu a fost găsită' });
    }

    if (meeting.user_id !== req.session.userId) {
      return res.status(403).render('error', { message: 'Acces interzis' });
    }

    // Parse summary and action items
    let summaryPoints = [];
    let actionItems = [];
    
    if (meeting.summary) {
      try {
        const parsed = JSON.parse(meeting.summary);
        summaryPoints = parsed.summary || [];
      } catch (e) {}
    }

    if (meeting.action_items) {
      try {
        actionItems = JSON.parse(meeting.action_items);
      } catch (e) {}
    }

    // Get action items from database
    const dbActionItems = ActionItem.findByMeetingId(meeting.id);

    res.render('meeting-detail', {
      meeting: {
        ...meeting,
        summary_points: summaryPoints,
        action_items_list: actionItems,
        db_action_items: dbActionItems
      },
      user: req.session.user
    });

  } catch (error) {
    console.error('Meeting detail error:', error);
    res.render('error', { message: 'A apărut o eroare' });
  }
});

// POST /meeting/:id/export-pdf - Export to PDF
router.post('/meeting/:id/export-pdf', isAuthenticated, async (req, res) => {
  try {
    const meeting = Meeting.findById(req.params.id);
    
    if (!meeting || meeting.user_id !== req.session.userId) {
      return res.status(404).send('Întâlnirea nu a fost găsită');
    }

    // Parse data
    let summaryPoints = [];
    let actionItems = [];
    
    if (meeting.summary) {
      try {
        const parsed = JSON.parse(meeting.summary);
        summaryPoints = parsed.summary || [];
      } catch (e) {}
    }

    if (meeting.action_items) {
      try {
        actionItems = JSON.parse(meeting.action_items);
      } catch (e) {}
    }

    // Stream PDF directly
    pdfService.streamPDF(res, {
      title: meeting.title,
      summary: summaryPoints,
      actionItems: actionItems
    });

  } catch (error) {
    console.error('PDF export error:', error);
    res.status(500).send('Eroare la generarea PDF');
  }
});

// POST /meeting/:id/export-notion - Export to Notion
router.post('/meeting/:id/export-notion', isAuthenticated, async (req, res) => {
  try {
    const meeting = Meeting.findById(req.params.id);
    
    if (!meeting || meeting.user_id !== req.session.userId) {
      return res.status(404).json({ error: 'Întâlnirea nu a fost găsită' });
    }

    // Parse data
    let summaryPoints = [];
    let actionItems = [];
    
    if (meeting.summary) {
      try {
        const parsed = JSON.parse(meeting.summary);
        summaryPoints = parsed.summary || [];
      } catch (e) {}
    }

    if (meeting.action_items) {
      try {
        actionItems = JSON.parse(meeting.action_items);
      } catch (e) {}
    }

    // Export to Notion
    await openaiService.exportToNotion({
      title: meeting.title,
      summary: summaryPoints,
      actionItems: actionItems
    });

    res.json({ success: true, message: 'Exportat în Notion cu succes!' });

  } catch (error) {
    console.error('Notion export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /action-item/:id/toggle - Toggle action item completion
router.post('/action-item/:id/toggle', isAuthenticated, async (req, res) => {
  try {
    const actionItem = ActionItem.findByMeetingId(req.params.id);
    
    if (!actionItem || actionItem.length === 0) {
      return res.status(404).json({ error: 'Sarcina nu a fost găsită' });
    }

    const item = actionItem[0];
    
    if (item.completed) {
      ActionItem.markAsIncomplete(req.params.id);
    } else {
      ActionItem.markAsCompleted(req.params.id);
    }

    res.json({ success: true });

  } catch (error) {
    console.error('Toggle action item error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /meeting/:id - Delete meeting
router.delete('/meeting/:id', isAuthenticated, async (req, res) => {
  try {
    const meeting = Meeting.findById(req.params.id);
    
    if (!meeting || meeting.user_id !== req.session.userId) {
      return res.status(404).json({ error: 'Întâlnirea nu a fost găsită' });
    }

    // Delete associated files
    if (meeting.file_path && fs.existsSync(meeting.file_path)) {
      fs.unlinkSync(meeting.file_path);
    }

    // Delete action items
    ActionItem.deleteByMeetingId(req.params.id);

    // Delete meeting
    Meeting.delete(req.params.id);

    res.json({ success: true, message: 'Întâlnire ștearsă cu succes' });

  } catch (error) {
    console.error('Delete meeting error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
