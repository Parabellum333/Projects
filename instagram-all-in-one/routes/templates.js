const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const AIService = require('../services/aiService');
const { requireAuth } = require('./dashboard');

// Templates list
router.get('/', requireAuth, (req, res) => {
  const templates = db.prepare(`
    SELECT * FROM story_templates 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `).all(req.session.user.id);

  res.render('pages/templates/index', {
    title: 'Story Templates',
    templates
  });
});

// New template form
router.get('/new', requireAuth, (req, res) => {
  res.render('pages/templates/new', {
    title: 'Create Template',
    template: null
  });
});

// Create template with AI
router.post('/generate-ai', requireAuth, async (req, res) => {
  try {
    const { theme, brand_colors, content_type } = req.body;
    
    const aiTemplate = await AIService.generateStoryTemplate(theme, brand_colors, content_type);
    
    res.json({ success: true, template: aiTemplate });
  } catch (error) {
    console.error('Error generating template:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Save template
router.post('/', requireAuth, (req, res) => {
  try {
    const { name, background_color, background_image_url, text_content, font_family, font_size, text_color, text_position_x, text_position_y } = req.body;
    
    db.prepare(`
      INSERT INTO story_templates (user_id, name, background_color, background_image_url, text_content, font_family, font_size, text_color, text_position_x, text_position_y)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      name,
      background_color,
      background_image_url,
      text_content,
      font_family,
      font_size,
      text_color,
      text_position_x,
      text_position_y
    );

    req.flash('success', 'Template created successfully!');
    res.redirect('/templates');
  } catch (error) {
    console.error('Error creating template:', error.message);
    req.flash('error', 'Failed to create template');
    res.redirect('/templates/new');
  }
});

// Edit template
router.get('/:id/edit', requireAuth, (req, res) => {
  const template = db.prepare('SELECT * FROM story_templates WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
  
  if (!template) {
    req.flash('error', 'Template not found');
    return res.redirect('/templates');
  }

  res.render('pages/templates/edit', {
    title: 'Edit Template',
    template
  });
});

// Update template
router.put('/:id', requireAuth, (req, res) => {
  try {
    const { name, background_color, text_content, font_family, font_size, text_color, is_active } = req.body;
    
    db.prepare(`
      UPDATE story_templates 
      SET name = ?, background_color = ?, text_content = ?, font_family = ?, font_size = ?, text_color = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      name,
      background_color,
      text_content,
      font_family,
      font_size,
      text_color,
      is_active,
      req.params.id,
      req.session.user.id
    );

    req.flash('success', 'Template updated successfully!');
    res.redirect('/templates');
  } catch (error) {
    console.error('Error updating template:', error.message);
    req.flash('error', 'Failed to update template');
    res.redirect(`/templates/${req.params.id}/edit`);
  }
});

// Delete template
router.delete('/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM story_templates WHERE id = ? AND user_id = ?').run(req.params.id, req.session.user.id);
    
    req.flash('success', 'Template deleted successfully!');
    res.redirect('/templates');
  } catch (error) {
    console.error('Error deleting template:', error.message);
    req.flash('error', 'Failed to delete template');
    res.redirect('/templates');
  }
});

module.exports = router;
