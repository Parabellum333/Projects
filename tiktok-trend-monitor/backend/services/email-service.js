const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    const emailSecure = process.env.EMAIL_SECURE === 'true';
    
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: emailSecure,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    // Verifică conexiunea
    this.transporter.verify((error, success) => {
      if (error) {
        console.log('Eroare la configurarea email:', error.message);
      } else {
        console.log('Serverul de email este gata să trimită mesaje.');
      }
    });
  }

  async sendTrendAlert(email, trend) {
    const subject = `🔥 Alertă Trend: ${trend.name} a devenit viral!`;
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #fe2c55, #25f4ee); padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .header h1 { color: white; margin: 0; font-size: 28px; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .trend-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .stat { display: inline-block; margin: 10px 20px 10px 0; }
          .stat-value { font-size: 24px; font-weight: bold; color: #fe2c55; }
          .stat-label { font-size: 12px; color: #666; text-transform: uppercase; }
          .badge { display: inline-block; padding: 5px 15px; background: #fe2c55; color: white; border-radius: 20px; font-size: 12px; font-weight: bold; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          .button { display: inline-block; padding: 12px 30px; background: #fe2c55; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔥 Trend Alert!</h1>
          </div>
          <div class="content">
            <p>Bună,</p>
            <p>Un nou trend a depășit pragul setat și merită atenția ta!</p>
            
            <div class="trend-card">
              <span class="badge">${this.translateType(trend.type)}</span>
              <h2 style="margin: 15px 0;">${trend.name}</h2>
              <p><strong>Categorie:</strong> ${trend.category || 'General'}</p>
              <p><strong>Țară:</strong> ${trend.country.toUpperCase()}</p>
              
              <div style="margin: 20px 0;">
                <div class="stat">
                  <div class="stat-value">${this.formatNumber(trend.views)}</div>
                  <div class="stat-label">Vizualizări</div>
                </div>
                <div class="stat">
                  <div class="stat-value">${this.formatNumber(trend.likes)}</div>
                  <div class="stat-label">Like-uri</div>
                </div>
                <div class="stat">
                  <div class="stat-value">${this.formatNumber(trend.video_count)}</div>
                  <div class="stat-label">Video-uri</div>
                </div>
              </div>
              
              <p><strong>Scor Trend:</strong> ${trend.trend_score}/100</p>
            </div>
            
            <p style="text-align: center;">
              <a href="${process.env.APP_URL || 'http://localhost:3000'}/dashboard" class="button">Vezi Dashboard</a>
            </p>
            
            <p>Nu rata ocazia de a crea conținut pe acest trend înainte să devină mainstream!</p>
          </div>
          <div class="footer">
            <p>Aceasta este o alertă automată de la TikTok Trend Monitor.</p>
            <p>Pentru a dezactiva alertele, vizitează setările contului tău.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const textContent = `
      🔥 TREND ALERT! 🔥
      
      ${trend.name} a devenit viral!
      
      Tip: ${this.translateType(trend.type)}
      Categorie: ${trend.category || 'General'}
      Țară: ${trend.country.toUpperCase()}
      
      Statistici:
      - Vizualizări: ${this.formatNumber(trend.views)}
      - Like-uri: ${this.formatNumber(trend.likes)}
      - Video-uri: ${this.formatNumber(trend.video_count)}
      - Scor Trend: ${trend.trend_score}/100
      
      Vezi mai multe detalii în dashboard: ${process.env.APP_URL || 'http://localhost:3000'}/dashboard
      
      Aceasta este o alertă automată de la TikTok Trend Monitor.
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'TikTok Trend Monitor <noreply@tiktokmonitor.com>',
        to: email,
        subject: subject,
        text: textContent,
        html: htmlContent
      });

      console.log(`Email trimis cu succes către ${email} pentru trend-ul ${trend.name}`);
      return true;
    } catch (error) {
      console.error('Eroare la trimiterea email-ului:', error.message);
      return false;
    }
  }

  async sendWelcomeEmail(email) {
    const subject = '👋 Bine ai venit în TikTok Trend Monitor!';
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #fe2c55, #25f4ee); padding: 30px; text-align: center; border-radius: 10px; }
          .header h1 { color: white; margin: 0; }
          .content { padding: 30px 20px; }
          .features { background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .feature { margin: 15px 0; }
          .button { display: inline-block; padding: 12px 30px; background: #fe2c55; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>👋 Bine ai venit!</h1>
          </div>
          <div class="content">
            <p>Mulțumim că te-ai alăturat TikTok Trend Monitor!</p>
            <p>Acum poți primi notificări în timp real când un trend devine viral.</p>
            
            <div class="features">
              <h3>Ce poți face:</h3>
              <div class="feature">✅ Monitorizează sunete, hashtag-uri și efecte virale</div>
              <div class="feature">✅ Primește alerte personalizate pe email</div>
              <div class="feature">✅ Filtrează trend-uri după categorie și țară</div>
              <div class="feature">✅ Analizează istoricul trend-urilor</div>
            </div>
            
            <p style="text-align: center;">
              <a href="${process.env.APP_URL || 'http://localhost:3000'}/dashboard" class="button">Accesează Dashboard</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'TikTok Trend Monitor <noreply@tiktokmonitor.com>',
        to: email,
        subject: subject,
        html: htmlContent
      });

      console.log(`Email de bun venit trimis către ${email}`);
      return true;
    } catch (error) {
      console.error('Eroare la trimiterea email-ului de bun venit:', error.message);
      return false;
    }
  }

  formatNumber(num) {
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(2) + 'B';
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  translateType(type) {
    const translations = {
      'sound': 'Sunet',
      'hashtag': 'Hashtag',
      'effect': 'Efect'
    };
    return translations[type] || type;
  }
}

module.exports = new EmailService();
