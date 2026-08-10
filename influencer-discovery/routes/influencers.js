const express = require('express');
const router = express.Router();
const Influencer = require('../models/Influencer');
const FitScore = require('../models/FitScore');
const OpenAIService = require('../services/OpenAIService');

const openaiService = new OpenAIService();

// View influencer details
router.get('/:id', async (req, res) => {
  try {
    const influencer = Influencer.findById(req.params.id);
    
    if (!influencer) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Influencer not found'
      });
    }

    const fitScores = FitScore.findByInfluencerId(influencer.id);
    const bestFit = fitScores.length > 0 ? fitScores[0] : null;

    res.render('influencer', {
      title: influencer.display_name || influencer.username,
      influencer,
      fitScores,
      bestFit
    });
  } catch (error) {
    console.error('Error loading influencer:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load influencer details'
    });
  }
});

// Calculate fit score for an influencer
router.post('/:id/fit-score', async (req, res) => {
  try {
    const influencer = Influencer.findById(req.params.id);
    const { campaignCriteria } = req.body;

    if (!influencer) {
      return res.status(404).json({ error: 'Influencer not found' });
    }

    const fitScoreResult = await openaiService.calculateFitScore(influencer, campaignCriteria);

    const fitScore = FitScore.create({
      influencer_id: influencer.id,
      campaign_criteria: campaignCriteria,
      fit_score: fitScoreResult.score,
      score_breakdown: JSON.stringify(fitScoreResult.breakdown)
    });

    res.json({
      success: true,
      fitScore: {
        id: fitScore.id,
        score: fitScoreResult.score,
        breakdown: fitScoreResult.breakdown,
        reasoning: fitScoreResult.reasoning
      }
    });
  } catch (error) {
    console.error('Error calculating fit score:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Delete influencer
router.delete('/:id', async (req, res) => {
  try {
    Influencer.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting influencer:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
