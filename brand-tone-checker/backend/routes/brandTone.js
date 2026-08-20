const express = require('express');
const router = express.Router();
const db = require('../database');

// Obține toate brand tone-urile
router.get('/', (req, res) => {
  try {
    const brandTones = db.prepare('SELECT * FROM brand_tone ORDER BY created_at DESC').all();
    res.json(brandTones);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obține un brand tone specific
router.get('/:id', (req, res) => {
  try {
    const brandTone = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(req.params.id);
    if (!brandTone) {
      return res.status(404).json({ error: 'Brand tone nu a fost găsit' });
    }
    res.json(brandTone);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Creează un nou brand tone
router.post('/', (req, res) => {
  try {
    const { name, description, keywords, examples } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Numele este obligatoriu' });
    }

    const result = db.prepare(`
      INSERT INTO brand_tone (name, description, keywords, examples)
      VALUES (?, ?, ?, ?)
    `).run(name, description || '', keywords || '', examples || '');

    const newBrandTone = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newBrandTone);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Actualizează un brand tone
router.put('/:id', (req, res) => {
  try {
    const { name, description, keywords, examples } = req.body;
    const brandTone = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(req.params.id);
    
    if (!brandTone) {
      return res.status(404).json({ error: 'Brand tone nu a fost găsit' });
    }

    db.prepare(`
      UPDATE brand_tone 
      SET name = ?, description = ?, keywords = ?, examples = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name || brandTone.name,
      description !== undefined ? description : brandTone.description,
      keywords !== undefined ? keywords : brandTone.keywords,
      examples !== undefined ? examples : brandTone.examples,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Șterge un brand tone
router.delete('/:id', (req, res) => {
  try {
    const brandTone = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(req.params.id);
    
    if (!brandTone) {
      return res.status(404).json({ error: 'Brand tone nu a fost găsit' });
    }

    db.prepare('DELETE FROM brand_tone WHERE id = ?').run(req.params.id);
    res.json({ message: 'Brand tone șters cu succes' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
