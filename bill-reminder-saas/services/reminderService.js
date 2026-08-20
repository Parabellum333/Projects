const cron = require('node-cron');
const db = require('../config/database');
const { sendReminderEmail } = require('./emailService');

function initializeCronJobs() {
  // Run every day at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('Running daily reminder check...');
    await checkAndSendReminders();
  });

  console.log('Cron jobs initialized');
}

async function checkAndSendReminders() {
  const today = new Date();
  
  // Get all pending and reminded bills that are overdue
  const query = `
    SELECT b.*, u.email, u.name as user_name
    FROM bills b
    JOIN users u ON b.user_id = u.id
    WHERE b.status IN ('pending', 'reminded', 'overdue')
    AND b.due_date < datetime('now')
  `;

  return new Promise((resolve, reject) => {
    db.all(query, [], async (err, bills) => {
      if (err) {
        console.error('Error fetching bills:', err);
        reject(err);
        return;
      }

      console.log(`Found ${bills.length} overdue bills to check`);

      for (const bill of bills) {
        await processBill(bill, today);
      }

      resolve(bills.length);
    });
  });
}

async function processBill(bill, today) {
  const dueDate = new Date(bill.due_date);
  const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));

  console.log(`Processing bill ${bill.id}: ${bill.title}, days overdue: ${daysOverdue}`);

  // Update status to overdue if still pending
  if (bill.status === 'pending' && daysOverdue > 0) {
    await updateBillStatus(bill.id, 'overdue');
  }

  // Send reminders based on days overdue
  if (daysOverdue >= 3 && !bill.reminder_3days_sent) {
    await sendReminder(bill, '3days');
  }

  if (daysOverdue >= 7 && !bill.reminder_7days_sent) {
    await sendReminder(bill, '7days');
  }

  if (daysOverdue >= 14 && !bill.reminder_14days_sent) {
    await sendReminder(bill, '14days');
  }
}

async function sendReminder(bill, reminderType) {
  console.log(`Sending ${reminderType} reminder for bill ${bill.id}`);

  const result = await sendReminderEmail(bill.email, bill, reminderType);

  if (result.success) {
    // Update bill reminder flag
    const flagColumn = `reminder_${reminderType}_sent`;
    
    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE bills SET ${flagColumn} = 1, last_reminder_sent = datetime('now'), status = 'reminded' WHERE id = ?`,
        [bill.id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Log the reminder
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO reminders_log (bill_id, reminder_type, email_status) VALUES (?, ?, ?)`,
        [bill.id, reminderType, 'sent'],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    console.log(`Reminder ${reminderType} sent successfully for bill ${bill.id}`);
  } else {
    console.error(`Failed to send reminder ${reminderType} for bill ${bill.id}:`, result.error);
  }
}

function updateBillStatus(billId, status) {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE bills SET status = ?, updated_at = datetime('now') WHERE id = ?`,
      [status, billId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

module.exports = {
  initializeCronJobs,
  checkAndSendReminders
};
