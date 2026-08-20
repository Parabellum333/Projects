const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const ReelsEditorService = require('../services/reelsEditorService');
const AIService = require('../services/aiService');
const multer = require('multer');
const path = require('path');
const { requireAuth } = require('./dashboard');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'reels', String(req.session.user.id));
    const fs = require('fs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Reels projects list
router.get('/', requireAuth, (req, res) => {
  const projects = db.prepare(`
    SELECT * FROM reels_projects 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `).all(req.session.user.id);

  res.render('pages/reels/index', {
    title: 'Reels Editor',
    projects
  });
});

// New project form
router.get('/new', requireAuth, (req, res) => {
  res.render('pages/reels/new', {
    title: 'New Reel Project',
    project: null
  });
});

// Upload video and create project
router.post('/upload', requireAuth, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      req.flash('error', 'Please upload a video file');
      return res.redirect('/reels/new');
    }

    const { name } = req.body;
    const videoPath = `/uploads/reels/${req.session.user.id}/${req.file.filename}`;

    const result = db.prepare(`
      INSERT INTO reels_projects (user_id, name, source_video_url, status)
      VALUES (?, ?, ?, 'processing')
    `).run(req.session.user.id, name || 'Untitled Project', videoPath);

    req.flash('success', 'Video uploaded! Processing will begin shortly.');
    res.redirect(`/reels/${result.lastInsertRowid}`);
  } catch (error) {
    console.error('Error uploading video:', error.message);
    req.flash('error', 'Failed to upload video');
    res.redirect('/reels/new');
  }
});

// Project details
router.get('/:id', requireAuth, (req, res) => {
  const project = db.prepare('SELECT * FROM reels_projects WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
  
  if (!project) {
    req.flash('error', 'Project not found');
    return res.redirect('/reels');
  }

  res.render('pages/reels/show', {
    title: 'Edit Reel',
    project
  });
});

// Process reel with effects
router.post('/:id/process', requireAuth, async (req, res) => {
  try {
    const project = db.prepare('SELECT * FROM reels_projects WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const { trim_start, trim_end, effects, subtitles_json, music_url } = req.body;

    // Update project
    db.prepare(`
      UPDATE reels_projects 
      SET trim_start = ?, trim_end = ?, effects = ?, subtitles = ?, music_url = ?, status = 'processing', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      trim_start || null,
      trim_end || null,
      effects ? JSON.stringify(effects) : null,
      subtitles_json || null,
      music_url || null,
      req.params.id
    );

    // Process in background
    (async () => {
      try {
        const sourcePath = path.join(__dirname, '..', 'public', project.source_video_url);
        
        const result = await ReelsEditorService.processReel({
          sourceVideoUrl: sourcePath,
          trimStart: trim_start ? parseFloat(trim_start) : null,
          trimEnd: trim_end ? parseFloat(trim_end) : null,
          effects: effects ? JSON.parse(effects) : [],
          subtitles: subtitles_json ? JSON.parse(subtitles_json) : [],
          musicUrl: music_url
        }, String(req.session.user.id));

        if (result.success) {
          const outputPath = result.outputPath.replace(path.join(__dirname, '..', 'public'), '');
          
          db.prepare(`
            UPDATE reels_projects 
            SET output_video_url = ?, status = 'completed', progress = 100, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(outputPath, req.params.id);
        } else {
          db.prepare(`
            UPDATE reels_projects 
            SET status = 'failed', error_message = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(result.error, req.params.id);
        }
      } catch (error) {
        console.error('Background processing error:', error.message);
        db.prepare(`
          UPDATE reels_projects 
          SET status = 'failed', error_message = ?
          WHERE id = ?
        `).run(error.message, req.params.id);
      }
    })();

    res.json({ success: true, message: 'Processing started' });
  } catch (error) {
    console.error('Error processing reel:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate AI subtitles
router.post('/:id/generate-subtitles', requireAuth, async (req, res) => {
  try {
    // This would integrate with a speech-to-text service
    // For now, return placeholder
    res.json({ 
      success: true, 
      subtitles: [
        { start: 0, end: 3, text: 'Welcome to my reel!' },
        { start: 3, end: 6, text: 'Check out this amazing content' }
      ]
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete project
router.delete('/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM reels_projects WHERE id = ? AND user_id = ?').run(req.params.id, req.session.user.id);
    
    req.flash('success', 'Project deleted successfully!');
    res.redirect('/reels');
  } catch (error) {
    console.error('Error deleting project:', error.message);
    req.flash('error', 'Failed to delete project');
    res.redirect('/reels');
  }
});

module.exports = router;
