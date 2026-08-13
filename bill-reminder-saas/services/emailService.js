const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

async function sendReminderEmail(to, bill, reminderType) {
  const daysMap = {
    '3days': '3 zile',
    '7days': '7 zile',
    '14days': '14 zile'
  };

  const daysText = daysMap[reminderType] || reminderType;
  
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: to,
    subject: `Memento plată factură: ${bill.title}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .bill-info { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #4F46E5; }
          .button { display: inline-block; background: #4F46E5; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔔 Memento de Plată</h1>
          </div>
          <div class="content">
            <p>Bună,</p>
            <p>Acesta este un memento prietenos că ai o factură restantă.</p>
            
            <div class="bill-info">
              <h3>Detalii Factură</h3>
              <p><strong>Titlu:</strong> ${bill.title}</p>
              <p><strong>Suma:</strong> ${bill.amount} ${bill.currency}</p>
              <p><strong>Data limită:</strong> ${new Date(bill.due_date).toLocaleDateString('ro-RO')}</p>
              <p><strong>Status:</strong> ${bill.status}</p>
              ${bill.notes ? `<p><strong>Note:</strong> ${bill.notes}</p>` : ''}
            </div>
            
            <p>Această factură a fost scadentă acum <strong>${daysText}</strong>.</p>
            
            ${bill.payment_link ? `
              <div style="text-align: center;">
                <a href="${bill.payment_link}" class="button">Plătește Acum</a>
              </div>
            ` : ''}
            
            <p>Dacă ai déjà efectuat plata, te rugăm să ignori acest mesaj sau să actualizezi statusul în dashboard.</p>
            
            <p>O zi frumoasă,<br>Echipa Bill Reminder</p>
            
            <div class="footer">
              <p>Acest email a fost trimis automat. Pentru a dezactiva memento-urile, conectează-te la contul tău.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendReminderEmail
};
