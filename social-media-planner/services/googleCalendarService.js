const { google } = require('googleapis');
const { db } = require('../config/database');

class GoogleCalendarService {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  getAuthUrl(userId) {
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state: userId.toString(),
      prompt: 'consent'
    });
  }

  async getTokens(code) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      return tokens;
    } catch (error) {
      console.error('Error getting tokens:', error);
      throw error;
    }
  }

  async setCredentials(userId, tokens) {
    this.oauth2Client.setCredentials(tokens);

    const expiresAt = tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null;

    // Save or update tokens in database
    const stmt = db.prepare(`
      INSERT INTO google_tokens (user_id, access_token, refresh_token, expires_at, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        access_token = excluded.access_token,
        refresh_token = excluded.refresh_token,
        expires_at = excluded.expires_at,
        updated_at = CURRENT_TIMESTAMP
    `);

    stmt.run(
      userId,
      tokens.access_token,
      tokens.refresh_token,
      expiresAt
    );
  }

  async getCredentials(userId) {
    const stmt = db.prepare('SELECT * FROM google_tokens WHERE user_id = ?');
    const tokenData = stmt.get(userId);

    if (!tokenData) {
      return null;
    }

    this.oauth2Client.setCredentials({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expiry_date: new Date(tokenData.expires_at).getTime()
    });

    return this.oauth2Client;
  }

  async createEvent(userId, eventDetails) {
    try {
      const auth = await this.getCredentials(userId);
      if (!auth) {
        throw new Error('Google Calendar not connected');
      }

      const calendar = google.calendar({ version: 'v3', auth });

      const event = {
        summary: eventDetails.title || 'Social Media Post',
        description: eventDetails.description || eventDetails.content,
        start: {
          dateTime: eventDetails.startTime,
          timeZone: eventDetails.timeZone || 'Europe/Bucharest'
        },
        end: {
          dateTime: eventDetails.endTime || eventDetails.startTime,
          timeZone: eventDetails.timeZone || 'Europe/Bucharest'
        },
        colorId: eventDetails.colorId || '9',
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 }
          ]
        }
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: event
      });

      return {
        success: true,
        eventId: response.data.id,
        htmlLink: response.data.htmlLink
      };
    } catch (error) {
      console.error('Error creating Google Calendar event:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getEvents(userId, timeMin, timeMax) {
    try {
      const auth = await this.getCredentials(userId);
      if (!auth) {
        return { events: [] };
      }

      const calendar = google.calendar({ version: 'v3', auth });

      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: timeMin,
        timeMax: timeMax,
        singleEvents: true,
        orderBy: 'startTime'
      });

      return {
        success: true,
        events: response.data.items || []
      };
    } catch (error) {
      console.error('Error getting Google Calendar events:', error);
      return {
        success: false,
        error: error.message,
        events: []
      };
    }
  }

  async deleteEvent(userId, eventId) {
    try {
      const auth = await this.getCredentials(userId);
      if (!auth) {
        throw new Error('Google Calendar not connected');
      }

      const calendar = google.calendar({ version: 'v3', auth });

      await calendar.events.delete({
        calendarId: 'primary',
        eventId: eventId
      });

      return { success: true };
    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async disconnect(userId) {
    const stmt = db.prepare('DELETE FROM google_tokens WHERE user_id = ?');
    stmt.run(userId);
    return { success: true };
  }
}

module.exports = new GoogleCalendarService();
