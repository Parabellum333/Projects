const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Verify connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.log('Email transporter error:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

/**
 * Send review request email
 */
async function sendReviewRequest(emailData) {
  const { to, customerName, productName, productImage, reviewLink, shopName } = emailData;

  const mailOptions = {
    from: process.env.EMAIL_FROM || 'reviews@yourapp.com',
    to: to,
    subject: emailData.subject || 'We would love your review!',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; padding: 20px 0; }
            .product-image { max-width: 200px; height: auto; margin: 20px auto; display: block; }
            .button { 
              display: inline-block; 
              padding: 12px 30px; 
              background-color: #3b82f6; 
              color: white; 
              text-decoration: none; 
              border-radius: 5px; 
              margin: 20px 0;
              font-weight: bold;
            }
            .button:hover { background-color: #2563eb; }
            .footer { 
              margin-top: 30px; 
              padding-top: 20px; 
              border-top: 1px solid #eee; 
              font-size: 12px; 
              color: #666; 
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>${shopName || 'Our Store'}</h2>
            </div>
            
            <p>Hi ${customerName || 'there'}!</p>
            
            <p>Thank you for your recent purchase! We hope you're loving your new item.</p>
            
            <p>We'd really appreciate it if you could take a moment to share your experience with other customers.</p>
            
            ${productImage ? `<img src="${productImage}" alt="${productName}" class="product-image">` : ''}
            
            ${productName ? `<p><strong>Product:</strong> ${productName}</p>` : ''}
            
            <div style="text-align: center;">
              <a href="${reviewLink}" class="button">Write a Review</a>
            </div>
            
            <p>As a thank you, you'll earn loyalty points for your review!</p>
            
            <div class="footer">
              <p>This email was sent because you recently made a purchase from ${shopName || 'our store'}.</p>
              <p>If you have any questions, please contact our support team.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendReviewRequest,
  transporter,
};
