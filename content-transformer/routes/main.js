const express = require('express');
const router = express.Router();
const db = require('../database/init');
const { transformContent } = require('../services/openaiService');

// Main dashboard page
router.get('/', (req, res) => {
  const transformations = db.prepare('SELECT * FROM transformations ORDER BY created_at DESC').all();
  res.render('index', { transformations });
});

// New transformation form
router.get('/new', (req, res) => {
  res.render('new', { error: null });
});

// Process transformation
router.post('/transform', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.render('new', { error: 'Please enter some text to transform' });
    }

    // Generate all formats
    const results = await transformContent(text);

    // Save to database
    const stmt = db.prepare(`
      INSERT INTO transformations (original_text, x_thread, youtube_script, linkedin_post, instagram_reel)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      text,
      results.xThread,
      results.youtubeScript,
      results.linkedinPost,
      results.instagramReel
    );

    // Redirect to view the result
    res.redirect(`/transformation/${result.lastInsertRowid}`);
  } catch (error) {
    console.error('Transformation error:', error);
    res.render('new', { 
      error: 'Error transforming content. Please check your OpenAI API key and try again.' 
    });
  }
});

// View single transformation
router.get('/transformation/:id', (req, res) => {
  const transformation = db.prepare('SELECT * FROM transformations WHERE id = ?').get(req.params.id);
  
  if (!transformation) {
    return res.status(404).render('error', { message: 'Transformation not found' });
  }
  
  res.render('view', { transformation });
});

// Export transformation as text
router.get('/export/:id', (req, res) => {
  const transformation = db.prepare('SELECT * FROM transformations WHERE id = ?').get(req.params.id);
  
  if (!transformation) {
    return res.status(404).send('Transformation not found');
  }

  const exportText = `
CONTENT TRANSFORMATION EXPORT
=============================
Created: ${transformation.created_at}

ORIGINAL TEXT:
--------------
${transformation.original_text}

X THREAD (10 Tweets):
---------------------
${transformation.x_thread}

YOUTUBE SCRIPT (3-5 minutes):
-----------------------------
${transformation.youtube_script}

LINKEDIN POST:
--------------
${transformation.linkedin_post}

INSTAGRAM REEL IDEA:
--------------------
${transformation.instagram_reel}
  `.trim();

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Content-Disposition', `attachment; filename="transformation_${transformation.id}.txt"`);
  res.send(exportText);
});

// Delete transformation
router.post('/delete/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM transformations WHERE id = ?');
  stmt.run(req.params.id);
  res.redirect('/');
});

module.exports = router;
