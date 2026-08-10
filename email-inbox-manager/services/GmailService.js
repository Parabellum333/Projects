const { google } = require('googleapis');
const config = require('../config');
const User = require('../models/User');
const Email = require('../models/Email');
const OpenAIService = require('./OpenAIService');

class GmailService {
  constructor(accessToken, refreshToken) {
    this.oauth2Client = new google.auth.OAuth2(
      config.google.clientId,
      config.google.clientSecret,
      config.google.redirectUri
    );

    if (accessToken) {
      this.oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken
      });
    }

    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  /**
   * Get user's email address
   */
  async getUserEmail() {
    try {
      const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      return userInfo.data.email;
    } catch (error) {
      console.error('Error getting user email:', error.message);
      throw error;
    }
  }

  /**
   * Fetch emails from Gmail inbox
   * @param {number} maxResults - Maximum number of emails to fetch
   */
  async fetchEmails(maxResults = 50) {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        maxResults: maxResults,
        q: 'in:inbox'
      });

      const messages = response.data.messages || [];
      const emails = [];

      for (const message of messages) {
        const fullMessage = await this.gmail.users.messages.get({
          userId: 'me',
          id: message.id,
          format: 'full'
        });

        const emailData = this.parseEmail(fullMessage.data);
        if (emailData) {
          // Classify email using OpenAI
          const classification = await OpenAIService.classifyEmail(
            emailData.subject,
            emailData.body
          );

          emailData.category = classification.category;
          emailData.urgencyLevel = classification.urgencyLevel;

          emails.push(emailData);
        }
      }

      return emails;
    } catch (error) {
      console.error('Error fetching emails:', error.message);
      throw error;
    }
  }

  /**
   * Parse Gmail message into structured data
   */
  parseMessage(message) {
    try {
      const headers = message.payload.headers;
      const subject = headers.find(h => h.name === 'Subject')?.value || '';
      const from = headers.find(h => h.name === 'From')?.value || '';
      const to = headers.find(h => h.name === 'To')?.value || '';
      const date = headers.find(h => h.name === 'Date')?.value || '';

      // Extract body
      let body = '';
      if (message.payload.parts) {
        for (const part of message.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body.data) {
            body = Buffer.from(part.body.data, 'base64').toString('utf-8');
            break;
          }
        }
      } else if (message.payload.body.data) {
        body = Buffer.from(message.payload.body.data, 'base64').toString('utf-8');
      }

      return {
        gmailId: message.id,
        subject,
        sender: from,
        recipient: to,
        body: body.substring(0, 5000), // Limit body length
        receivedAt: new Date(date).toISOString(),
        isRead: !message.labelIds.includes('UNREAD')
      };
    } catch (error) {
      console.error('Error parsing message:', error.message);
      return null;
    }
  }

  parseEmail(messageData) {
    const parsed = this.parseMessage(messageData);
    if (!parsed) return null;

    return {
      ...parsed,
      category: 'social', // Default, will be updated by classification
      urgencyLevel: 'low' // Default, will be updated by classification
    };
  }

  /**
   * Send email reply
   * @param {string} to - Recipient email
   * @param {string} subject - Email subject
   * @param {string} body - Email body
   * @param {string} threadId - Thread ID for reply
   */
  async sendEmail(to, subject, body, threadId = null) {
    try {
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
      const messageParts = [
        'From: me',
        `To: ${to}`,
        'Content-Type: text/plain; charset=utf-8',
        `Subject: ${utf8Subject}`,
        '',
        body
      ];
      const message = messageParts.join('\n');
      const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const response = await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
          threadId: threadId || undefined
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error sending email:', error.message);
      throw error;
    }
  }

  /**
   * Mark email as read
   */
  async markAsRead(messageId) {
    try {
      await this.gmail.users.messages.modify({
        userId: 'me',
        id: messageId,
        requestBody: {
          removeLabelIds: ['UNREAD']
        }
      });
      return true;
    } catch (error) {
      console.error('Error marking email as read:', error.message);
      return false;
    }
  }

  /**
   * Process and store emails in database
   * @param {number} userId - User ID
   * @param {Array} emails - Array of email objects
   */
  async processAndStoreEmails(userId, emails) {
    const storedEmails = [];

    for (const email of emails) {
      try {
        // Check if email already exists
        const existing = Email.findByGmailId(email.gmailId);
        if (!existing) {
          const result = Email.create({
            userId,
            ...email
          });
          storedEmails.push({ ...email, dbId: result.lastInsertRowid });
        }
      } catch (error) {
        console.error('Error storing email:', error.message);
      }
    }

    return storedEmails;
  }

  /**
   * Generate auto-response for urgent email
   * @param {Object} email - Email object
   */
  async generateAutoResponse(email) {
    if (email.urgencyLevel !== 'high' && email.category !== 'urgent') {
      return null;
    }

    const responseText = await OpenAIService.generateResponse(
      email.subject,
      email.body,
      email.sender
    );

    return responseText;
  }
}

module.exports = GmailService;
