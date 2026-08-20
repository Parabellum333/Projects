const { Client } = require('@microsoft/microsoft-graph-client');
const { ClientSecretCredential } = require('@azure/identity');
const config = require('../config/config');

class OutlookCalendarService {
  constructor(accessToken) {
    this.client = Client.init({
      authProvider: (done) => {
        done(null, accessToken);
      }
    });
  }

  static createWithClientSecret() {
    const credential = new ClientSecretCredential(
      config.azureAd.tenantId,
      config.azureAd.clientId,
      config.azureAd.clientSecret
    );
    
    return Client.init({
      authProvider: async (done) => {
        try {
          const token = await credential.getToken('https://graph.microsoft.com/.default');
          done(null, token.token);
        } catch (error) {
          done(error, null);
        }
      }
    });
  }

  async getAvailability(startDate, endDate) {
    try {
      const response = await this.client.api('/me/calendarview')
        .query({
          startDateTime: startDate.toISOString(),
          endDateTime: endDate.toISOString()
        })
        .get();

      const busySlots = response.value.map(event => ({
        start: new Date(event.start.dateTime),
        end: new Date(event.end.dateTime),
        subject: event.subject
      }));

      return {
        available: true,
        busySlots
      };
    } catch (error) {
      console.error('Error fetching Outlook Calendar availability:', error);
      throw error;
    }
  }

  async createEvent(eventData) {
    try {
      const event = {
        subject: eventData.title,
        body: {
          contentType: 'HTML',
          content: eventData.description || ''
        },
        location: eventData.location ? {
          displayName: eventData.location
        } : undefined,
        start: {
          dateTime: eventData.startTime.toISOString().replace('Z', ''),
          timeZone: 'UTC'
        },
        end: {
          dateTime: eventData.endTime.toISOString().replace('Z', ''),
          timeZone: 'UTC'
        },
        attendees: eventData.attendees?.map(email => ({
          emailAddress: {
            address: email,
            name: email
          },
          type: 'required'
        })) || [],
        sendInvitations: true
      };

      const response = await this.client.api('/me/events')
        .post(event);

      return {
        id: response.id,
        webLink: response.webLink,
        ...response
      };
    } catch (error) {
      console.error('Error creating Outlook Calendar event:', error);
      throw error;
    }
  }

  async updateEvent(eventId, eventData) {
    try {
      const updateData = {};
      
      if (eventData.title) updateData.subject = eventData.title;
      if (eventData.description) {
        updateData.body = {
          contentType: 'HTML',
          content: eventData.description
        };
      }
      if (eventData.location) {
        updateData.location = {
          displayName: eventData.location
        };
      }
      if (eventData.startTime) {
        updateData.start = {
          dateTime: eventData.startTime.toISOString().replace('Z', ''),
          timeZone: 'UTC'
        };
      }
      if (eventData.endTime) {
        updateData.end = {
          dateTime: eventData.endTime.toISOString().replace('Z', ''),
          timeZone: 'UTC'
        };
      }

      const response = await this.client.api(`/me/events/${eventId}`)
        .patch(updateData);

      return response;
    } catch (error) {
      console.error('Error updating Outlook Calendar event:', error);
      throw error;
    }
  }

  async deleteEvent(eventId) {
    try {
      await this.client.api(`/me/events/${eventId}`)
        .delete();
      return { success: true };
    } catch (error) {
      console.error('Error deleting Outlook Calendar event:', error);
      throw error;
    }
  }

  async getEvents(startDate, endDate) {
    try {
      const response = await this.client.api('/me/calendarview')
        .query({
          startDateTime: startDate.toISOString(),
          endDateTime: endDate.toISOString()
        })
        .get();

      return response.value || [];
    } catch (error) {
      console.error('Error fetching Outlook Calendar events:', error);
      throw error;
    }
  }
}

module.exports = OutlookCalendarService;
