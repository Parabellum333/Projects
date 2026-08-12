const express = require('express');
const router = express.Router();
const Database = require('../models/database');

/**
 * POST /api/action-items
 * Salvează sarcini de acțiune
 */
router.post('/', async (req, res) => {
  try {
    const { actionItems, summaryId } = req.body;

    if (!actionItems || !Array.isArray(actionItems)) {
      return res.status(400).json({ 
        success: false, 
        error: 'actionItems array is required' 
      });
    }

    const db = Database.getInstance();
    
    // Salvează fiecare sarcină
    const savedIds = [];
    for (const item of actionItems) {
      const id = db.saveActionItem(item, summaryId || null);
      savedIds.push(id);
    }

    console.log(`Saved ${savedIds.length} action items`);

    res.json({ 
      success: true, 
      message: `Saved ${savedIds.length} action items`,
      count: savedIds.length
    });
  } catch (error) {
    console.error('Error saving action items:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * GET /api/action-items
 * Obține toate sarcinile de acțiune
 */
router.get('/', async (req, res) => {
  try {
    const { summaryId } = req.query;
    const db = Database.getInstance();
    
    const actionItems = db.getActionItems(summaryId || null);

    res.json({ 
      success: true, 
      actionItems 
    });
  } catch (error) {
    console.error('Error getting action items:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * GET /api/action-items/:id
 * Obține o sarcină specifică
 */
router.get('/:id', async (req, res) => {
  try {
    const db = Database.getInstance();
    const allItems = db.getActionItems(null);
    const item = allItems.find(i => i.id === parseInt(req.params.id));

    if (!item) {
      return res.status(404).json({ 
        success: false, 
        error: 'Action item not found' 
      });
    }

    res.json({ 
      success: true, 
      actionItem: item 
    });
  } catch (error) {
    console.error('Error getting action item:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * PUT /api/action-items/:id
 * Actualizează o sarcină de acțiune
 */
router.put('/:id', async (req, res) => {
  try {
    const { title, description, assignee, priority, dueDate, completed } = req.body;
    const db = Database.getInstance();

    db.updateActionItem(parseInt(req.params.id), {
      title,
      description,
      assignee,
      priority,
      dueDate,
      completed
    });

    res.json({ 
      success: true, 
      message: 'Action item updated' 
    });
  } catch (error) {
    console.error('Error updating action item:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * PATCH /api/action-items/:id/toggle
 * Comută starea completed pentru o sarcină
 */
router.patch('/:id/toggle', async (req, res) => {
  try {
    const db = Database.getInstance();
    const allItems = db.getActionItems(null);
    const item = allItems.find(i => i.id === parseInt(req.params.id));

    if (!item) {
      return res.status(404).json({ 
        success: false, 
        error: 'Action item not found' 
      });
    }

    db.updateActionItem(parseInt(req.params.id), {
      completed: !item.completed
    });

    res.json({ 
      success: true, 
      message: 'Action item toggled',
      completed: !item.completed
    });
  } catch (error) {
    console.error('Error toggling action item:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * DELETE /api/action-items/:id
 * Șterge o sarcină de acțiune
 */
router.delete('/:id', async (req, res) => {
  try {
    const db = Database.getInstance();
    db.deleteActionItem(parseInt(req.params.id));

    res.json({ 
      success: true, 
      message: 'Action item deleted' 
    });
  } catch (error) {
    console.error('Error deleting action item:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * DELETE /api/action-items
 * Șterge toate sarcinile de acțiune
 */
router.delete('/', async (req, res) => {
  try {
    const { summaryId } = req.query;
    const db = Database.getInstance();
    
    const allItems = db.getActionItems(summaryId || null);
    
    for (const item of allItems) {
      db.deleteActionItem(item.id);
    }

    res.json({ 
      success: true, 
      message: `Deleted ${allItems.length} action items` 
    });
  } catch (error) {
    console.error('Error deleting all action items:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
