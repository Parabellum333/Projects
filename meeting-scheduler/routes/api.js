const express = require('express');
const router = express.Router();
const Meeting = require('../models/Meeting');
const GoogleCalendarService = require('../services/GoogleCalendarService');
const OutlookCalendarService = require('../services/OutlookCalendarService');
const AvailabilityService = require('../services/AvailabilityService');
const auth = require('./auth');

router.use(auth.isAuthenticated);

// GET /api/availability - Get user availability
router.get('/availability', async (req, res) => {
  try {
    const { start, end, provider } = req.query;
    const startDate = new Date(start || Date.now());
    const endDate = new Date(end || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)); // Default: next 7 days

    let busySlots = [];

    if (provider === 'google' && req.user.google_access_token) {
      const googleService = new GoogleCalendarService(req.user.google_access_token, req.user.google_refresh_token);
      const availability = await googleService.getAvailability(startDate, endDate);
      busySlots = availability.busySlots || [];
    } else if (provider === 'microsoft' && req.user.microsoft_access_token) {
      const outlookService = new OutlookCalendarService(req.user.microsoft_access_token);
      const availability = await outlookService.getAvailability(startDate, endDate);
      busySlots = availability.busySlots || [];
    }

    res.json({
      success: true,
      busySlots,
      startDate,
      endDate
    });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/availability/find-optimal - Find optimal meeting times
router.post('/find-optimal', async (req, res) => {
  try {
    const { participants, startDate, endDate, durationMinutes = 30 } = req.body;

    // Build participant list with current user
    const allParticipants = [
      {
        calendarProvider: req.body.provider || 'google',
        tokens: {
          accessToken: req.body.provider === 'microsoft' ? req.user.microsoft_access_token : req.user.google_access_token,
          refreshToken: req.body.provider === 'microsoft' ? req.user.microsoft_refresh_token : req.user.google_refresh_token
        }
      }
    ];

    const bestTimes = await AvailabilityService.getBestMeetingTimes(
      allParticipants,
      new Date(startDate),
      new Date(endDate),
      durationMinutes,
      5
    );

    res.json({
      success: true,
      availableSlots: bestTimes
    });
  } catch (error) {
    console.error('Error finding optimal times:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/meetings/upcoming - Get upcoming meetings
router.get('/meetings/upcoming', async (req, res) => {
  try {
    const meetings = await new Promise((resolve, reject) => {
      Meeting.getUpcomingMeetings(req.user.id, (err, meetings) => {
        if (err) reject(err);
        resolve(meetings);
      });
    });

    res.json({
      success: true,
      meetings: meetings.map(m => ({
        ...m,
        start_time_formatted: new Date(m.start_time).toLocaleString(),
        end_time_formatted: new Date(m.end_time).toLocaleString()
      }))
    });
  } catch (error) {
    console.error('Error fetching upcoming meetings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/calendar/events - Get calendar events
router.get('/calendar/events', async (req, res) => {
  try {
    const { start, end, provider } = req.query;
    const startDate = new Date(start || Date.now());
    const endDate = new Date(end || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)); // Default: next 30 days

    let events = [];

    if (provider === 'google' && req.user.google_access_token) {
      const googleService = new GoogleCalendarService(req.user.google_access_token, req.user.google_refresh_token);
      events = await googleService.getEvents(startDate, endDate);
    } else if (provider === 'microsoft' && req.user.microsoft_access_token) {
      const outlookService = new OutlookCalendarService(req.user.microsoft_access_token);
      events = await outlookService.getEvents(startDate, endDate);
    }

    res.json({
      success: true,
      events
    });
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
