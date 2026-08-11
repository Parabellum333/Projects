const nodemailer = require('nodemailer');
const db = require('../config/database');
require('dotenv').config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendTrendingNotification(shop, product) {
    try {
      const shopInfo = db.prepare('SELECT * FROM shops WHERE id = ?').get(shop.id);
      
      if (!shopInfo) {
        console.log('Shop not found:', shop.id);
        return false;
      }

      // Check if notification was already sent in the last 24 hours
      const existingNotification = db.prepare(`
        SELECT * FROM email_notifications 
        WHERE shop_id = ? AND product_id = ? AND notification_type = 'trending'
        AND sent_at > datetime('now', '-24 hours')
      `).get(shop.id, product.id);

      if (existingNotification) {
        console.log('Notification already sent recently');
        return false;
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: shopInfo.shop_domain.replace('@', '+notifications@').replace('.myshopify.com', ''),
        subject: `🔥 Produs Trending Alert: ${product.name}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9f9f9; padding: 30px; }
              .product-card { background: white; border-radius: 8px; padding: 20px; margin: 20px 0; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .score { display: inline-block; padding: 5px 15px; border-radius: 20px; margin: 5px; font-weight: bold; }
              .score-high { background: #d4edda; color: #155724; }
              .score-medium { background: #fff3cd; color: #856404; }
              .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
              .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔥 Produs Trending Detectat!</h1>
                <p>AI-ul nostru a identificat un produs cu potențial viral</p>
              </div>
              
              <div class="content">
                <div class="product-card">
                  <h2>${product.name}</h2>
                  <p><strong>Categorie:</strong> ${product.category || 'General'}</p>
                  <p><strong>Platformă:</strong> ${product.source_platform}</p>
                  
                  <div style="margin: 20px 0;">
                    <span class="score ${product.demand_score > 70 ? 'score-high' : 'score-medium'}">
                      📈 Cerere: ${product.demand_score}/100
                    </span>
                    <span class="score ${product.competition_score < 50 ? 'score-high' : 'score-medium'}">
                      🏆 Competiție: ${product.competition_score}/100
                    </span>
                    <span class="score ${product.profit_potential > 60 ? 'score-high' : 'score-medium'}">
                      💰 Profit: ${product.profit_potential}/100
                    </span>
                  </div>
                  
                  ${product.analysis_summary ? `<p><strong>Analiză AI:</strong> ${product.analysis_summary}</p>` : ''}
                  
                  <div style="margin-top: 20px;">
                    <p><strong>Furnizori:</strong></p>
                    ${product.aliexpress_link ? `<p>🛒 <a href="${product.aliexpress_link}">AliExpress</a></p>` : ''}
                    ${product.alibaba_link ? `<p>🏭 <a href="${product.alibaba_link}">Alibaba</a></p>` : ''}
                    ${product.temu_link ? `<p>🎯 <a href="${product.temu_link}">Temu</a></p>` : ''}
                  </div>
                </div>
                
                <div style="text-align: center;">
                  <a href="${process.env.APP_URL}/dashboard" class="cta-button">
                    Vezi în Dashboard
                  </a>
                </div>
                
                <p style="margin-top: 20px; font-size: 14px; color: #666;">
                  Acest produs a fost analizat de AI-ul nostru și prezintă un potențial ridicat de vânzare. 
                  Adaugă-l în lista ta de urmărire pentru a nu pierde oportunitatea!
                </p>
              </div>
              
              <div class="footer">
                <p>© ${new Date().getFullYear()} Winning Products AI. Toate drepturile rezervate.</p>
                <p>Acest email a fost trimis către ${shopInfo.shop_domain}</p>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `
          🔥 Produs Trending Detectat: ${product.name}
          
          Categorie: ${product.category || 'General'}
          Platformă: ${product.source_platform}
          
          Scoruri:
          - Cerere: ${product.demand_score}/100
          - Competiție: ${product.competition_score}/100
          - Profit: ${product.profit_potential}/100
          
          ${product.analysis_summary || ''}
          
          Furnizori:
          - AliExpress: ${product.aliexpress_link}
          - Alibaba: ${product.alibaba_link}
          - Temu: ${product.temu_link}
          
          Vezi în dashboard: ${process.env.APP_URL}/dashboard
        `
      };

      await this.transporter.sendMail(mailOptions);

      // Log notification
      db.prepare(`
        INSERT INTO email_notifications (shop_id, product_id, notification_type)
        VALUES (?, ?, 'trending')
      `).run(shop.id, product.id);

      console.log(`Email notification sent to ${shopInfo.shop_domain}`);
      return true;
    } catch (error) {
      console.error('Error sending email notification:', error.message);
      return false;
    }
  }

  async sendDailyDigest(shop, topProducts) {
    try {
      const shopInfo = db.prepare('SELECT * FROM shops WHERE id = ?').get(shop.id);
      
      if (!shopInfo || topProducts.length === 0) {
        return false;
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: shopInfo.shop_domain.replace('@', '+digest@').replace('.myshopify.com', ''),
        subject: `📊 Daily Top Products - ${new Date().toLocaleDateString('ro-RO')}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9f9f9; padding: 30px; }
              .product-item { background: white; border-left: 4px solid #667eea; padding: 15px; margin: 15px 0; }
              .rank { font-size: 24px; font-weight: bold; color: #667eea; }
              .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>📊 Top Produse Zilnice</h1>
                <p>${new Date().toLocaleDateString('ro-RO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
              
              <div class="content">
                <p>Salut! Iată top ${Math.min(topProducts.length, 5)} produse ale zilei:</p>
                
                ${topProducts.slice(0, 5).map((product, index) => `
                  <div class="product-item">
                    <span class="rank">#${index + 1}</span>
                    <h3>${product.name}</h3>
                    <p><strong>Categorie:</strong> ${product.category}</p>
                    <p><strong>Scor Total:</strong> ${(product.demand_score + product.profit_potential - product.competition_score) / 2}/100</p>
                  </div>
                `).join('')}
                
                <div style="text-align: center; margin-top: 30px;">
                  <a href="${process.env.APP_URL}/dashboard" style="display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">
                    Vezi Dashboard Complet
                  </a>
                </div>
              </div>
              
              <div class="footer">
                <p>© ${new Date().getFullYear()} Winning Products AI</p>
              </div>
            </div>
          </body>
          </html>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`Daily digest sent to ${shopInfo.shop_domain}`);
      return true;
    } catch (error) {
      console.error('Error sending daily digest:', error.message);
      return false;
    }
  }
}

module.exports = new EmailService();
