const { google } = require('googleapis');
const config = require('../config/config');

class GoogleCalendarService {
  constructor(accessToken, refreshToken) {
    this.oauth2Client = new google.auth.OAuth2(
      config.google.clientId,
      config.google.clientSecret,
      config.google.callbackURL
    );
    
    if (accessToken) {
      this.oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken
      });
    }
    
    this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
  }

  async getAvailability(startDate, endDate) {
    try {
      const response = await this.calendar.freebusy.query({
        requestBody: {
          timeMin: startDate.toISOString(),
          timeMax: endDate.toISOString(),
          items: [{ id: 'primary' }]
        }
      });
      
      const calendar = response.data.calendars.primary;
      const busySlots = calendar.busy || [];
      
      return {
        available: true,
        busySlots: busySlots.map(slot => ({
          start: new Date(slot.start),
          end: new Date(slot.end)
        }))
      };
    } catch (error) {
      console.error('Error fetching Google Calendar availability:', error);
      throw error;
    }
  }

  async createEvent(eventData) {
    try {
      const event = {
        summary: eventData.title,
        description: eventData.description || '',
        location: eventData.location || '',
        start: {
          dateTime: eventData.startTime.toISOString(),
          timeZone: 'UTC'
        },
        end: {
          dateTime: eventData.endTime.toISOString(),
          timeZone: 'UTC'
        },
        attendees: eventData.attendees?.map(email => ({ email })) || []
      };

      const response = await this.calendar.events.insert({
        calendarId: 'primary',
        requestBody: event,
        sendUpdates: 'all'
      });

      return {
        id: response.data.id,
        htmlLink: response.data.htmlLink,
        ...response.data
      };
    } catch (error) {
      console.error('Error creating Google Calendar event:', error);
      throw error;
    }
  }

  async updateEvent(eventId, eventData) {
    try {
      // First get the existing event
      const existingEvent = await this.calendar.events.get({
        calendarId: 'primary',
        eventId: eventId
      });

      const updatedEvent = {
        ...existingEvent.data,
        summary: eventData.title || existingEvent.data.summary,
        description: eventData.description || existingEvent.data.description,
        location: eventData.location || existingEvent.data.location,
        start: eventData.startTime ? {
          dateTime: eventData.startTime.toISOString(),
          timeZone: 'UTC'
        } : existingEvent.data.start,
        end: eventData.endTime ? {
          dateTime: eventData.endTime.toISOString(),
          timeZone: 'UTC'
        } : existingEvent.data.end
      };

      const response = await this.calendar.events.update({
        calendarId: 'primary',
        eventId: eventId,
        requestBody: updatedEvent,
        sendUpdates: 'all'
      });

      return response.data;
    } catch (error) {
      console.error('Error updating Google Calendar event:', error);
      throw error;
    }
  }

  async deleteEvent(eventId) {
    try {
      await this.calendar.events.delete({
        calendarId: 'primary',
        eventId: eventId,
        sendUpdates: 'all'
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      throw error;
    }
  }

  async getEvents(startDate, endDate) {
    try {
      const response = await this.calendar.events.list({
        calendarId: 'primary',
        timeMin: startDate.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime'
      });

      return response.data.items || [];
    } catch (error) {
      console.error('Error fetching Google Calendar events:', error);
      throw error;
    }
  }
}

module.exports = GoogleCalendarService;
