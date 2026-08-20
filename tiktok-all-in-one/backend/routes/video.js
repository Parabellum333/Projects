const express = require('express');
const router = express.Router();
const db = require('../models/database');
const multer = require('multer');
const path = require('path');
const VideoProcessorService = require('../services/video-processor');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'backend/uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB limit
});

// Upload video for processing
router.post('/upload', upload.single('video'), async (req, res) => {
  try {
    const database = db.getDb();
    const { clipDuration = 60, subtitlesEnabled = true } = req.body;
    
    const result = database.prepare(`
      INSERT INTO video_projects (
        user_id, original_video_path, status, subtitles_enabled,
        clip_duration, progress
      ) VALUES (?, ?, 'pending', ?, ?, 0)
    `).run(
      req.user.id,
      req.file.path,
      subtitlesEnabled === 'true' ? 1 : 0,
      parseInt(clipDuration)
    );
    
    res.json({
      success: true,
      message: 'Video uploaded successfully',
      projectId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all video projects
router.get('/projects', async (req, res) => {
  try {
    const database = db.getDb();
    const projects = database.prepare(`
      SELECT * FROM video_projects
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user.id);
    
    res.json({ success: true, data: projects });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get project details with clips
router.get('/projects/:id', async (req, res) => {
  try {
    const database = db.getDb();
    const project = database.prepare(
      'SELECT * FROM video_projects WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.user.id);
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    const clips = database.prepare(
      'SELECT * FROM video_clips WHERE project_id = ?'
    ).all(req.params.id);
    
    res.json({ success: true, data: { project, clips } });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Process video (generate clips)
router.post('/projects/:id/process', async (req, res) => {
  try {
    const database = db.getDb();
    const project = database.prepare(
      'SELECT * FROM video_projects WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.user.id);
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    // Update status to processing
    database.prepare(`
      UPDATE video_projects SET status = 'processing', progress = 0
      WHERE id = ?
    `).run(req.params.id);
    
    // Start processing in background
    VideoProcessorService.processVideo(project);
    
    res.json({
      success: true,
      message: 'Video processing started'
    });
  } catch (error) {
    console.error('Error starting video processing:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download clip
router.get('/clips/:id/download', async (req, res) => {
  try {
    const database = db.getDb();
    const clip = database.prepare(
      'SELECT * FROM video_clips WHERE id = ?'
    ).get(req.params.id);
    
    if (!clip || !clip.clip_path) {
      return res.status(404).json({ success: false, error: 'Clip not found' });
    }
    
    res.download(clip.clip_path, `clip-${clip.id}.mp4`);
  } catch (error) {
    console.error('Error downloading clip:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete project
router.delete('/projects/:id', async (req, res) => {
  try {
    const database = db.getDb();
    
    // Delete clips first
    database.prepare('DELETE FROM video_clips WHERE project_id = ?').run(req.params.id);
    database.prepare('DELETE FROM video_projects WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    
    res.json({ success: true, message: 'Project deleted' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
