const express = require('express');
const router = express.Router();
const Meeting = require('../models/Meeting');
const GoogleCalendarService = require('../services/GoogleCalendarService');
const OutlookCalendarService = require('../services/OutlookCalendarService');
const AvailabilityService = require('../services/AvailabilityService');
const EmailService = require('../services/EmailService');
const auth = require('./auth');

// Middleware to ensure authentication
router.use(auth.isAuthenticated);

// GET /meetings - List all meetings for user
router.get('/', async (req, res) => {
  try {
    const meetings = await new Promise((resolve, reject) => {
      Meeting.findByUserId(req.user.id, (err, meetings) => {
        if (err) reject(err);
        resolve(meetings);
      });
    });

    res.render('meetings/index', {
      title: 'My Meetings',
      user: req.user,
      meetings: meetings.map(m => ({
        ...m,
        start_time_formatted: new Date(m.start_time).toLocaleString(),
        end_time_formatted: new Date(m.end_time).toLocaleString()
      }))
    });
  } catch (error) {
    console.error('Error fetching meetings:', error);
    res.status(500).send('Error loading meetings');
  }
});

// GET /meetings/new - Show form to create new meeting
router.get('/new', (req, res) => {
  res.render('meetings/new', {
    title: 'Schedule Meeting',
    user: req.user,
    meeting: {}
  });
});

// POST /meetings - Create new meeting
router.post('/', async (req, res) => {
  try {
    const { title, description, start_time, end_time, location, calendar_provider, participants } = req.body;

    // Create event in external calendar
    let calendarEventId = null;
    
    if (calendar_provider === 'google' && req.user.google_access_token) {
      const googleService = new GoogleCalendarService(req.user.google_access_token, req.user.google_refresh_token);
      const eventData = {
        title,
        description,
        startTime: new Date(start_time),
        endTime: new Date(end_time),
        location,
        attendees: participants ? participants.split(',').map(e => e.trim()) : []
      };
      
      const event = await googleService.createEvent(eventData);
      calendarEventId = event.id;
    } else if (calendar_provider === 'microsoft' && req.user.microsoft_access_token) {
      const outlookService = new OutlookCalendarService(req.user.microsoft_access_token);
      const eventData = {
        title,
        description,
        startTime: new Date(start_time),
        endTime: new Date(end_time),
        location,
        attendees: participants ? participants.split(',').map(e => e.trim()) : []
      };
      
      const event = await outlookService.createEvent(eventData);
      calendarEventId = event.id;
    }

    // Save meeting to database
    const meetingData = {
      user_id: req.user.id,
      title,
      description,
      start_time,
      end_time,
      location,
      calendar_provider,
      calendar_event_id: calendarEventId
    };

    const meeting = await new Promise((resolve, reject) => {
      Meeting.create(meetingData, (err, meeting) => {
        if (err) reject(err);
        resolve(meeting);
      });
    });

    // Add participants
    if (participants) {
      const participantList = participants.split(',').map(e => e.trim());
      for (const email of participantList) {
        await new Promise((resolve, reject) => {
          Meeting.addParticipant(meeting.id, { email, calendar_provider }, (err) => {
            if (err) reject(err);
            resolve();
          });
        });
      }
    }

    // Send email invitations
    if (participants && process.env.SMTP_HOST) {
      const emailService = new EmailService();
      const participantList = participants.split(',').map(e => ({ email: e.trim() }));
      
      try {
        await emailService.sendMeetingInvitation({
          ...meeting,
          organizer_email: req.user.email,
          organizer_name: req.user.name
        }, participantList);
      } catch (emailError) {
        console.error('Failed to send email invitations:', emailError);
      }
    }

    res.redirect('/meetings');
  } catch (error) {
    console.error('Error creating meeting:', error);
    res.status(500).send('Error creating meeting');
  }
});

// GET /meetings/:id - View meeting details
router.get('/:id', async (req, res) => {
  try {
    const meeting = await new Promise((resolve, reject) => {
      Meeting.findById(req.params.id, (err, meeting) => {
        if (err) reject(err);
        resolve(meeting);
      });
    });

    if (!meeting || meeting.user_id !== req.user.id) {
      return res.status(404).send('Meeting not found');
    }

    const participants = await new Promise((resolve, reject) => {
      Meeting.getParticipants(meeting.id, (err, participants) => {
        if (err) reject(err);
        resolve(participants);
      });
    });

    res.render('meetings/show', {
      title: meeting.title,
      user: req.user,
      meeting: {
        ...meeting,
        start_time_formatted: new Date(meeting.start_time).toLocaleString(),
        end_time_formatted: new Date(meeting.end_time).toLocaleString()
      },
      participants
    });
  } catch (error) {
    console.error('Error fetching meeting:', error);
    res.status(500).send('Error loading meeting');
  }
});

// GET /meetings/:id/edit - Show form to edit meeting
router.get('/:id/edit', async (req, res) => {
  try {
    const meeting = await new Promise((resolve, reject) => {
      Meeting.findById(req.params.id, (err, meeting) => {
        if (err) reject(err);
        resolve(meeting);
      });
    });

    if (!meeting || meeting.user_id !== req.user.id) {
      return res.status(404).send('Meeting not found');
    }

    res.render('meetings/edit', {
      title: 'Edit Meeting',
      user: req.user,
      meeting: {
        ...meeting,
        start_time: new Date(meeting.start_time).toISOString().slice(0, 16),
        end_time: new Date(meeting.end_time).toISOString().slice(0, 16)
      }
    });
  } catch (error) {
    console.error('Error fetching meeting:', error);
    res.status(500).send('Error loading meeting');
  }
});

// PUT /meetings/:id - Update meeting
router.put('/:id', async (req, res) => {
  try {
    const meeting = await new Promise((resolve, reject) => {
      Meeting.findById(req.params.id, (err, meeting) => {
        if (err) reject(err);
        resolve(meeting);
      });
    });

    if (!meeting || meeting.user_id !== req.user.id) {
      return res.status(404).send('Meeting not found');
    }

    const { title, description, start_time, end_time, location, status } = req.body;

    // Update in external calendar
    if (meeting.calendar_provider === 'google' && meeting.calendar_event_id && req.user.google_access_token) {
      const googleService = new GoogleCalendarService(req.user.google_access_token, req.user.google_refresh_token);
      await googleService.updateEvent(meeting.calendar_event_id, {
        title,
        description,
        startTime: new Date(start_time),
        endTime: new Date(end_time),
        location
      });
    } else if (meeting.calendar_provider === 'microsoft' && meeting.calendar_event_id && req.user.microsoft_access_token) {
      const outlookService = new OutlookCalendarService(req.user.microsoft_access_token);
      await outlookService.updateEvent(meeting.calendar_event_id, {
        title,
        description,
        startTime: new Date(start_time),
        endTime: new Date(end_time),
        location
      });
    }

    // Update in database
    await new Promise((resolve, reject) => {
      Meeting.update(req.params.id, { title, description, start_time, end_time, location, status }, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    res.redirect(`/meetings/${req.params.id}`);
  } catch (error) {
    console.error('Error updating meeting:', error);
    res.status(500).send('Error updating meeting');
  }
});

// DELETE /meetings/:id - Delete meeting
router.delete('/:id', async (req, res) => {
  try {
    const meeting = await new Promise((resolve, reject) => {
      Meeting.findById(req.params.id, (err, meeting) => {
        if (err) reject(err);
        resolve(meeting);
      });
    });

    if (!meeting || meeting.user_id !== req.user.id) {
      return res.status(404).send('Meeting not found');
    }

    // Delete from external calendar
    if (meeting.calendar_provider === 'google' && meeting.calendar_event_id && req.user.google_access_token) {
      const googleService = new GoogleCalendarService(req.user.google_access_token, req.user.google_refresh_token);
      await googleService.deleteEvent(meeting.calendar_event_id);
    } else if (meeting.calendar_provider === 'microsoft' && meeting.calendar_event_id && req.user.microsoft_access_token) {
      const outlookService = new OutlookCalendarService(req.user.microsoft_access_token);
      await outlookService.deleteEvent(meeting.calendar_event_id);
    }

    // Delete from database
    await new Promise((resolve, reject) => {
      Meeting.delete(req.params.id, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    res.redirect('/meetings');
  } catch (error) {
    console.error('Error deleting meeting:', error);
    res.status(500).send('Error deleting meeting');
  }
});

module.exports = router;
