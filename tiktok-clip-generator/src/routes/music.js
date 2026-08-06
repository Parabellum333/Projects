const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const clipGenerator = require('../services/clipGenerator');

/**
 * Get available music tracks
 */
router.get('/', (req, res, next) => {
  try {
    const tracks = clipGenerator.getAvailableMusic();
    res.json({
      success: true,
      tracks
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Upload a new music track
 */
router.post('/upload', (req, res, next) => {
  // This would require multer configuration for audio files
  // For now, users should manually add files to music_library directory
  res.json({
    success: false,
    message: 'Please add music files manually to the music_library directory'
  });
});

/**
 * Delete a music track
 */
router.delete('/:trackId', (req, res, next) => {
  try {
    const musicDir = path.join(__dirname, '../../music_library');
    const trackPath = path.join(musicDir, req.params.trackId);

    if (!fs.existsSync(trackPath)) {
      return res.status(404).json({ error: 'Music track not found' });
    }

    fs.unlinkSync(trackPath);

    res.json({
      success: true,
      message: 'Music track deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
