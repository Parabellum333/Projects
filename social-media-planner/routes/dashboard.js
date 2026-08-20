const express = require('express');
const { db } = require('../config/database');
const openaiService = require('../services/openaiService');
const googleCalendarService = require('../services/googleCalendarService');
const notionService = require('../services/notionService');

const router = express.Router();

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

// Dashboard page
router.get('/', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  
  // Get user stats
  const totalPosts = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?').get(userId).count;
  const scheduledPosts = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = "scheduled"').get(userId).count;
  const publishedPosts = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = "published"').get(userId).count;
  const draftPosts = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ? AND status = "draft"').get(userId).count;

  // Get recent posts
  const recentPosts = db.prepare(`
    SELECT * FROM posts 
    WHERE user_id = ? 
    ORDER BY scheduled_at DESC 
    LIMIT 5
  `).all(userId);

  // Check integrations
  const googleConnected = db.prepare('SELECT COUNT(*) as count FROM google_tokens WHERE user_id = ?').get(userId).count > 0;
  const notionConnected = db.prepare('SELECT COUNT(*) as count FROM notion_tokens WHERE user_id = ?').get(userId).count > 0;

  res.render('dashboard', {
    user: req.session.user || { name: 'User' },
    stats: {
      total: totalPosts,
      scheduled: scheduledPosts,
      published: publishedPosts,
      drafts: draftPosts
    },
    recentPosts,
    integrations: {
      google: googleConnected,
      notion: notionConnected
    }
  });
});

// Calendar view
router.get('/calendar', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  
  // Get all posts for calendar
  const posts = db.prepare(`
    SELECT * FROM posts 
    WHERE user_id = ? 
    ORDER BY scheduled_at ASC
  `).all(userId);

  res.render('calendar', { posts });
});

// API: Get posts for calendar
router.get('/api/posts', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  const { start, end } = req.query;

  let query = `SELECT * FROM posts WHERE user_id = ?`;
  const params = [userId];

  if (start && end) {
    query += ` AND scheduled_at BETWEEN ? AND ?`;
    params.push(start, end);
  }

  query += ` ORDER BY scheduled_at ASC`;

  const posts = db.prepare(query).all(...params);

  // Format for FullCalendar
  const events = posts.map(post => ({
    id: post.id,
    title: post.content.substring(0, 50) + (post.content.length > 50 ? '...' : ''),
    start: post.scheduled_at,
    extendedProps: {
      platforms: JSON.parse(post.platforms),
      status: post.status,
      content: post.content,
      imageUrl: post.image_url,
      aiGenerated: post.ai_generated
    },
    backgroundColor: getStatusColor(post.status),
    borderColor: getStatusColor(post.status)
  }));

  res.json(events);
});

function getStatusColor(status) {
  switch (status) {
    case 'scheduled': return '#3788d8';
    case 'published': return '#28a745';
    case 'draft': return '#6c757d';
    default: return '#3788d8';
  }
}

// Create new post page
router.get('/posts/new', isAuthenticated, (req, res) => {
  res.render('post-form', { post: null, error: null, success: null });
});

// Create new post
router.post('/posts', isAuthenticated, (req, res) => {
  try {
    const { content, platforms, scheduled_at, status, image_url, sync_google, sync_notion } = req.body;
    const userId = req.session.userId;

    if (!content || !platforms || !scheduled_at) {
      return res.render('post-form', { 
        post: req.body, 
        error: 'Conținutul, platformele și data programării sunt obligatorii', 
        success: null 
      });
    }

    const platformsArray = Array.isArray(platforms) ? platforms : [platforms];

    const stmt = db.prepare(`
      INSERT INTO posts (user_id, content, platforms, scheduled_at, status, image_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      userId,
      content,
      JSON.stringify(platformsArray),
      scheduled_at,
      status || 'draft',
      image_url || null
    );

    const postId = result.lastInsertRowid;

    // Sync with Google Calendar if requested
    if (sync_google && status === 'scheduled') {
      const eventResult = googleCalendarService.createEvent(userId, {
        title: `Social Media Post - ${platformsArray.join(', ')}`,
        description: content,
        startTime: scheduled_at,
        endTime: new Date(new Date(scheduled_at).getTime() + 60 * 60 * 1000).toISOString()
      });

      if (eventResult.success) {
        db.prepare('UPDATE posts SET google_calendar_event_id = ? WHERE id = ?').run(eventResult.eventId, postId);
      }
    }

    // Sync with Notion if requested
    if (sync_notion) {
      const notionResult = notionService.createPage(userId, {
        title: `Social Media Post - ${platformsArray.join(', ')}`,
        content: content,
        status: status || 'Scheduled'
      });

      if (notionResult.success) {
        db.prepare('UPDATE posts SET notion_page_id = ? WHERE id = ?').run(notionResult.pageId, postId);
      }
    }

    res.redirect('/dashboard/calendar');
  } catch (error) {
    console.error('Create post error:', error);
    res.render('post-form', { 
      post: req.body, 
      error: 'A apărut o eroare la crearea postării', 
      success: null 
    });
  }
});

// Edit post page
router.get('/posts/:id/edit', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  const postId = req.params.id;

  const post = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(postId, userId);

  if (!post) {
    return res.redirect('/dashboard');
  }

  post.platforms = JSON.parse(post.platforms);

  res.render('post-form', { post, error: null, success: null });
});

// Update post
router.post('/posts/:id', isAuthenticated, (req, res) => {
  try {
    const userId = req.session.userId;
    const postId = req.params.id;
    const { content, platforms, scheduled_at, status, image_url } = req.body;

    const post = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(postId, userId);
    
    if (!post) {
      return res.status(404).send('Postare negăsită');
    }

    const platformsArray = Array.isArray(platforms) ? platforms : [platforms];

    const stmt = db.prepare(`
      UPDATE posts 
      SET content = ?, platforms = ?, scheduled_at = ?, status = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(
      content,
      JSON.stringify(platformsArray),
      scheduled_at,
      status,
      image_url || null,
      postId,
      userId
    );

    res.redirect('/dashboard/calendar');
  } catch (error) {
    console.error('Update post error:', error);
    res.render('post-form', { 
      post: req.body, 
      error: 'A apărut o eroare la actualizarea postării', 
      success: null 
    });
  }
});

// Delete post
router.post('/posts/:id/delete', isAuthenticated, (req, res) => {
  try {
    const userId = req.session.userId;
    const postId = req.params.id;

    const post = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(postId, userId);
    
    if (!post) {
      return res.status(404).send('Postare negăsită');
    }

    // Delete from Google Calendar if synced
    if (post.google_calendar_event_id) {
      googleCalendarService.deleteEvent(userId, post.google_calendar_event_id);
    }

    // Delete post
    db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').run(postId, userId);

    res.redirect('/dashboard/calendar');
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).send('Eroare la ștergerea postării');
  }
});

// AI Generate Content
router.post('/ai/generate', isAuthenticated, async (req, res) => {
  try {
    const { topic, platform, tone, language } = req.body;

    if (!topic || !platform) {
      return res.status(400).json({ 
        success: false, 
        error: 'Topicul și platforma sunt obligatorii' 
      });
    }

    const result = await openaiService.generatePostContent(
      topic,
      platform,
      tone || 'professional',
      language || 'ro'
    );

    res.json(result);
  } catch (error) {
    console.error('AI generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'A apărut o eroare la generarea conținutului AI' 
    });
  }
});

// AI Generate Ideas
router.post('/ai/ideas', isAuthenticated, async (req, res) => {
  try {
    const { niche, count } = req.body;

    if (!niche) {
      return res.status(400).json({ 
        success: false, 
        error: 'Nisha este obligatorie' 
      });
    }

    const result = await openaiService.generateContentIdeas(
      niche,
      count || 10
    );

    res.json(result);
  } catch (error) {
    console.error('AI ideas error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'A apărut o eroare la generarea ideilor' 
    });
  }
});

module.exports = router;
