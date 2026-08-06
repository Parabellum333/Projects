const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/', (req, res) => {
  res.render('pages/meeting-scheduler', { title: 'Meeting Scheduler' });
});

router.post('/schedule', async (req, res) => {
  try {
    const { title, participants, scheduledTime, duration, platform } = req.body;
    
    if (!title || !scheduledTime) {
      return res.status(400).json({ success: false, error: 'Title and scheduled time are required' });
    }

    // Generate meeting link based on platform
    let meetingLink = '';
    if (platform === 'zoom') {
      meetingLink = `https://zoom.us/j/${Math.random().toString().replace('0.', '')}`;
    } else if (platform === 'google') {
      meetingLink = `https://meet.google.com/${Math.random().toString(36).substring(7)}`;
    } else if (platform === 'teams') {
      meetingLink = `https://teams.microsoft.com/l/meetup-join/${Date.now()}`;
    }

    db.run(
      'INSERT INTO meetings (user_id, title, participants, scheduled_time, duration, platform, meeting_link, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [1, title, JSON.stringify(participants), scheduledTime, duration || 30, platform, meetingLink, 'scheduled'],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ success: false, error: err.message });
        }
        
        res.json({ 
          success: true, 
          meeting: {
            id: this.lastID,
            title,
            participants,
            scheduledTime,
            duration,
            platform,
            meetingLink
          }
        });
      }
    );
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/meetings', (req, res) => {
  db.all('SELECT * FROM meetings ORDER BY scheduled_time DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, meetings: rows });
  });
});

module.exports = router;
