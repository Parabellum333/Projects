const express = require('express');
const router = express.Router();
const MemberService = require('../services/memberService');
const EmailService = require('../services/emailService');
const ScheduledMessageService = require('../services/scheduledMessageService');

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/auth/google');
};

// Get all members
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const members = await MemberService.getAllMembers();
    res.render('members/index', { members });
  } catch (error) {
    console.error('Error fetching members:', error.message);
    res.render('members/index', { members: [], error: 'Error loading members' });
  }
});

// Add new member manually
router.post('/add', isAuthenticated, async (req, res) => {
  try {
    const { id, name, email, joined_at, tier, duration_months, birthday } = req.body;
    
    await MemberService.addMember({
      id: id || `manual_${Date.now()}`,
      channel_id: req.user.profile.id,
      name,
      email,
      joined_at: joined_at || new Date().toISOString(),
      tier,
      duration_months: parseInt(duration_months) || 0,
      birthday
    });
    
    // Send welcome email if email is provided
    if (email) {
      await EmailService.sendWelcomeEmail(email, name);
    }
    
    res.redirect('/members');
  } catch (error) {
    console.error('Error adding member:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update member
router.put('/:id', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    await MemberService.updateMember(id, updates);
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating member:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete member
router.delete('/:id', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    await MemberService.deleteMember(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting member:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export members to CSV
router.get('/export/csv', isAuthenticated, async (req, res) => {
  try {
    const filePath = './exports/members_export.csv';
    const result = await MemberService.exportToCSV(filePath);
    res.download(filePath, 'members_export.csv');
  } catch (error) {
    console.error('Error exporting CSV:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Schedule message for member
router.post('/:id/schedule-message', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const { messageType, messageContent, scheduledFor } = req.body;
    
    await ScheduledMessageService.createScheduledMessage(
      id,
      messageType,
      messageContent,
      scheduledFor
    );
    
    res.json({ success: true, message: 'Message scheduled successfully' });
  } catch (error) {
    console.error('Error scheduling message:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send welcome message manually
router.post('/:id/send-welcome', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;
    const member = await MemberService.getMemberById(id);
    
    if (member && member.email) {
      const result = await EmailService.sendWelcomeEmail(member.email, member.name);
      
      if (result.success) {
        await ScheduledMessageService.logMessage(id, 'welcome', 'Welcome email sent');
        await MemberService.updateMember(id, { last_message_sent: new Date().toISOString() });
      }
      
      res.json(result);
    } else {
      res.status(400).json({ success: false, error: 'Member has no email address' });
    }
  } catch (error) {
    console.error('Error sending welcome message:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
