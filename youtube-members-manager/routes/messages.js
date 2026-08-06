const express = require('express');
const router = express.Router();
const ScheduledMessageService = require('../services/scheduledMessageService');
const EmailService = require('../services/emailService');
const MemberService = require('../services/memberService');

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/auth/google');
};

// Get all scheduled messages
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const messages = await ScheduledMessageService.getScheduledMessages('pending');
    res.render('messages/scheduled', { messages });
  } catch (error) {
    console.error('Error fetching scheduled messages:', error.message);
    res.render('messages/scheduled', { messages: [], error: 'Error loading messages' });
  }
});

// Create new scheduled message
router.post('/schedule', isAuthenticated, async (req, res) => {
  try {
    const { memberId, messageType, messageContent, scheduledFor } = req.body;
    
    await ScheduledMessageService.createScheduledMessage(
      memberId,
      messageType,
      messageContent,
      scheduledFor
    );
    
    res.redirect('/messages/scheduled');
  } catch (error) {
    console.error('Error scheduling message:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Schedule birthday message
router.post('/schedule-birthday', isAuthenticated, async (req, res) => {
  try {
    const { memberId } = req.body;
    const member = await MemberService.getMemberById(memberId);
    
    if (member && member.birthday) {
      const birthday = new Date(member.birthday);
      const currentYear = new Date().getFullYear();
      birthday.setFullYear(currentYear);
      
      // If birthday already passed this year, schedule for next year
      if (birthday < new Date()) {
        birthday.setFullYear(currentYear + 1);
      }
      
      await ScheduledMessageService.createScheduledMessage(
        memberId,
        'birthday',
        `La mulți ani, ${member.name}! 🎂`,
        birthday.toISOString()
      );
      
      res.json({ success: true, message: 'Birthday message scheduled' });
    } else {
      res.status(400).json({ success: false, error: 'Member has no birthday set' });
    }
  } catch (error) {
    console.error('Error scheduling birthday message:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cancel scheduled message
router.delete('/:id', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    await ScheduledMessageService.deleteScheduledMessage(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting scheduled message:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get message logs
router.get('/logs', isAuthenticated, async (req, res) => {
  try {
    const logs = await ScheduledMessageService.getMessageLogs(null, 100);
    res.render('messages/logs', { logs });
  } catch (error) {
    console.error('Error fetching message logs:', error.message);
    res.render('messages/logs', { logs: [], error: 'Error loading logs' });
  }
});

module.exports = router;
