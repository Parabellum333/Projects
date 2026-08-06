const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const postService = require('../services/postService');
const tiktokService = require('../services/tiktokService');
const emailService = require('../services/emailService');

// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/');
};

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../data/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      cb(null, true);
    } else {
      cb(new Error('Doar fișiere video sunt permise (MP4, MOV, AVI, MKV)'));
    }
  }
});

// Schedule post page
router.get('/', isAuthenticated, (req, res) => {
  const posts = postService.getAllPosts(req.user.id);
  res.render('pages/schedule', {
    title: 'Programare Postări',
    user: req.user,
    posts,
    success: null,
    error: null
  });
});

// Create scheduled post
router.post('/', isAuthenticated, upload.single('video'), async (req, res) => {
  try {
    const { description, hashtags, scheduledTime } = req.body;
    
    if (!req.file) {
      return res.render('pages/schedule', {
        title: 'Programare Postări',
        user: req.user,
        posts: postService.getAllPosts(req.user.id),
        success: null,
        error: 'Te rog încarcă un video'
      });
    }

    const post = postService.createPost(
      req.user.id,
      req.file.path,
      description,
      hashtags,
      scheduledTime
    );

    // Send confirmation email
    try {
      await emailService.sendPostScheduledNotification(req.user.email, {
        description,
        hashtags,
        scheduledTime
      });
    } catch (emailError) {
      console.error('Error sending email:', emailError);
    }

    const posts = postService.getAllPosts(req.user.id);
    res.render('pages/schedule', {
      title: 'Programare Postări',
      user: req.user,
      posts,
      success: 'Postarea a fost programată cu succes!',
      error: null
    });
  } catch (error) {
    console.error('Schedule post error:', error);
    res.render('pages/schedule', {
      title: 'Programare Postări',
      user: req.user,
      posts: postService.getAllPosts(req.user.id),
      success: null,
      error: 'Eroare la programarea postării: ' + error.message
    });
  }
});

// Preview post
router.post('/preview', isAuthenticated, upload.single('video'), (req, res) => {
  try {
    const { description, hashtags } = req.body;
    
    res.json({
      success: true,
      preview: {
        videoPath: req.file ? `/uploads/${req.file.filename}` : null,
        description,
        hashtags,
        characterCount: description.length,
        hashtagCount: hashtags ? hashtags.split(' ').length : 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete post
router.delete('/:id', isAuthenticated, (req, res) => {
  try {
    postService.deletePost(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Publish now (immediate post)
router.post('/:id/publish', isAuthenticated, async (req, res) => {
  try {
    const post = postService.getPostById(req.params.id);
    
    if (!post || post.user_id !== req.user.id) {
      return res.status(404).json({ success: false, error: 'Postare nu găsită' });
    }

    // Upload to TikTok
    const result = await tiktokService.uploadVideo(
      req.user.id,
      post.video_path,
      post.description,
      post.hashtags
    );

    // Update post status
    postService.updatePostStatus(post.id, 'published', result.data?.id);

    // Send notification email
    try {
      await emailService.sendPostPublishedNotification(req.user.email, {
        description: post.description,
        tiktokPostId: result.data?.id
      });
    } catch (emailError) {
      console.error('Error sending email:', emailError);
    }

    res.json({ success: true, tiktokPostId: result.data?.id });
  } catch (error) {
    console.error('Publish error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
