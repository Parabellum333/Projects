const nodemailer = require('nodemailer');

// Configurare transporter SMTP
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true pentru port 465, false pentru alte porturi
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

/**
 * Trimite email de solicitare recenzie
 */
async function sendReviewRequestEmail({ customerEmail, customerName, productName, productImage, reviewLink }) {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: `"Recenzii Magazine" <${process.env.SMTP_USER}>`,
    to: customerEmail,
    subject: `Cum ți se pare ${productName}? Lasă-ne o recenzie! 🌟`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; padding: 20px 0; }
            .product-image { width: 200px; height: 200px; object-fit: cover; border-radius: 8px; margin: 20px 0; }
            .button { 
              display: inline-block; 
              padding: 14px 28px; 
              background-color: #3b82f6; 
              color: white; 
              text-decoration: none; 
              border-radius: 6px; 
              font-weight: bold;
              margin: 20px 0;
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
            .stars { color: #fbbf24; font-size: 24px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Ne păreri despre achiziția ta! 🎉</h1>
            </div>
            
            <p>Bună ${customerName || 'dragă client'},</p>
            
            <p>Sperăm că te bucuri de produsul tău! Ne-ar plăcea foarte mult să auzim părerea ta.</p>
            
            ${productImage ? `<img src="${productImage}" alt="${productName}" class="product-image">` : ''}
            
            <h2>${productName}</h2>
            
            <p>Povestește-ne:</p>
            <ul>
              <li>Cum îți place produsul? <span class="stars">★★★★★</span></li>
              <li>Ce ai apreciat cel mai mult?</li>
              <li>Ai poze sau video cu produsul? Le poți încărca direct!</li>
            </ul>
            
            <div style="text-align: center;">
              <a href="${reviewLink}" class="button">Lasă o recenzie</a>
            </div>
            
            <p><strong>Bonus:</strong> Primești puncte de loialitate pentru fiecare recenzie! ⭐</p>
            
            <div class="footer">
              <p>Acest email a fost trimis deoarece ai achiziționat recent de la magazinul nostru.</p>
              <p>Dacă nu dorești să primești astfel de emailuri, te rugăm să ne contactezi.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${customerEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Trimite email de confirmare după submiterea recenziei
 */
async function sendReviewConfirmationEmail({ customerEmail, customerName, pointsEarned = 0 }) {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: `"Recenzii Magazine" <${process.env.SMTP_USER}>`,
    to: customerEmail,
    subject: `Mulțumim pentru recenzie! ${pointsEarned > 0 ? `🎁 Ai câștigat ${pointsEarned} puncte!` : '⭐'}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; padding: 20px 0; }
            .points-box { 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 20px;
              border-radius: 8px;
              text-align: center;
              margin: 20px 0;
            }
            .points-number { font-size: 48px; font-weight: bold; }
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
              <h1>Mulțumim pentru recenzie! 🎉</h1>
            </div>
            
            <p>Bună ${customerName || 'dragă client'},</p>
            
            <p>Recenzia ta a fost trimisă spre aprobare. O vom publica în curând pe site!</p>
            
            ${pointsEarned > 0 ? `
              <div class="points-box">
                <div class="points-number">${pointsEarned}</div>
                <div>puncte de loialitate</div>
                <div style="margin-top: 10px; font-size: 14px;">Folosește-le la următoarea comandă!</div>
              </div>
            ` : ''}
            
            <p>Apreciem foarte mult feedback-ul tău! 💙</p>
            
            <div class="footer">
              <p>Echipa Magazinului Tău Preferat</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Confirmation email sent to ${customerEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending confirmation email:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendReviewRequestEmail,
  sendReviewConfirmationEmail,
  createTransporter
};
