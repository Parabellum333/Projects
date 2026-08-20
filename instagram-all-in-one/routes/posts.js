const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');
const { requireAuth } = require('./dashboard');

// Posts list with grid preview
router.get('/', requireAuth, (req, res) => {
  const posts = db.prepare(`
    SELECT * FROM posts 
    WHERE user_id = ? 
    ORDER BY scheduled_time DESC
  `).all(req.session.user.id);

  res.render('pages/posts/index', {
    title: 'Content Scheduler',
    posts
  });
});

// New post form
router.get('/new', requireAuth, (req, res) => {
  res.render('pages/posts/new', {
    title: 'Schedule New Post',
    post: null
  });
});

// Create scheduled post
router.post('/', requireAuth, async (req, res) => {
  try {
    const { media_type, media_url, caption, location_id, scheduled_time } = req.body;
    
    db.prepare(`
      INSERT INTO posts (user_id, media_type, media_url, caption, location_id, scheduled_time, status)
      VALUES (?, ?, ?, ?, ?, ?, 'scheduled')
    `).run(
      req.session.user.id,
      media_type,
      media_url,
      caption,
      location_id,
      scheduled_time
    );

    req.flash('success', 'Post scheduled successfully!');
    res.redirect('/posts');
  } catch (error) {
    console.error('Error scheduling post:', error.message);
    req.flash('error', 'Failed to schedule post');
    res.redirect('/posts/new');
  }
});

// Edit post
router.get('/:id/edit', requireAuth, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
  
  if (!post) {
    req.flash('error', 'Post not found');
    return res.redirect('/posts');
  }

  res.render('pages/posts/edit', {
    title: 'Edit Post',
    post
  });
});

// Update post
router.put('/:id', requireAuth, (req, res) => {
  try {
    const { media_type, media_url, caption, location_id, scheduled_time } = req.body;
    
    db.prepare(`
      UPDATE posts 
      SET media_type = ?, media_url = ?, caption = ?, location_id = ?, scheduled_time = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      media_type,
      media_url,
      caption,
      location_id,
      scheduled_time,
      req.params.id,
      req.session.user.id
    );

    req.flash('success', 'Post updated successfully!');
    res.redirect('/posts');
  } catch (error) {
    console.error('Error updating post:', error.message);
    req.flash('error', 'Failed to update post');
    res.redirect(`/posts/${req.params.id}/edit`);
  }
});

// Delete post
router.delete('/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?').run(req.params.id, req.session.user.id);
    
    req.flash('success', 'Post deleted successfully!');
    res.redirect('/posts');
  } catch (error) {
    console.error('Error deleting post:', error.message);
    req.flash('error', 'Failed to delete post');
    res.redirect('/posts');
  }
});

// Publish now
router.post('/:id/publish', requireAuth, async (req, res) => {
  try {
    const post = db.prepare('SELECT * FROM posts WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
    
    if (!post) {
      req.flash('error', 'Post not found');
      return res.redirect('/posts');
    }

    const instagramService = new InstagramService(req.session.user.access_token);
    
    // Create media container
    const container = await instagramService.createMediaContainer(
      req.session.user.instagram_id,
      post.caption,
      [post.media_url],
      post.media_type
    );

    // Publish
    const published = await instagramService.publishMediaContainer(
      req.session.user.instagram_id,
      container.id
    );

    // Update post status
    db.prepare(`
      UPDATE posts 
      SET status = 'published', instagram_media_id = ?, published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(published.id, req.params.id);

    req.flash('success', 'Post published successfully!');
    res.redirect('/posts');
  } catch (error) {
    console.error('Error publishing post:', error.message);
    req.flash('error', 'Failed to publish post: ' + error.message);
    res.redirect('/posts');
  }
});

module.exports = router;
