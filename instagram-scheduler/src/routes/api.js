const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const db = require('../models/database');
const instagramService = require('../services/instagramService');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Doar imaginile sunt permise (JPEG, PNG, GIF)'));
    }
  }
});

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
};

// POST /api/posts - Create a new scheduled post
router.post('/posts', isAuthenticated, upload.single('image'), async (req, res) => {
  try {
    const { caption, scheduledAt } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'Imaginea este obligatorie' });
    }

    if (!scheduledAt) {
      return res.status(400).json({ error: 'Data programării este obligatorie' });
    }

    // Validate scheduled date is in the future
    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return res.status(400).json({ error: 'Data programării trebuie să fie în viitor' });
    }

    // Get image URL (in production, this would be a CDN URL)
    const imageUrl = `${process.env.BASE_URL}/uploads/${req.file.filename}`;

    // Create post in database
    const result = db.createPost(
      req.session.userId,
      imageUrl,
      caption || '',
      scheduledDate.toISOString().split('.')[0]
    );

    res.json({
      success: true,
      message: 'Postare programată cu succes!',
      postId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating post:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la programarea postării' });
  }
});

// GET /api/posts - Get all posts for current user
router.get('/posts', isAuthenticated, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const posts = db.getPostsByUser(req.session.userId, limit, offset);

    res.json({
      success: true,
      posts: posts.map(post => ({
        ...post,
        scheduled_at: new Date(post.scheduled_at).toISOString(),
        created_at: new Date(post.created_at).toISOString()
      }))
    });
  } catch (error) {
    console.error('Error fetching posts:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la preluarea postărilor' });
  }
});

// GET /api/posts/:id - Get single post
router.get('/posts/:id', isAuthenticated, (req, res) => {
  try {
    const post = db.getPostById(req.params.id);
    
    if (!post || post.user_id !== req.session.userId) {
      return res.status(404).json({ error: 'Postarea nu a fost găsită' });
    }

    res.json({
      success: true,
      post: {
        ...post,
        scheduled_at: new Date(post.scheduled_at).toISOString(),
        created_at: new Date(post.created_at).toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching post:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la preluarea postării' });
  }
});

// DELETE /api/posts/:id - Delete a post
router.delete('/posts/:id', isAuthenticated, (req, res) => {
  try {
    const post = db.getPostById(req.params.id);
    
    if (!post || post.user_id !== req.session.userId) {
      return res.status(404).json({ error: 'Postarea nu a fost găsită' });
    }

    // Can only delete scheduled posts
    if (post.status === 'published') {
      return res.status(400).json({ error: 'Nu poți șterge o postare deja publicată' });
    }

    const stmt = db.db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?');
    stmt.run(req.params.id, req.session.userId);

    res.json({
      success: true,
      message: 'Postarea a fost ștearsă cu succes'
    });
  } catch (error) {
    console.error('Error deleting post:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la ștergerea postării' });
  }
});

// POST /api/stories - Create a new scheduled story
router.post('/stories', isAuthenticated, upload.single('image'), async (req, res) => {
  try {
    const { scheduledAt, stickers } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'Imaginea este obligatorie' });
    }

    if (!scheduledAt) {
      return res.status(400).json({ error: 'Data programării este obligatorie' });
    }

    // Validate scheduled date is in the future
    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return res.status(400).json({ error: 'Data programării trebuie să fie în viitor' });
    }

    // Parse stickers if provided
    let stickersData = [];
    if (stickers) {
      try {
        stickersData = JSON.parse(stickers);
      } catch (e) {
        stickersData = [];
      }
    }

    // Get image URL
    const imageUrl = `${process.env.BASE_URL}/uploads/${req.file.filename}`;

    // Create story in database
    const result = db.createStory(
      req.session.userId,
      imageUrl,
      stickersData,
      scheduledDate.toISOString().split('.')[0]
    );

    res.json({
      success: true,
      message: 'Poveste programată cu succes!',
      storyId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating story:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la programarea poveștii' });
  }
});

// GET /api/stories - Get all stories for current user
router.get('/stories', isAuthenticated, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const stories = db.getStoriesByUser(req.session.userId, limit, offset);

    res.json({
      success: true,
      stories: stories.map(story => ({
        ...story,
        scheduled_at: new Date(story.scheduled_at).toISOString(),
        created_at: new Date(story.created_at).toISOString(),
        stickers: story.stickers ? JSON.parse(story.stickers) : []
      }))
    });
  } catch (error) {
    console.error('Error fetching stories:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la preluarea poveștilor' });
  }
});

// DELETE /api/stories/:id - Delete a story
router.delete('/stories/:id', isAuthenticated, (req, res) => {
  try {
    const story = db.getStoryById(req.params.id);
    
    if (!story || story.user_id !== req.session.userId) {
      return res.status(404).json({ error: 'Povestea nu a fost găsită' });
    }

    // Can only delete scheduled stories
    if (story.status === 'published') {
      return res.status(400).json({ error: 'Nu poți șterge o poveste deja publicată' });
    }

    const stmt = db.db.prepare('DELETE FROM stories WHERE id = ? AND user_id = ?');
    stmt.run(req.params.id, req.session.userId);

    res.json({
      success: true,
      message: 'Povestea a fost ștearsă cu succes'
    });
  } catch (error) {
    console.error('Error deleting story:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la ștergerea poveștii' });
  }
});

// GET /api/dashboard/stats - Get dashboard statistics
router.get('/dashboard/stats', isAuthenticated, (req, res) => {
  try {
    const stats = db.getDashboardStats(req.session.userId);
    
    // Get recent Instagram media if connected
    let recentMedia = [];
    const user = db.getUserById(req.session.userId);
    if (user && user.access_token) {
      try {
        const media = await instagramService.getRecentMedia(6);
        recentMedia = media.data || [];
      } catch (error) {
        console.error('Error fetching recent media:', error.message);
      }
    }

    res.json({
      success: true,
      stats,
      recentMedia
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la preluarea statisticilor' });
  }
});

// GET /api/notifications - Get user notifications
router.get('/notifications', isAuthenticated, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const notifications = db.getNotificationsByUser(req.session.userId, limit);

    res.json({
      success: true,
      notifications: notifications.map(notif => ({
        ...notif,
        sent_at: new Date(notif.sent_at).toISOString()
      }))
    });
  } catch (error) {
    console.error('Error fetching notifications:', error.message);
    res.status(500).json({ error: 'A apărut o eroare la preluarea notificărilor' });
  }
});

module.exports = router;
