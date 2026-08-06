const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const VideoModel = require('../models/video');
const clipGenerator = require('../services/clipGenerator');
const videoProcessor = require('../services/videoProcessor');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only video files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 500 * 1024 * 1024 // 500MB default
  }
});

/**
 * Upload a video file
 */
router.post('/upload', upload.single('video'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    // Process uploaded file
    const { videoId, path: filePath } = await clipGenerator.processUploadedFile(
      req.file.path,
      req.file.originalname
    );

    // Get video duration
    const duration = await videoProcessor.getVideoDuration(filePath);

    // Create video record
    const video = VideoModel.create({
      title: req.body.title || req.file.originalname,
      description: req.body.description || '',
      source_url: null,
      source_type: 'upload',
      file_path: filePath,
      duration: Math.round(duration),
      status: 'ready'
    });

    res.json({
      success: true,
      message: 'Video uploaded successfully',
      video: {
        id: video.id,
        title: video.title,
        duration: video.duration,
        status: video.status
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Download video from YouTube
 */
router.post('/youtube', async (req, res, next) => {
  try {
    const { url, title } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'YouTube URL is required' });
    }

    // Validate YouTube URL
    if (!ytdl.validateURL(url)) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    // Download video
    const { videoId, path: filePath } = await clipGenerator.downloadYouTubeVideo(url, title);

    // Get video duration
    const duration = await videoProcessor.getVideoDuration(filePath);

    // Create video record
    const video = VideoModel.create({
      title: title || `YouTube Video ${videoId}`,
      description: `Downloaded from: ${url}`,
      source_url: url,
      source_type: 'youtube',
      file_path: filePath,
      duration: Math.round(duration),
      status: 'ready'
    });

    res.json({
      success: true,
      message: 'YouTube video downloaded successfully',
      video: {
        id: video.id,
        title: video.title,
        duration: video.duration,
        source_url: url,
        status: video.status
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get all videos
 */
router.get('/', (req, res, next) => {
  try {
    const videos = VideoModel.findAll();
    res.json({
      success: true,
      videos: videos.map(v => ({
        id: v.id,
        title: v.title,
        duration: v.duration,
        source_type: v.source_type,
        source_url: v.source_url,
        status: v.status,
        created_at: v.created_at
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get video by ID
 */
router.get('/:id', (req, res, next) => {
  try {
    const video = VideoModel.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json({
      success: true,
      video: {
        id: video.id,
        title: video.title,
        description: video.description,
        duration: video.duration,
        source_type: video.source_type,
        source_url: video.source_url,
        status: video.status,
        created_at: video.created_at,
        updated_at: video.updated_at
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete video
 */
router.delete('/:id', async (req, res, next) => {
  try {
    await clipGenerator.deleteVideo(req.params.id);
    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
