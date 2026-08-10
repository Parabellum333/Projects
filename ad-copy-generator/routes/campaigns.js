const express = require('express');
const router = express.Router();
const db = require('../models/database');

// GET - View campaign details and variants
router.get('/:id', (req, res) => {
  const campaignId = parseInt(req.params.id);
  
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
  
  if (!campaign) {
    return res.status(404).render('error', { 
      message: 'Campaign not found',
      error: 'The requested campaign does not exist'
    });
  }

  const variants = db.prepare(`
    SELECT * FROM ad_variants 
    WHERE campaign_id = ? 
    ORDER BY 
      CASE WHEN is_winner = 1 THEN 0 ELSE 1 END,
      (clicks * 1.0 / NULLIF(impressions, 0)) DESC
  `).all(campaignId);

  // Calculate CTR for each variant
  const variantsWithMetrics = variants.map(v => ({
    ...v,
    ctr: v.impressions > 0 ? ((v.clicks / v.impressions) * 100).toFixed(2) : 0,
    conversionRate: v.clicks > 0 ? ((v.conversions / v.clicks) * 100).toFixed(2) : 0
  }));

  res.render('campaign', {
    campaign,
    variants: variantsWithMetrics,
    error: null
  });
});

// POST - Update performance metrics for a variant
router.post('/variant/:variantId/performance', (req, res) => {
  const variantId = parseInt(req.params.variantId);
  const { clicks, impressions, conversions } = req.body;

  try {
    // Update the variant
    const updateStmt = db.prepare(`
      UPDATE ad_variants 
      SET clicks = COALESCE(clicks, 0) + ?,
          impressions = COALESCE(impressions, 0) + ?,
          conversions = COALESCE(conversions, 0) + ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    updateStmt.run(
      parseInt(clicks) || 0,
      parseInt(impressions) || 0,
      parseInt(conversions) || 0,
      variantId
    );

    // Log the performance
    const logStmt = db.prepare(`
      INSERT INTO performance_logs (variant_id, clicks, impressions, conversions)
      VALUES (?, ?, ?, ?)
    `);
    logStmt.run(
      variantId,
      parseInt(clicks) || 0,
      parseInt(impressions) || 0,
      parseInt(conversions) || 0
    );

    res.json({ success: true, message: 'Performance metrics updated successfully' });
  } catch (error) {
    console.error('Error updating performance:', error);
    res.status(500).json({ success: false, message: 'Failed to update performance metrics' });
  }
});

// POST - Determine winner based on performance
router.post('/:id/determine-winner', (req, res) => {
  const campaignId = parseInt(req.params.id);

  try {
    // Reset all winners for this campaign
    db.prepare('UPDATE ad_variants SET is_winner = 0 WHERE campaign_id = ?').run(campaignId);

    // Find the best performing variant based on conversion rate
    // Minimum 100 impressions to be considered
    const bestVariant = db.prepare(`
      SELECT id, clicks, impressions, conversions,
             (conversions * 1.0 / NULLIF(impressions, 0)) as conversion_rate
      FROM ad_variants
      WHERE campaign_id = ? AND impressions >= 100
      ORDER BY conversion_rate DESC, conversions DESC
      LIMIT 1
    `).get(campaignId);

    let winnerMessage = 'No winner determined yet. Need more data (minimum 100 impressions per variant).';
    
    if (bestVariant) {
      // Set as winner
      db.prepare('UPDATE ad_variants SET is_winner = 1 WHERE id = ?').run(bestVariant.id);
      winnerMessage = `Winner determined! Variant #${bestVariant.id} has the best conversion rate of ${(bestVariant.conversion_rate * 100).toFixed(2)}%`;
    }

    res.redirect(`/campaigns/${campaignId}?message=${encodeURIComponent(winnerMessage)}`);
  } catch (error) {
    console.error('Error determining winner:', error);
    res.status(500).render('error', {
      message: 'Failed to determine winner',
      error: error.message
    });
  }
});

// DELETE - Delete a campaign
router.delete('/:id', (req, res) => {
  const campaignId = parseInt(req.params.id);

  try {
    db.prepare('DELETE FROM campaigns WHERE id = ?').run(campaignId);
    res.json({ success: true, message: 'Campaign deleted successfully' });
  } catch (error) {
    console.error('Error deleting campaign:', error);
    res.status(500).json({ success: false, message: 'Failed to delete campaign' });
  }
});

module.exports = router;
