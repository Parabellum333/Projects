const express = require('express');
const router = express.Router();
const LeadModel = require('../models/Lead');
const CommentModel = require('../models/Comment');
const DMLogModel = require('../models/DMLog');

/**
 * GET /api/stats
 * Get overall statistics for the dashboard
 */
router.get('/stats', (req, res) => {
  try {
    const leadStats = LeadModel.getStats();
    const totalComments = CommentModel.getTotalCount();
    const processedComments = CommentModel.getProcessedCount();
    const totalDmLogs = DMLogModel.getTotalCount();
    const successfulDms = DMLogModel.getSuccessCount();
    const failedDms = DMLogModel.getErrorCount();
    const dmsLastHour = DMLogModel.getCountInLastHour();

    res.json({
      success: true,
      data: {
        leads: leadStats,
        comments: {
          total: totalComments,
          processed: processedComments,
          pending: totalComments - processedComments,
        },
        dmLogs: {
          total: totalDmLogs,
          successful: successfulDms,
          failed: failedDms,
          successRate: totalDmLogs > 0 ? ((successfulDms / totalDmLogs) * 100).toFixed(2) : 0,
          lastHour: dmsLastHour,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
    });
  }
});

/**
 * GET /api/stats/leads
 * Get detailed lead statistics
 */
router.get('/stats/leads', (req, res) => {
  try {
    const stats = LeadModel.getStats();
    const recentLeads = LeadModel.getRecentLeads(7);
    
    // Calculate daily breakdown for the last 7 days
    const dailyBreakdown = [];
    for (let i = 6; i >= 0; i--) {
      const dayLeads = LeadModel.getRecentLeads(i + 1).length - 
                       LeadModel.getRecentLeads(i).length;
      const date = new Date();
      date.setDate(date.getDate() - i);
      dailyBreakdown.push({
        date: date.toLocaleDateString('ro-RO'),
        count: dayLeads,
      });
    }

    res.json({
      success: true,
      data: {
        ...stats,
        dailyBreakdown,
      },
    });
  } catch (error) {
    console.error('Error fetching lead stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lead statistics',
    });
  }
});

/**
 * GET /api/leads
 * Get all leads with pagination
 */
router.get('/leads', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    const leads = LeadModel.getAll(limit, offset);
    const total = LeadModel.getTotalCount();

    res.json({
      success: true,
      data: {
        leads,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leads',
    });
  }
});

/**
 * GET /api/leads/:id
 * Get a specific lead by ID
 */
router.get('/leads/:id', (req, res) => {
  try {
    const lead = LeadModel.getById(req.params.id);
    
    if (!lead) {
      return res.status(404).json({
        success: false,
        error: 'Lead not found',
      });
    }

    // Get DM logs for this lead
    const dmLogs = DMLogModel.getByTikTokUserId(lead.tiktok_user_id);

    res.json({
      success: true,
      data: {
        lead,
        dmLogs,
      },
    });
  } catch (error) {
    console.error('Error fetching lead:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lead',
    });
  }
});

/**
 * GET /api/comments
 * Get recent comments
 */
router.get('/comments', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const unprocessed = CommentModel.getUnprocessed().slice(0, limit);
    const totalCount = CommentModel.getTotalCount();
    const processedCount = CommentModel.getProcessedCount();

    res.json({
      success: true,
      data: {
        unprocessed,
        pagination: {
          total: totalCount,
          processed: processedCount,
          unprocessed: totalCount - processedCount,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch comments',
    });
  }
});

/**
 * GET /api/dm-logs
 * Get recent DM logs
 */
router.get('/dm-logs', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const logs = DMLogModel.getRecent(limit);

    res.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    console.error('Error fetching DM logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch DM logs',
    });
  }
});

module.exports = router;
