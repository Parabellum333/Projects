const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Trebuie să te autentifici pentru a accesa această pagină');
  res.redirect('/auth/login');
};

// GET /dashboard - Main dashboard
router.get('/dashboard', isAuthenticated, (req, res) => {
  try {
    const stats = db.getDashboardStats(req.session.userId);
    const recentPosts = db.getPostsByUser(req.session.userId, 6, 0);
    const recentStories = db.getStoriesByUser(req.session.userId, 6, 0);
    
    // Format dates for display
    const formattedPosts = recentPosts.map(post => ({
      ...post,
      scheduled_at: new Date(post.scheduled_at).toLocaleString('ro-RO'),
      created_at: new Date(post.created_at).toLocaleString('ro-RO')
    }));

    const formattedStories = recentStories.map(story => ({
      ...story,
      scheduled_at: new Date(story.scheduled_at).toLocaleString('ro-RO'),
      created_at: new Date(story.created_at).toLocaleString('ro-RO'),
      stickers: story.stickers ? JSON.parse(story.stickers) : []
    }));

    res.render('dashboard', {
      title: 'Dashboard',
      user: {
        email: req.session.userEmail,
        instagramUsername: req.session.instagramUsername
      },
      stats,
      posts: formattedPosts,
      stories: formattedStories,
      success: req.flash('success')[0] || null,
      error: req.flash('error')[0] || null
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    res.render('dashboard', {
      title: 'Dashboard',
      user: {
        email: req.session.userEmail,
        instagramUsername: req.session.instagramUsername
      },
      stats: { posts: { total: 0, scheduled: 0, published: 0, failed: 0 }, stories: { total: 0, scheduled: 0, published: 0 } },
      posts: [],
      stories: [],
      error: 'A apărut o eroare la încărcarea dashboard-ului',
      success: null
    });
  }
});

// GET /posts - Posts management page
router.get('/posts', isAuthenticated, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const posts = db.getPostsByUser(req.session.userId, limit, offset);
    const totalPosts = db.db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?').get(req.session.userId).count;
    const totalPages = Math.ceil(totalPosts / limit);

    const formattedPosts = posts.map(post => ({
      ...post,
      scheduled_at: new Date(post.scheduled_at).toLocaleString('ro-RO'),
      created_at: new Date(post.created_at).toLocaleString('ro-RO')
    }));

    res.render('posts/index', {
      title: 'Postări Programate',
      posts: formattedPosts,
      currentPage: page,
      totalPages,
      success: req.flash('success')[0] || null,
      error: req.flash('error')[0] || null
    });
  } catch (error) {
    console.error('Posts page error:', error.message);
    res.render('posts/index', {
      title: 'Postări Programate',
      posts: [],
      currentPage: 1,
      totalPages: 0,
      error: 'A apărut o eroare la încărcarea postărilor',
      success: null
    });
  }
});

// GET /posts/new - New post form
router.get('/posts/new', isAuthenticated, (req, res) => {
  res.render('posts/new', {
    title: 'Programează Postare Nouă',
    error: null,
    success: null
  });
});

// POST /posts - Create new post
router.post('/posts', isAuthenticated, (req, res) => {
  // This is handled by the API route now
  // This route is kept for backwards compatibility or direct form submission
  res.redirect('/posts/new');
});

// GET /stories - Stories management page
router.get('/stories', isAuthenticated, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const stories = db.getStoriesByUser(req.session.userId, limit, offset);
    const totalStories = db.db.prepare('SELECT COUNT(*) as count FROM stories WHERE user_id = ?').get(req.session.userId).count;
    const totalPages = Math.ceil(totalStories / limit);

    const formattedStories = stories.map(story => ({
      ...story,
      scheduled_at: new Date(story.scheduled_at).toLocaleString('ro-RO'),
      created_at: new Date(story.created_at).toLocaleString('ro-RO'),
      stickers: story.stickers ? JSON.parse(story.stickers) : []
    }));

    res.render('stories/index', {
      title: 'Povești Programate',
      stories: formattedStories,
      currentPage: page,
      totalPages,
      success: req.flash('success')[0] || null,
      error: req.flash('error')[0] || null
    });
  } catch (error) {
    console.error('Stories page error:', error.message);
    res.render('stories/index', {
      title: 'Povești Programate',
      stories: [],
      currentPage: 1,
      totalPages: 0,
      error: 'A apărut o eroare la încărcarea poveștilor',
      success: null
    });
  }
});

// GET /stories/new - New story form
router.get('/stories/new', isAuthenticated, (req, res) => {
  res.render('stories/new', {
    title: 'Programează Poveste Nouă',
    error: null,
    success: null
  });
});

// GET /history - Post history
router.get('/history', isAuthenticated, (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 30;
    const offset = (page - 1) * limit;

    // Get all published posts and stories
    const stmt = db.db.prepare(`
      SELECT 'post' as type, id, image_url, caption, scheduled_at, status, instagram_permalink as permalink, created_at 
      FROM posts 
      WHERE user_id = ? AND status IN ('published', 'failed')
      UNION ALL
      SELECT 'story' as type, id, image_url, '' as caption, scheduled_at, status, '' as permalink, created_at 
      FROM stories 
      WHERE user_id = ? AND status IN ('published', 'failed')
      ORDER BY scheduled_at DESC
      LIMIT ? OFFSET ?
    `);

    const history = stmt.all(req.session.userId, req.session.userId, limit, offset);
    
    const totalHistory = db.db.prepare(`
      SELECT COUNT(*) as count FROM (
        SELECT id FROM posts WHERE user_id = ? AND status IN ('published', 'failed')
        UNION ALL
        SELECT id FROM stories WHERE user_id = ? AND status IN ('published', 'failed')
      )
    `).get(req.session.userId, req.session.userId).count;
    
    const totalPages = Math.ceil(totalHistory / limit);

    const formattedHistory = history.map(item => ({
      ...item,
      scheduled_at: new Date(item.scheduled_at).toLocaleString('ro-RO'),
      created_at: new Date(item.created_at).toLocaleString('ro-RO')
    }));

    res.render('history', {
      title: 'Istoric Postări',
      history: formattedHistory,
      currentPage: page,
      totalPages,
      success: req.flash('success')[0] || null,
      error: req.flash('error')[0] || null
    });
  } catch (error) {
    console.error('History page error:', error.message);
    res.render('history', {
      title: 'Istoric Postări',
      history: [],
      currentPage: 1,
      totalPages: 0,
      error: 'A apărut o eroare la încărcarea istoricului',
      success: null
    });
  }
});

// GET /settings - User settings
router.get('/settings', isAuthenticated, (req, res) => {
  const user = db.getUserById(req.session.userId);
  
  res.render('settings', {
    title: 'Setări',
    user: {
      email: user.email,
      instagramUsername: user.instagram_username,
      hasInstagram: !!user.instagram_user_id
    },
    success: req.flash('success')[0] || null,
    error: req.flash('error')[0] || null
  });
});

module.exports = router;
