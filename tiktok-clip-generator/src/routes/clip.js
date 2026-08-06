const express = require('express');
const router = express.Router();

const ClipModel = require('../models/clip');
const VideoModel = require('../models/video');
const clipGenerator = require('../services/clipGenerator');

/**
 * Generate clips from a video
 */
router.post('/generate/:videoId', async (req, res, next) => {
  try {
    const { videoId } = req.params;
    const {
      clipCount = 5,
      minDuration = 15,
      maxDuration = 60,
      addMusic = true,
      musicTrack = null,
      effects = [],
      transition = 'fade'
    } = req.body;

    // Validate video exists
    const video = VideoModel.findById(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (video.status !== 'ready' && video.status !== 'completed') {
      return res.status(400).json({ 
        error: 'Video is not ready for processing',
        currentStatus: video.status 
      });
    }

    // Start clip generation (async)
    const generationPromise = clipGenerator.generateClips(videoId, {
      clipCount: parseInt(clipCount),
      minDuration: parseInt(minDuration),
      maxDuration: parseInt(maxDuration),
      addMusic,
      musicTrack,
      effects,
      transition
    });

    // Return immediate response with job info
    res.json({
      success: true,
      message: 'Clip generation started',
      video_id: videoId,
      options: {
        clipCount,
        minDuration,
        maxDuration,
        addMusic,
        musicTrack
      },
      note: 'Clips are being generated. Check status endpoint for progress.'
    });

    // Process in background
    generationPromise.catch(err => {
      console.error('Background clip generation failed:', err);
    });

  } catch (error) {
    next(error);
  }
});

/**
 * Get all clips
 */
router.get('/', (req, res, next) => {
  try {
    const clips = ClipModel.findAll();
    res.json({
      success: true,
      clips: clips.map(c => ({
        id: c.id,
        video_id: c.video_id,
        title: c.title,
        duration: c.duration,
        status: c.status,
        thumbnail_path: c.thumbnail_path,
        created_at: c.created_at,
        view_count: c.view_count
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get clips for a specific video
 */
router.get('/video/:videoId', (req, res, next) => {
  try {
    const clips = ClipModel.findByVideoId(req.params.videoId);
    res.json({
      success: true,
      clips: clips.map(c => ({
        id: c.id,
        video_id: c.video_id,
        title: c.title,
        start_time: c.start_time,
        end_time: c.end_time,
        duration: c.duration,
        transcription: c.transcription,
        status: c.status,
        file_path: c.file_path,
        thumbnail_path: c.thumbnail_path,
        music_track: c.music_track,
        created_at: c.created_at
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get clip by ID
 */
router.get('/:id', (req, res, next) => {
  try {
    const clip = ClipModel.findById(req.params.id);
    
    if (!clip) {
      return res.status(404).json({ error: 'Clip not found' });
    }

    res.json({
      success: true,
      clip: {
        id: clip.id,
        video_id: clip.video_id,
        title: clip.title,
        description: clip.description,
        start_time: clip.start_time,
        end_time: clip.end_time,
        duration: clip.duration,
        transcription: clip.transcription,
        captions: JSON.parse(clip.captions_json || '[]'),
        status: clip.status,
        file_path: clip.file_path,
        thumbnail_path: clip.thumbnail_path,
        music_track: clip.music_track,
        effects_applied: JSON.parse(clip.effects_applied || '[]'),
        view_count: clip.view_count,
        created_at: clip.created_at,
        updated_at: clip.updated_at
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Export/download clip
 */
router.get('/:id/download', async (req, res, next) => {
  try {
    const exportData = await clipGenerator.exportClip(req.params.id);
    res.json({
      success: true,
      clip: exportData
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete clip
 */
router.delete('/:id', (req, res, next) => {
  try {
    const clip = ClipModel.findById(req.params.id);
    
    if (!clip) {
      return res.status(404).json({ error: 'Clip not found' });
    }

    // Delete clip file
    const fs = require('fs');
    if (clip.file_path && fs.existsSync(clip.file_path)) {
      fs.unlinkSync(clip.file_path);
    }
    if (clip.thumbnail_path && fs.existsSync(clip.thumbnail_path)) {
      fs.unlinkSync(clip.thumbnail_path);
    }

    // Delete from database
    ClipModel.delete(req.params.id);

    res.json({
      success: true,
      message: 'Clip deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
