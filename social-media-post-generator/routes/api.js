const express = require('express');
const router = express.Router();
const openaiService = require('../services/openaiService');
const database = require('../models/database');

/**
 * GET /api/generate - Show generation form
 */
router.get('/generate', (req, res) => {
  res.render('generate', {
    title: 'Generează Postări',
    platforms: ['Instagram', 'Facebook', 'LinkedIn', 'X', 'TikTok'],
    error: null,
    success: null
  });
});

/**
 * POST /api/generate - Generate posts
 */
router.post('/generate', async (req, res) => {
  try {
    const { subject, platforms, generateImages } = req.body;

    if (!subject || !platforms) {
      return res.render('generate', {
        title: 'Generează Postări',
        platforms: ['Instagram', 'Facebook', 'LinkedIn', 'X', 'TikTok'],
        error: 'Te rugăm să completezi subiectul și să selectezi cel puțin o platformă.',
        success: null
      });
    }

    const selectedPlatforms = Array.isArray(platforms) ? platforms : [platforms];

    // Create generation record
    const generationResult = database.createGeneration({
      subject,
      platforms: selectedPlatforms.join(','),
      status: 'completed'
    });

    // Generate posts using OpenAI
    const generateImagesBool = generateImages === 'on';
    const results = await openaiService.generateCompletePosts(
      subject,
      selectedPlatforms,
      generateImagesBool
    );

    // Save posts to database
    const savedPosts = [];
    for (const result of results) {
      if (result.success) {
        const postResult = database.createPost({
          subject,
          platform: result.platform,
          content: result.content,
          hashtags: result.hashtags,
          imageUrl: result.imageUrl,
          imagePrompt: result.imagePrompt
        });
        savedPosts.push({ ...result, id: postResult.lastInsertRowid });
      } else {
        savedPosts.push(result);
      }
    }

    res.render('results', {
      title: 'Rezultate Generare',
      subject,
      posts: savedPosts,
      generationId: generationResult.lastInsertRowid
    });
  } catch (error) {
    console.error('Error generating posts:', error);
    res.render('generate', {
      title: 'Generează Postări',
      platforms: ['Instagram', 'Facebook', 'LinkedIn', 'X', 'TikTok'],
      error: 'A apărut o eroare la generarea postărilor. Verifică conexiunea API și încearcă din nou.',
      success: null
    });
  }
});

/**
 * GET /api/dashboard - Dashboard with history
 */
router.get('/dashboard', (req, res) => {
  try {
    const posts = database.getAllPosts(100);
    const generations = database.getAllGenerations(50);

    res.render('dashboard', {
      title: 'Dashboard',
      posts,
      generations,
      stats: {
        totalPosts: posts.length,
        totalGenerations: generations.length,
        platforms: getPlatformStats(posts)
      }
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('dashboard', {
      title: 'Dashboard',
      posts: [],
      generations: [],
      stats: { totalPosts: 0, totalGenerations: 0, platforms: {} },
      error: 'A apărut o eroare la încărcarea dashboard-ului.'
    });
  }
});

/**
 * GET /api/posts/:id - Get single post
 */
router.get('/posts/:id', (req, res) => {
  try {
    const post = database.getPostById(req.params.id);
    
    if (!post) {
      return res.status(404).render('error', {
        title: 'Eroare',
        message: 'Postarea nu a fost găsită.'
      });
    }

    res.render('post-detail', {
      title: 'Detalii Postare',
      post
    });
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).render('error', {
      title: 'Eroare',
      message: 'A apărut o eroare la încărcarea postării.'
    });
  }
});

/**
 * DELETE /api/posts/:id - Delete post
 */
router.delete('/posts/:id', (req, res) => {
  try {
    database.deletePost(req.params.id);
    res.json({ success: true, message: 'Postare ștearsă cu succes.' });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ success: false, message: 'Eroare la ștergerea postării.' });
  }
});

/**
 * GET /api/history - View generation history
 */
router.get('/history', (req, res) => {
  try {
    const generations = database.getAllGenerations(100);
    res.render('history', {
      title: 'Istoric Generări',
      generations
    });
  } catch (error) {
    console.error('Error loading history:', error);
    res.render('history', {
      title: 'Istoric Generări',
      generations: [],
      error: 'A apărut o eroare la încărcarea istoricului.'
    });
  }
});

// Helper function to get platform statistics
function getPlatformStats(posts) {
  const stats = {};
  posts.forEach(post => {
    stats[post.platform] = (stats[post.platform] || 0) + 1;
  });
  return stats;
}

module.exports = router;
