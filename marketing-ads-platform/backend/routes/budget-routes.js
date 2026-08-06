const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Get budget allocations
router.get('/', (req, res) => {
  try {
    const allocations = DatabaseService.getBudgetAllocationsByUserId(req.session.userId);
    res.json({ success: true, data: allocations });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Predict budget allocation (Feature 8)
router.post('/predict', async (req, res) => {
  try {
    const { historicalData, totalBudget, periodDays } = req.body;
    
    if (!historicalData || !totalBudget) {
      return res.status(400).json({ success: false, error: 'Historical data and total budget are required' });
    }
    
    // Run AI prediction
    const result = await AIService.predictBudgetAllocation(historicalData, totalBudget, periodDays || 30);
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    // Save allocation
    const allocationData = {
      totalBudget,
      allocationData: result.data.platformAllocation,
      predictionConfidence: result.data.confidenceScore,
      periodStart: new Date().toISOString().split('T')[0],
      periodEnd: new Date(Date.now() + (periodDays || 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };
    
    DatabaseService.createBudgetAllocation(req.session.userId, allocationData);
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
