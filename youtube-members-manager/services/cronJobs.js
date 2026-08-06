const cron = require('node-cron');
const ScheduledMessageService = require('./services/scheduledMessageService');
const EmailService = require('./services/emailService');
const MemberService = require('./services/memberService');
const ReportService = require('./services/reportService');

// Check for due messages every minute
cron.schedule('* * * * *', async () => {
  console.log('Checking for due scheduled messages...');
  
  try {
    const dueMessages = await ScheduledMessageService.getDueMessages();
    
    for (const message of dueMessages) {
      try {
        let result;
        
        switch (message.message_type) {
          case 'birthday':
            result = await EmailService.sendBirthdayEmail(message.email, message.name);
            break;
          case 'welcome':
            result = await EmailService.sendWelcomeEmail(message.email, message.name);
            break;
          case 'custom':
          default:
            result = await EmailService.sendScheduledEmail(
              message.email,
              message.name,
              message.message_content,
              'Mesaj special pentru tine'
            );
            break;
        }
        
        if (result.success) {
          await ScheduledMessageService.updateMessageStatus(message.id, 'sent');
          await ScheduledMessageService.logMessage(
            message.member_id,
            message.message_type,
            message.message_content,
            'sent'
          );
          console.log(`Message sent to ${message.name}: ${message.message_type}`);
        } else {
          console.error(`Failed to send message to ${message.name}:`, result.error);
        }
      } catch (error) {
        console.error(`Error processing message for ${message.name}:`, error.message);
      }
    }
  } catch (error) {
    console.error('Error checking scheduled messages:', error.message);
  }
});

// Generate monthly report on the 1st of each month at 9 AM
cron.schedule('0 9 1 * *', async () => {
  console.log('Generating monthly report...');
  
  try {
    const now = new Date();
    const lastMonth = now.getMonth() === 0 ? 12 : now.getMonth();
    const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    
    await ReportService.generateMonthlyReport(year, lastMonth);
    console.log('Monthly report generated successfully');
  } catch (error) {
    console.error('Error generating monthly report:', error.message);
  }
});

// Check for birthdays daily at 8 AM
cron.schedule('0 8 * * *', async () => {
  console.log('Checking for birthdays today...');
  
  try {
    const members = await MemberService.getMembersWithBirthdaysThisMonth();
    const today = new Date().getDate();
    
    for (const member of members) {
      const birthday = new Date(member.birthday);
      if (birthday.getDate() === today) {
        // Send birthday email
        const result = await EmailService.sendBirthdayEmail(member.email, member.name);
        
        if (result.success) {
          await ScheduledMessageService.logMessage(member.id, 'birthday', 'La mulți ani!', 'sent');
          console.log(`Birthday email sent to ${member.name}`);
        }
      }
    }
  } catch (error) {
    console.error('Error checking birthdays:', error.message);
  }
});

console.log('Cron jobs initialized successfully');
