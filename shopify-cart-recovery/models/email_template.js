const db = require('./database');

class EmailTemplate {
  static createDefaultTemplates(shopId) {
    const defaultTemplates = [
      {
        template_type: 'first_reminder',
        subject: 'You left something in your cart!',
        body: `Hi {{customer_name}},\n\nWe noticed you left some items in your cart. Don't miss out!\n\n{{cart_items}}\n\nTotal: {{total_price}} {{currency}}\n\n[Complete Your Purchase]({{recovery_url}})\n\nBest regards,\nThe Team`,
        delay_hours: 1,
        is_active: 1
      },
      {
        template_type: 'second_reminder',
        subject: 'Your cart is waiting for you!',
        body: `Hello {{customer_name}},\n\nYour cart is still waiting! These popular items might sell out soon.\n\n{{cart_items}}\n\nTotal: {{total_price}} {{currency}}\n\n[Complete Your Purchase]({{recovery_url}})\n\nHurry!\nThe Team`,
        delay_hours: 24,
        is_active: 1
      },
      {
        template_type: 'final_reminder',
        subject: 'Last chance - Your cart expires soon!',
        body: `Hi {{customer_name}},\n\nThis is your final reminder! Your cart will be cleared soon.\n\n{{cart_items}}\n\nTotal: {{total_price}} {{currency}}\n\n[Complete Your Purchase]({{recovery_url}})\n\nDon't miss out!\nThe Team`,
        delay_hours: 72,
        is_active: 1
      }
    ];

    return Promise.all(
      defaultTemplates.map(template => this.create(shopId, template))
    );
  }

  static create(shopId, templateData) {
    return new Promise((resolve, reject) => {
      const { template_type, subject, body, delay_hours, is_active = 1 } = templateData;
      
      db.run(
        `INSERT INTO email_templates (shop_id, template_type, subject, body, delay_hours, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [shopId, template_type, subject, body, delay_hours, is_active],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  static findByShopId(shopId) {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM email_templates WHERE shop_id = ? ORDER BY delay_hours ASC', [shopId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM email_templates WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static update(id, templateData) {
    return new Promise((resolve, reject) => {
      const { subject, body, delay_hours, is_active } = templateData;
      
      db.run(
        `UPDATE email_templates 
         SET subject = ?, body = ?, delay_hours = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [subject, body, delay_hours, is_active, id],
        function(err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        }
      );
    });
  }

  static delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM email_templates WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }
}

module.exports = EmailTemplate;
