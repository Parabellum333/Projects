const express = require('express');
const Member = require('../models/Member');
const YouTubeService = require('../services/YouTubeService');

const router = express.Router();

const youtubeService = new YouTubeService(process.env.YOUTUBE_API_KEY);

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get all members for a channel
router.get('/channel/:channelId', requireAuth, async (req, res) => {
  try {
    const { channelId } = req.params;
    
    // Get members from database
    let members = Member.findByChannelId(channelId);

    // If no members in DB, try to fetch from YouTube API
    if (members.length === 0 && req.session.user?.accessToken) {
      const ytMembers = await youtubeService.getMembers(
        channelId,
        req.session.user.accessToken
      );
      
      // Cache members in database
      for (const member of ytMembers) {
        Member.create({
          member_id: member.id,
          channel_id: channelId,
          member_name: member.snippet?.displayName,
          membership_level: member.snippet?.memberLevelName,
          joined_at: member.snippet?.joinedAt
        });
      }
      
      members = Member.findByChannelId(channelId);
    }

    res.json({
      channelId,
      members,
      totalMembers: members.length
    });
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Failed to get members' });
  }
});

// Get member stats for a channel
router.get('/stats/:channelId', requireAuth, (req, res) => {
  try {
    const { channelId } = req.params;
    
    const stats = Member.getStats(channelId);
    
    res.json({
      channelId,
      stats: stats || { total_members: 0, active_members: 0, cancelled_members: 0 }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Get members by level
router.get('/level/:channelId/:level', requireAuth, (req, res) => {
  try {
    const { channelId, level } = req.params;
    
    const members = Member.getByLevel(channelId, level);
    
    res.json({
      channelId,
      level,
      members,
      count: members.length
    });
  } catch (error) {
    console.error('Get members by level error:', error);
    res.status(500).json({ error: 'Failed to get members' });
  }
});

// Update member status
router.put('/:memberId/status', requireAuth, async (req, res) => {
  try {
    const { memberId } = req.params;
    const { status } = req.body;

    if (!['active', 'cancelled', 'expired'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    Member.updateStatus(memberId, status);

    res.json({
      success: true,
      memberId,
      newStatus: status
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Add a new member manually
router.post('/', requireAuth, async (req, res) => {
  try {
    const { member_id, channel_id, member_name, member_email, membership_level, joined_at } = req.body;

    if (!member_id || !channel_id) {
      return res.status(400).json({ error: 'Member ID and Channel ID required' });
    }

    const result = Member.create({
      member_id,
      channel_id,
      member_name,
      member_email,
      membership_level,
      joined_at
    });

    res.json({
      success: true,
      memberId: result.lastInsertRowid,
      message: 'Member added successfully'
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Failed to add member' });
  }
});

module.exports = router;
