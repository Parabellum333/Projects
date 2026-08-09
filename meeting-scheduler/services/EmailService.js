const nodemailer = require('nodemailer');
const config = require('../config/config');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.email.smtpHost,
      port: config.email.smtpPort,
      secure: false,
      auth: {
        user: config.email.smtpUser,
        pass: config.email.smtpPass
      }
    });
  }

  async sendMeetingInvitation(meeting, participants) {
    const mailOptions = {
      from: config.email.from,
      to: participants.map(p => p.email).join(','),
      subject: `Meeting Invitation: ${meeting.title}`,
      html: this.generateInvitationHTML(meeting, participants)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Meeting invitation sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending meeting invitation:', error);
      throw error;
    }
  }

  async sendMeetingConfirmation(meeting, participantEmail) {
    const mailOptions = {
      from: config.email.from,
      to: participantEmail,
      subject: `Meeting Confirmed: ${meeting.title}`,
      html: this.generateConfirmationHTML(meeting)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Meeting confirmation sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending meeting confirmation:', error);
      throw error;
    }
  }

  async sendMeetingReminder(meeting, participantEmail) {
    const mailOptions = {
      from: config.email.from,
      to: participantEmail,
      subject: `Reminder: ${meeting.title} - Starting Soon`,
      html: this.generateReminderHTML(meeting)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Meeting reminder sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending meeting reminder:', error);
      throw error;
    }
  }

  generateInvitationHTML(meeting, participants) {
    const startDate = new Date(meeting.start_time).toLocaleString();
    const endDate = new Date(meeting.end_time).toLocaleString();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4A90E2; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .meeting-details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
          .detail-row { margin: 10px 0; }
          .label { font-weight: bold; color: #666; }
          .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
          .button { display: inline-block; padding: 10px 20px; background-color: #4A90E2; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Meeting Invitation</h1>
          </div>
          <div class="content">
            <p>You have been invited to attend the following meeting:</p>
            
            <div class="meeting-details">
              <div class="detail-row">
                <span class="label">Title:</span> ${meeting.title}
              </div>
              ${meeting.description ? `
              <div class="detail-row">
                <span class="label">Description:</span><br>${meeting.description}
              </div>
              ` : ''}
              <div class="detail-row">
                <span class="label">Start Time:</span> ${startDate}
              </div>
              <div class="detail-row">
                <span class="label">End Time:</span> ${endDate}
              </div>
              ${meeting.location ? `
              <div class="detail-row">
                <span class="label">Location:</span> ${meeting.location}
              </div>
              ` : ''}
              <div class="detail-row">
                <span class="label">Organizer:</span> ${meeting.organizer_email || meeting.organizer_name}
              </div>
            </div>
            
            <p>Please confirm your attendance by responding to this invitation.</p>
            
            <div style="text-align: center;">
              <a href="${config.appUrl}/meetings/${meeting.id}" class="button">View Meeting Details</a>
            </div>
          </div>
          <div class="footer">
            <p>This is an automated message from Meeting Scheduler</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  generateConfirmationHTML(meeting) {
    const startDate = new Date(meeting.start_time).toLocaleString();
    const endDate = new Date(meeting.end_time).toLocaleString();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #5CB85C; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .meeting-details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
          .detail-row { margin: 10px 0; }
          .label { font-weight: bold; color: #666; }
          .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Meeting Confirmed ✓</h1>
          </div>
          <div class="content">
            <p>Your meeting has been successfully scheduled:</p>
            
            <div class="meeting-details">
              <div class="detail-row">
                <span class="label">Title:</span> ${meeting.title}
              </div>
              <div class="detail-row">
                <span class="label">Start Time:</span> ${startDate}
              </div>
              <div class="detail-row">
                <span class="label">End Time:</span> ${endDate}
              </div>
              ${meeting.location ? `
              <div class="detail-row">
                <span class="label">Location:</span> ${meeting.location}
              </div>
              ` : ''}
            </div>
            
            <p>We look forward to seeing you there!</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Meeting Scheduler</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  generateReminderHTML(meeting) {
    const startDate = new Date(meeting.start_time).toLocaleString();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #F0AD4E; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .meeting-details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
          .detail-row { margin: 10px 0; }
          .label { font-weight: bold; color: #666; }
          .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Meeting Reminder</h1>
          </div>
          <div class="content">
            <p>This is a friendly reminder about your upcoming meeting:</p>
            
            <div class="meeting-details">
              <div class="detail-row">
                <span class="label">Title:</span> ${meeting.title}
              </div>
              <div class="detail-row">
                <span class="label">Start Time:</span> ${startDate}
              </div>
            </div>
            
            <p>See you soon!</p>
          </div>
          <div class="footer">
            <p>This is an automated message from Meeting Scheduler</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = EmailService;
